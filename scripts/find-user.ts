import fs from "fs";
import path from "path";

async function main() {
  const DB_FILE_PATH = path.join(process.cwd(), "bpma_db.json");
  if (fs.existsSync(DB_FILE_PATH)) {
    console.log("--- All Users in Local JSON Mock DB ---");
    try {
      const fileData = JSON.parse(fs.readFileSync(DB_FILE_PATH, "utf-8"));
      const users = fileData.users || [];
      console.log(`Total users: ${users.length}`);
      users.forEach((u: any) => {
        console.log(`- ID: ${u.id}, Email: ${u.email}, Name: ${u.name}, Mobile: ${u.mobile}`);
      });
      
      const apps = fileData.applications || [];
      console.log(`\nTotal applications: ${apps.length}`);
      apps.forEach((a: any) => {
        console.log(`- ID: ${a.id}, UserID: ${a.userId}, Name: ${a.fullName}, Email: ${a.email}, Specialization: ${a.specialization}`);
      });
    } catch (e: any) {
      console.error(e);
    }
  }
}

main().catch(console.error);
