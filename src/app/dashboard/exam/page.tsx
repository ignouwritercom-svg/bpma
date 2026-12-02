import { getCurrentUserSession, resolveUserAndApplication } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import ExamWorkspace from "@/components/ExamWorkspace";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ExamPage() {
  const session = await getCurrentUserSession();
  if (!session) {
    redirect("/login");
  }

  // Fetch application details robustly
  const { dbUser, app } = await resolveUserAndApplication(session);

  if (!app) {
    redirect("/dashboard");
  }

  // Safeguard: Only allow taking the exam if status is EXAM_PENDING
  if (app.status !== "EXAM_PENDING") {
    return (
      <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-16 px-4">
        <div className="max-w-md mx-auto card-premium p-8 bg-white text-center flex flex-col gap-4">
          <span className="text-3xl">🔒</span>
          <h2 className="text-lg font-black font-sora text-navy">Exam Unavailable</h2>
          <p className="text-xs text-grey-600 leading-relaxed font-medium">
            Your application status is: <strong className="text-navy">{app.status}</strong>. The eligibility MCQ exam is only available after membership fee payment.
          </p>
          <Link href="/dashboard" className="btn-primary text-xs py-2.5 mt-2">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Fetch exam settings in parallel
  const [totalQuestionsSetting, passingPctSetting, timeLimitSetting] = await Promise.all([
    db.setting.findUnique({ where: { key: "quiz_total_questions" } }),
    db.setting.findUnique({ where: { key: "quiz_passing_percentage" } }),
    db.setting.findUnique({ where: { key: "quiz_time_limit" } })
  ]);

  const totalQuestions = totalQuestionsSetting ? parseInt(totalQuestionsSetting.value, 10) : 30;
  const passingPercentage = passingPctSetting ? parseInt(passingPctSetting.value, 10) : 0;
  const timeLimit = timeLimitSetting ? parseInt(timeLimitSetting.value, 10) : 1800;

  const passMark = Math.ceil((totalQuestions * passingPercentage) / 100);

  // Fetch active questions from database
  let questions: any[] = [];
  const courseCode = app.specialization || "Physiotherapist";
  try {
    questions = await db.examQuestion.findMany({
      where: { 
        isActive: true,
        courseCode: courseCode
      },
      take: totalQuestions
    });

    if (questions.length === 0 && courseCode !== "Physiotherapist") {
      questions = await db.examQuestion.findMany({
        where: { 
          isActive: true,
          courseCode: "Physiotherapist"
        },
        take: totalQuestions
      });
    }

    // Fallback to mockDb if the query returned no questions (e.g. database not seeded)
    if (questions.length === 0) {
      console.warn(`No questions found in primary DB for courseCode: ${courseCode}. Falling back to mockDb.`);
      const { mockDb } = require("@/lib/db");
      questions = await mockDb.examQuestion.findMany({
        where: { 
          isActive: true,
          courseCode: courseCode
        },
        take: totalQuestions
      });

      if (questions.length === 0 && courseCode !== "Physiotherapist") {
        questions = await mockDb.examQuestion.findMany({
          where: { 
            isActive: true,
            courseCode: "Physiotherapist"
          },
          take: totalQuestions
        });
      }
    }
  } catch (err) {
    console.error("Failed to query exam questions:", err);
  }

  if (questions.length === 0) {
    return (
      <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-16 px-4">
        <div className="max-w-md mx-auto card-premium p-8 bg-white text-center flex flex-col gap-4">
          <span className="text-3xl">⚠️</span>
          <h2 className="text-lg font-black font-sora text-navy">No Questions Loaded</h2>
          <p className="text-xs text-grey-600 leading-relaxed font-medium">
            The database seed has not been initialized. Please contact the BPMA administrator to seed the question bank.
          </p>
          <Link href="/dashboard" className="btn-primary text-xs py-2.5 mt-2">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-grey-50 font-dm-sans min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 flex flex-col gap-6">
        
        {/* Banner */}
        <div className="text-left">
          <span className="text-[10px] bg-navy/10 text-navy font-bold px-2 py-0.5 rounded uppercase">
            Eligibility examination
          </span>
          <h1 className="text-2xl font-black font-sora text-navy mt-1">
            BPT Central Exam
          </h1>
          <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">
            Pass the exam with at least {passingPercentage}% ({passMark}/{questions.length}) to qualify for certificate review
          </p>
        </div>

        {/* Workspace */}
        <ExamWorkspace 
          questions={questions} 
          applicationId={app.id} 
          passingPercentage={passingPercentage}
          timeLimit={timeLimit}
          totalQuestions={totalQuestions}
        />

      </div>
    </div>
  );
}
