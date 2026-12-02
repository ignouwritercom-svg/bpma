import { db } from "../src/lib/db";
import { categories, findSpecializationByQualification } from "../src/lib/courses";

async function main() {
  console.log("--- Starting Application Specialization Normalization & Patch Script ---");

  // 1. Collect all valid system specializations
  const validSpecs = new Set<string>();
  categories.forEach(cat => {
    cat.specializations.forEach(spec => {
      validSpecs.add(spec.name);
    });
  });

  // 2. Fetch all applications
  const applications = await db.application.findMany();
  console.log(`Found ${applications.length} applications in database to audit.`);

  let updatedCount = 0;

  for (const app of applications) {
    const currentSpec = app.specialization ? app.specialization.trim() : "";
    
    // Check if the current specialization is valid
    if (validSpecs.has(currentSpec)) {
      console.log(`Application ID: ${app.id} (${app.fullName}) has valid specialization: "${currentSpec}". No action needed.`);
      continue;
    }

    // Attempt to map using qualification
    const mappedSpec = findSpecializationByQualification(app.qualification);
    
    console.log(`\n⚠️ Application ID: ${app.id} (${app.fullName}) has INVALID specialization: "${currentSpec}"`);
    console.log(`  - Academic qualification: "${app.qualification}"`);
    console.log(`  - Attempting to map to specialization: "${mappedSpec}"`);

    // Verify if mapped spec is valid (it should be, findSpecializationByQualification defaults to "Physiotherapist")
    const finalSpec = validSpecs.has(mappedSpec) ? mappedSpec : "Physiotherapist";

    // Update application in the database
    await db.application.update({
      where: { id: app.id },
      data: { specialization: finalSpec }
    });

    console.log(`  - Successfully updated specialization to: "${finalSpec}"`);
    updatedCount++;
  }

  console.log(`\n--- Normalization Complete ---`);
  console.log(`Total applications checked: ${applications.length}`);
  console.log(`Total applications updated: ${updatedCount}`);
}

main()
  .catch(err => {
    console.error("Normalization script failed:", err);
    process.exit(1);
  });
