import { db } from "../src/lib/db";
import { categories } from "../src/lib/courses";

async function main() {
  console.log("--- Starting Database Exam Questions and Specializations Audit ---");

  // 1. Get all specializations from courses.ts
  const systemSpecs = new Set<string>();
  categories.forEach(cat => {
    cat.specializations.forEach(spec => {
      systemSpecs.add(spec.name);
    });
  });
  console.log(`System has ${systemSpecs.size} unique specializations defined in courses.ts.`);

  // 2. Query ExamQuestions from database
  const questions = await db.examQuestion.findMany();
  console.log(`Total exam questions in database: ${questions.length}`);

  const questionsCountMap: Record<string, number> = {};
  questions.forEach(q => {
    questionsCountMap[q.courseCode] = (questionsCountMap[q.courseCode] || 0) + 1;
  });

  console.log("\n--- Questions per courseCode in database ---");
  for (const [code, count] of Object.entries(questionsCountMap)) {
    const isDefined = systemSpecs.has(code);
    console.log(`- "${code}": ${count} questions (Defined in courses.ts: ${isDefined ? "YES" : "NO"})`);
  }

  // 3. Query Applications from database
  const applications = await db.application.findMany();
  console.log(`\nTotal applications in database: ${applications.length}`);

  const appsSpecMap: Record<string, { count: number; userIds: string[] }> = {};
  applications.forEach(app => {
    if (!appsSpecMap[app.specialization]) {
      appsSpecMap[app.specialization] = { count: 0, userIds: [] };
    }
    appsSpecMap[app.specialization].count++;
    appsSpecMap[app.specialization].userIds.push(app.userId);
  });

  console.log("\n--- Applications per specialization in database ---");
  for (const [spec, info] of Object.entries(appsSpecMap)) {
    const questionsCount = questionsCountMap[spec] || 0;
    const isDefined = systemSpecs.has(spec);
    console.log(`- "${spec}": ${info.count} applications (Defined: ${isDefined ? "YES" : "NO"}, Available questions: ${questionsCount})`);
  }

  // Identify mismatches / missing question sets
  const systemSpecsList = Array.from(systemSpecs);
  const missingQuestions = systemSpecsList.filter(spec => !questionsCountMap[spec]);
  if (missingQuestions.length > 0) {
    console.log(`\n⚠️ WARNING: The following ${missingQuestions.length} system specializations have NO questions in the database:`);
    missingQuestions.forEach(spec => console.log(`  - "${spec}"`));
  } else {
    console.log("\n✅ Success: All system specializations have questions in the database.");
  }
}

main()
  .catch(err => {
    console.error("Audit failed:", err);
    process.exit(1);
  });
