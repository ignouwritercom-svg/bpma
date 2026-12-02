import fs from "fs";
import path from "path";
import { PDFDocument } from "pdf-lib";

async function main() {
  const file4 = path.join(process.cwd(), "public", "test_reg_result_masked_v4.pdf");
  const file5 = path.join(process.cwd(), "public", "test_reg_result_masked_v5.pdf");

  if (fs.existsSync(file4)) {
    const doc4 = await PDFDocument.load(fs.readFileSync(file4));
    console.log("File 4 loaded. Pages:", doc4.getPageCount());
  }

  if (fs.existsSync(file5)) {
    const doc5 = await PDFDocument.load(fs.readFileSync(file5));
    console.log("File 5 loaded. Pages:", doc5.getPageCount());
  }
}

main().catch(console.error);
