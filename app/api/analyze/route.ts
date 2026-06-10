import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SUBJECT_NAMES: Record<string, string> = {
  korean: "중학교 국어",
  english: "중학교 영어",
  math: "중학교 수학",
  science: "중학교 과학",
  history: "중학교 역사",
};

const MATH_CURRICULUM = `
[중학교 2학년 수학 교육과정]
I. 수와 식의 계산
1. 유리수와 순환소수: 유한소수와 순환소수의 개념, 순환소수를 분수로 나타내는 방법
2. 식의 계산: 지수법칙, 단항식과 다항식의 덧셈·뺄셈·곱셈·나눗셈

II. 부등식과 연립방정식
1. 일차부등식: 일차부등식의 풀이 및 다양한 실생활 활용 문제
2. 연립일차방정식: 미지수가 2개인 연립일차방정식의 풀이(가감법, 대입법)와 활용

III. 일차함수
1. 일차함수와 그래프: 일차함수의 뜻, 그래프의 기울기, x절편과 y절편
2. 일차함수와 일차방정식의 관계: 직선의 방정식, 연립방정식의 해와 두 직선의 교점

IV. 도형의 성질
1. 삼각형의 성질: 이등변삼각형의 성질, 직각삼각형의 합동 조건, 삼각형의 외심과 내심
2. 사각형의 성질: 평행사변형의 성질과 조건, 여러 가지 사각형(직사각형, 마름모, 정사각형, 등변사다리꼴)의 성질 및 관계

V. 도형의 닮음과 피타고라스 정리
1. 도형의 닮음: 닮은 도형의 성질, 삼각형의 닮음 조건
2. 닮음의 활용: 평행선 사이의 선분의 길이 비, 삼각형의 무게중심, 닮은 도형의 넓이와 부피의 비
3. 피타고라스 정리: 피타고라스 정리의 이해와 직각삼각형에서의 성질 활용

VI. 확률
1. 경우의 수: 사건과 경우의 수, 여러 가지 경우의 수 구하기(줄 세우기, 대표 뽑기 등)
2. 확률: 확률의 뜻과 성질, 확률의 계산
`;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const image = formData.get("image") as File;
    const subject = formData.get("subject") as string;
    const count = parseInt(formData.get("count") as string) || 3;

    if (!image || !subject) {
      return NextResponse.json({ error: "이미지와 과목을 입력해주세요." }, { status: 400 });
    }

    const bytes = await image.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const mimeType = image.type || "image/jpeg";
    const subjectName = SUBJECT_NAMES[subject] || subject;

    const curriculumContext = subject === "math" ? `\n\n아래 교육과정을 참고하여 해당 단원에 맞는 문제를 출제하세요:${MATH_CURRICULUM}` : "";

    const systemPrompt = `당신은 ${subjectName} 전문 교사입니다. 학생이 업로드한 문제 사진을 분석하여 다음을 JSON으로 반환하세요:
- analysis: 문제의 주제와 유형 분석 (2-3문장, 해당하는 단원명 포함)
- concept: 관련 단원의 핵심 개념 요약 (불릿 포인트로 3-5가지)
- difficulty: 난이도 1~5 (정수)
- problems: 유사한 새 문제 ${count}개 배열. 각 원소는 { "text": "문제 텍스트", "svg": "SVG 코드 또는 빈 문자열" } 형태.
  - 도형이 필요한 문제는 반드시 svg 필드에 완전한 SVG 코드를 포함하세요 (viewBox="0 0 300 220", 점·선·면·레이블 포함).
  - 도형이 불필요한 문제는 svg를 빈 문자열("")로 두세요.
  - 교육과정 범위 내에서 출제하세요.${curriculumContext}

반드시 JSON만 반환하고 다른 텍스트는 포함하지 마세요.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: { url: `data:${mimeType};base64,${base64}`, detail: "high" },
            },
            {
              type: "text",
              text: systemPrompt,
            },
          ],
        },
      ],
      max_tokens: 4000,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content ?? "{}";
    const parsed = JSON.parse(content);

    return NextResponse.json({
      analysis: parsed.analysis ?? "",
      concept: parsed.concept ?? "",
      difficulty: Math.min(5, Math.max(1, parseInt(parsed.difficulty) || 3)),
      problems: Array.isArray(parsed.problems)
        ? parsed.problems.map((p: unknown) =>
            typeof p === "string" ? { text: p, svg: "" } : { text: (p as { text: string; svg?: string }).text ?? "", svg: (p as { text: string; svg?: string }).svg ?? "" }
          )
        : [],
    });
  } catch (e: unknown) {
    console.error("API 오류:", e);
    const message = e instanceof Error ? e.message : "서버 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
