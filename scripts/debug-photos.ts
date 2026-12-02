import { db } from "../src/lib/db";

async function main() {
  const apps = await db.application.findMany({
    where: { status: "APPROVED" },
    select: { id: true, fullName: true, photoUrl: true }
  });
  console.log("Approved Applications Photos:");
  console.log(JSON.stringify(apps, null, 2));
}

main().catch(console.error);
