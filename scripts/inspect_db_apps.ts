import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const totalUsers = await prisma.user.count();
  const totalApps = await prisma.application.count();
  
  console.log(`Total Users in DB: ${totalUsers}`);
  console.log(`Total Applications in DB: ${totalApps}`);

  const appsWithDocs = await prisma.application.findMany({
    where: {
      OR: [
        { photoUrl: { not: null } },
        { degreeUrl: { not: null } },
        { marksheetUrl: { not: null } },
        { idProofUrl: { not: null } }
      ]
    },
    select: {
      id: true,
      userId: true,
      fullName: true,
      photoUrl: true,
      degreeUrl: true,
      marksheetUrl: true,
      idProofUrl: true
    }
  });

  console.log(`Applications with uploaded docs: ${appsWithDocs.length}`);
  for (const app of appsWithDocs) {
    console.log(`- App ID: ${app.id}, User ID: ${app.userId}, Name: ${app.fullName}`);
    console.log(`  Photo: ${app.photoUrl || "None"}`);
    console.log(`  Degree: ${app.degreeUrl || "None"}`);
    console.log(`  Marksheet: ${app.marksheetUrl || "None"}`);
    console.log(`  ID Proof: ${app.idProofUrl || "None"}`);
  }
}

main()
  .catch(err => console.error(err))
  .finally(() => prisma.$disconnect());
