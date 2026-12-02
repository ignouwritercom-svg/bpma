"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitExamAction } from "@/app/actions";

interface Question {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
}

export default function ExamWorkspace({ 
  questions, 
  applicationId,
  passingPercentage = 0,
  timeLimit = 1800,
  totalQuestions = 30
}: { 
  questions: Question[]; 
  applicationId: string;
  passingPercentage?: number;
  timeLimit?: number;
  totalQuestions?: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Workspace state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(timeLimit); // dynamic time limit in seconds
  const [isExamOver, setIsExamOver] = useState(false);
  const [result, setResult] = useState<{ passed: boolean; score: number } | null>(null);

  // Timer interval
  useEffect(() => {
    if (timeLeft <= 0) {
      autoSubmit();
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSecs.toString().padStart(2, "0")}`;
  };

  const handleSelectOption = (option: string) => {
    const activeQ = questions[currentIdx];
    setAnswers((prev) => ({
      ...prev,
      [activeQ.id]: option
    }));
  };

  const calculateScore = () => {
    let correctCount = 0;
    questions.forEach((q) => {
      if (answers[q.id] === q.correctAnswer) {
        correctCount++;
      }
    });
    return (correctCount / questions.length) * 100;
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    const confirmSubmit = window.confirm("Are you sure you want to submit your exam? You cannot modify your answers afterwards.");
    if (!confirmSubmit) return;

    processExamSubmission();
  };

  const autoSubmit = () => {
    alert("Time is up! Your exam will be submitted automatically.");
    processExamSubmission();
  };

  const processExamSubmission = () => {
    const scorePct = calculateScore();
    startTransition(async () => {
      try {
        const res = await submitExamAction(applicationId, scorePct, answers);
        setResult({ passed: res.passed, score: res.score });
        setIsExamOver(true);
      } catch (err: any) {
        alert(err.message || "Failed to submit exam. Please contact support.");
      }
    });
  };

  const handleRetake = () => {
    // Refresh page to load fresh exam
    setIsExamOver(false);
    setResult(null);
    setAnswers({});
    setTimeLeft(timeLimit);
    setCurrentIdx(0);
    router.refresh();
  };

  // Render exam results screen
  if (isExamOver && result) {
    return (
      <div className="card-premium p-8 bg-white max-w-lg mx-auto text-center flex flex-col gap-6 animate-in zoom-in-95 duration-200">
        <span className="text-4xl">{result.passed ? "🎉" : "❌"}</span>
        
        <div>
          <h2 className="text-xl font-black font-sora text-navy">
            {result.passed ? "Exam Successfully Passed!" : "Exam Failed"}
          </h2>
          <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">
            Bhartiye Physiotherapy Medical Association
          </p>
        </div>

        <div className="p-6 bg-grey-50 rounded-xl border border-grey-200 flex flex-col gap-3">
          <div className="flex justify-between items-center text-xs font-bold text-grey-600">
            <span>Minimum Passing Score:</span>
            <span className="text-grey-800">{passingPercentage}%</span>
          </div>
          <div className="flex justify-between items-center text-xs font-bold text-grey-600">
            <span>Your Score:</span>
            <span className={result.passed ? "text-green font-black text-sm" : "text-red font-black text-sm"}>
              {result.score.toFixed(0)}%
            </span>
          </div>
          <div className="flex justify-between items-center text-xs font-bold text-grey-600">
            <span>Result Status:</span>
            <span className={result.passed ? "text-green font-black uppercase" : "text-red font-black uppercase"}>
              {result.passed ? "PASS ✅" : "FAIL ⚠️"}
            </span>
          </div>
        </div>

        {result.passed ? (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-grey-600 leading-relaxed font-medium">
              Congratulations! Your application has been moved to **UNDER_REVIEW**. The Central Verification Board will review your credentials and release certificates within 15 working days.
            </p>
            <button
              onClick={() => router.push("/dashboard")}
              className="btn-primary text-xs py-2.5 cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-grey-600 leading-relaxed font-medium">
              Unfortunately, you did not meet the minimum passing criteria of {passingPercentage}%. Please review the clinical directives and syllabus and retry the exam.
            </p>
            <button
              onClick={handleRetake}
              className="btn-primary text-xs py-2.5 cursor-pointer bg-red border-red hover:bg-red/90"
            >
              Retake Examination ⏱️
            </button>
          </div>
        )}
      </div>
    );
  }

  const activeQ = questions[currentIdx];
  const isSelected = (opt: string) => answers[activeQ.id] === opt;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
      
      {/* Left Column (8/12) - Question and Options */}
      <div className="lg:col-span-8 flex flex-col gap-6">
        
        {/* Active Question Box */}
        <div className="card-premium p-6 md:p-8 bg-white flex flex-col gap-5">
          
          <div className="flex justify-between items-center border-b border-grey-200 pb-3">
            <span className="text-[10px] text-navy font-bold uppercase tracking-wider">
              Question {currentIdx + 1} of {questions.length}
            </span>
            <span className="text-xs font-mono font-bold bg-navy/10 text-navy px-2.5 py-1 rounded">
              ⏱️ {formatTime(timeLeft)}
            </span>
          </div>

          <h2 className="text-sm sm:text-base font-extrabold font-sora text-grey-800 leading-snug">
            {activeQ.question}
          </h2>

          <div className="flex flex-col gap-3 mt-2">
            {[
              { key: "A", val: activeQ.optionA },
              { key: "B", val: activeQ.optionB },
              { key: "C", val: activeQ.optionC },
              { key: "D", val: activeQ.optionD }
            ].map((opt) => (
              <div
                key={opt.key}
                onClick={() => handleSelectOption(opt.key)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all flex items-center gap-3 text-xs font-semibold ${
                  isSelected(opt.key) 
                    ? "border-navy bg-navy/5 text-navy" 
                    : "border-grey-200 bg-white text-grey-800 hover:bg-grey-50"
                }`}
              >
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center font-bold text-[10px] ${
                  isSelected(opt.key) ? "border-navy bg-navy text-white" : "border-grey-300"
                }`}>
                  {opt.key}
                </div>
                <span>{opt.val}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center mt-6 border-t border-grey-200 pt-4">
            <button
              onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
              disabled={currentIdx === 0}
              className="px-4 py-2 border border-grey-300 text-grey-600 rounded-lg text-xs font-bold hover:bg-grey-50 cursor-pointer disabled:opacity-30"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentIdx((prev) => Math.min(questions.length - 1, prev + 1))}
              disabled={currentIdx === questions.length - 1}
              className="px-4 py-2 border border-grey-300 text-grey-600 rounded-lg text-xs font-bold hover:bg-grey-50 cursor-pointer disabled:opacity-30"
            >
              Next
            </button>
          </div>

        </div>

      </div>

      {/* Right Column (4/12) - Navigation Map & Submission */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        
        {/* Navigation Grid Card */}
        <div className="card-premium p-5 bg-white flex flex-col gap-4">
          <h3 className="text-xs font-black font-sora text-grey-800 uppercase tracking-wider">Question Map</h3>
          
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isAnswered = !!answers[q.id];
              const isActive = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIdx(idx)}
                  className={`w-9 h-9 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    isActive
                      ? "bg-navy text-white ring-2 ring-gold"
                      : isAnswered
                      ? "bg-teal text-white"
                      : "bg-grey-100 text-grey-600 hover:bg-grey-200"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="h-px bg-grey-200"></div>

          <div className="flex flex-col gap-2 text-[10px] text-grey-600 font-semibold uppercase">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-navy rounded-sm"></span> Current Question
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-teal rounded-sm"></span> Answered
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-grey-100 rounded-sm"></span> Not Attempted
            </div>
          </div>
        </div>

        {/* Submit Card */}
        <button
          onClick={handleSubmit}
          disabled={isPending}
          className="w-full py-4 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer disabled:opacity-50 text-center flex items-center justify-center gap-2"
        >
          {isPending ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              Submitting Answers...
            </>
          ) : (
            "Submit Eligibility Exam ✅"
          )}
        </button>

      </div>

    </div>
  );
}
