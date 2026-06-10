"use client";

import { useState, useRef } from "react";
import { InlineMath, BlockMath } from "react-katex";

function MathText({ text }: { text: string }) {
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("$$") && part.endsWith("$$")) {
          return <BlockMath key={i} math={part.slice(2, -2)} />;
        } else if (part.startsWith("$") && part.endsWith("$")) {
          return <InlineMath key={i} math={part.slice(1, -1)} />;
        }
        return <span key={i} style={{ whiteSpace: "pre-wrap" }}>{part}</span>;
      })}
    </>
  );
}

const SUBJECTS = [
  { id: "korean", label: "국어" },
  { id: "english", label: "영어" },
  { id: "math", label: "수학" },
  { id: "science", label: "과학" },
  { id: "history", label: "역사" },
];

const COUNTS = [1, 3, 5, 10];

type Problem = { text: string; svg: string };

type ResultData = {
  analysis: string;
  concept: string;
  difficulty: number;
  problems: Problem[];
};

export default function Home() {
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [problemCount, setProblemCount] = useState<number>(3);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResultData | null>(null);
  const [error, setError] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setResult(null);
    setError("");
  };

  const handleGenerate = async () => {
    if (!selectedSubject) { setError("과목을 선택해주세요!"); return; }
    if (!imageFile) { setError("문제 사진을 업로드해주세요!"); return; }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      const ext = imageFile.name.split(".").pop() || "jpg";
      formData.append("image", imageFile, `image.${ext}`);
      formData.append("subject", selectedSubject);
      formData.append("count", String(problemCount));

      const res = await fetch("/api/analyze", { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "오류가 발생했습니다.");
      }
      const data: ResultData = await res.json();
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-8 px-4" style={{ backgroundImage: "url('/bg.png')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" }}>
      {/* 6개 똥 캐릭터 — 화면 고정 */}
      {[
        { col: 0, row: 0, top: "0",    left: "0",    bottom: "auto", right: "auto" }, // 왼쪽 위
        { col: 1, row: 0, top: "0",    left: "50%",  bottom: "auto", right: "auto", transform: "translateX(-50%)" }, // 위 가운데
        { col: 2, row: 0, top: "0",    right: "0",   bottom: "auto", left: "auto"  }, // 오른쪽 위
        { col: 0, row: 1, bottom: "0", left: "0",    top: "auto",    right: "auto" }, // 왼쪽 아래
        { col: 1, row: 1, bottom: "0", left: "50%",  top: "auto",    right: "auto", transform: "translateX(-50%)" }, // 아래 가운데
        { col: 2, row: 1, bottom: "0", right: "0",   top: "auto",    left: "auto"  }, // 오른쪽 아래
      ].map((s, i) => (
        <div
          key={i}
          style={{
            position: "fixed",
            top: s.top,
            bottom: s.bottom,
            left: s.left,
            right: s.right,
            transform: s.transform,
            width: "200px",
            height: "130px",
            backgroundImage: "url('/ddong.png')",
            backgroundSize: "300% 200%",
            backgroundPosition: `${s.col * 50}% ${s.row * 100}%`,
            backgroundRepeat: "no-repeat",
            mixBlendMode: "multiply",
            pointerEvents: "none",
            zIndex: 50,
          }}
        />
      ))}

      {/* 오른쪽 가운데 똥 캐릭터 */}
      <div
        style={{
          position: "fixed",
          right: "0",
          top: "50%",
          transform: "translateY(-50%)",
          width: "180px",
          height: "140px",
          backgroundImage: "url('/ddong2_nobg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          pointerEvents: "none",
          zIndex: 50,
        }}
      />

      {/* 헤더 */}
      <div className="text-center mb-8">
        <div className="text-6xl mb-2">💩🚽💩</div>
        <h1 className="text-4xl font-black" style={{ color: "#6b3a1f" }}>
          규리의 오답노트
        </h1>
        <p className="mt-2 text-lg" style={{ color: "#8b5e3c" }}>
          문제 사진을 올리면 AI가 유사 문제를 만들어드려요!
        </p>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* 과목 선택 */}
        <div className="rounded-2xl p-6 shadow-md" style={{ backgroundColor: "#fdf0e0", border: "2px solid #c49a6c" }}>
          <h2 className="text-xl font-bold mb-4" style={{ color: "#6b3a1f" }}>
            💩 과목 선택
          </h2>
          <div className="flex flex-wrap gap-3">
            {SUBJECTS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSubject(s.id)}
                className="flex flex-col items-center gap-1 px-4 py-3 rounded-xl font-bold text-sm transition-all"
                style={{
                  backgroundColor: selectedSubject === s.id ? "#8b5e3c" : "#e8d5b7",
                  color: selectedSubject === s.id ? "#fff" : "#6b3a1f",
                  border: selectedSubject === s.id ? "2px solid #6b3a1f" : "2px solid #c49a6c",
                  transform: selectedSubject === s.id ? "scale(1.08)" : "scale(1)",
                }}
              >
                <span className="text-2xl">💩</span>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* 문제 사진 업로드 */}
        <div className="rounded-2xl p-6 shadow-md" style={{ backgroundColor: "#fdf0e0", border: "2px solid #c49a6c" }}>
          <h2 className="text-xl font-bold mb-4" style={{ color: "#6b3a1f" }}>
            🚽 문제 사진 업로드
          </h2>
          <div
            className="border-4 border-dashed rounded-xl p-6 text-center cursor-pointer hover:opacity-80 transition"
            style={{ borderColor: "#c49a6c", backgroundColor: "#f5e6d3" }}
            onClick={() => fileInputRef.current?.click()}
          >
            {imagePreview ? (
              <img src={imagePreview} alt="업로드된 문제" className="max-h-64 mx-auto rounded-lg object-contain" />
            ) : (
              <div>
                <div className="text-5xl mb-3">📸</div>
                <p style={{ color: "#8b5e3c" }}>클릭하여 문제 사진 업로드</p>
              </div>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
        </div>

        {/* 생성 개수 선택 */}
        <div className="rounded-2xl p-6 shadow-md" style={{ backgroundColor: "#fdf0e0", border: "2px solid #c49a6c" }}>
          <h2 className="text-xl font-bold mb-4" style={{ color: "#6b3a1f" }}>
            💩 생성할 문제 개수
          </h2>
          <div className="flex gap-3">
            {COUNTS.map((c) => (
              <button
                key={c}
                onClick={() => setProblemCount(c)}
                className="flex-1 py-3 rounded-xl font-bold text-lg transition-all"
                style={{
                  backgroundColor: problemCount === c ? "#8b5e3c" : "#e8d5b7",
                  color: problemCount === c ? "#fff" : "#6b3a1f",
                  border: problemCount === c ? "2px solid #6b3a1f" : "2px solid #c49a6c",
                }}
              >
                {c}개
              </button>
            ))}
          </div>
        </div>

        {/* 오류 메시지 */}
        {error && (
          <div className="rounded-xl p-4 text-center font-bold" style={{ backgroundColor: "#f8d7da", color: "#721c24" }}>
            ⚠️ {error}
          </div>
        )}

        {/* 문제 생성 버튼 */}
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full py-5 rounded-2xl text-2xl font-black shadow-lg transition-all"
          style={{
            backgroundColor: loading ? "#c49a6c" : "#8b5e3c",
            color: "#fff",
            border: "3px solid #6b3a1f",
            transform: loading ? "scale(0.98)" : "scale(1)",
          }}
        >
          {loading ? "💩 문제 생성 중..." : "💩 문제 생성하기 💩"}
        </button>

        {/* 결과 */}
        {result && (
          <div className="space-y-5">
            {/* 분석 결과 */}
            <div className="rounded-2xl p-6 shadow-md" style={{ backgroundColor: "#fdf0e0", border: "2px solid #c49a6c" }}>
              <h2 className="text-xl font-bold mb-3" style={{ color: "#6b3a1f" }}>📖 문제 분석</h2>
              <div style={{ color: "#4a2e0f" }}><MathText text={result.analysis} /></div>
            </div>

            {/* 핵심 개념 */}
            <div className="rounded-2xl p-6 shadow-md" style={{ backgroundColor: "#fdf0e0", border: "2px solid #c49a6c" }}>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xl font-bold" style={{ color: "#6b3a1f" }}>💡 핵심 개념 요약</h2>
                <span className="text-2xl">{"❤️".repeat(result.difficulty)}{"🖤".repeat(5 - result.difficulty)}</span>
              </div>
              <div style={{ color: "#4a2e0f" }}><MathText text={result.concept} /></div>
            </div>

            {/* 생성된 문제 */}
            <div className="rounded-2xl p-6 shadow-md" style={{ backgroundColor: "#fdf0e0", border: "2px solid #c49a6c" }}>
              <h2 className="text-xl font-bold mb-4" style={{ color: "#6b3a1f" }}>💩 생성된 유사 문제</h2>
              <div className="space-y-4">
                {result.problems.map((problem, i) => (
                  <div key={i} className="rounded-xl p-4" style={{ backgroundColor: "#f5e6d3", border: "1px solid #c49a6c" }}>
                    <p className="font-bold mb-1" style={{ color: "#8b5e3c" }}>문제 {i + 1}</p>
                    <div style={{ color: "#4a2e0f" }}><MathText text={problem.text} /></div>
                    {problem.svg && (
                      <div
                        className="mt-3 flex justify-center"
                        dangerouslySetInnerHTML={{ __html: problem.svg }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 하단 장식 */}
        <div className="text-center text-4xl py-4">🚽💩🚽💩🚽</div>
      </div>
    </div>
  );
}
