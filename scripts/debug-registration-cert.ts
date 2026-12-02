import fs from "fs";
import path from "path";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";

const VERIFY_BASE_URL = "http://localhost:3000";

async function embedRealQrCode(pdfDoc: any, page: any, url: string, x: number, y: number, size: number) {
  try {
    const qrDataUrl: string = await QRCode.toDataURL(url, {
      errorCorrectionLevel: "H",
      margin: 1,
      width: 200,
      color: { dark: "#1A2B6B", light: "#FFFFFF" },
    });
    const base64 = qrDataUrl.split(",")[1];
    const qrBuffer = Buffer.from(base64, "base64");
    const qrImage = await pdfDoc.embedPng(qrBuffer);
    page.drawImage(qrImage, { x, y, width: size, height: size });
  } catch (err) {
    console.error("QR generation failed:", err);
  }
}

async function main() {
  const pdfDoc = await PDFDocument.create();
  const W = 841.89; // Landscape A4 width
  const H = 595.28; // Landscape A4 height
  const page = pdfDoc.addPage([W, H]);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Load base certificate image
  const imgPath = path.join(process.cwd(), "public", "registration_certificate.jpg.jpeg");
  if (!fs.existsSync(imgPath)) {
    throw new Error("Base registration certificate template image not found");
  }
  const imgBytes = fs.readFileSync(imgPath);
  const bgImage = await pdfDoc.embedJpg(imgBytes);

  // Draw background template image
  page.drawImage(bgImage, {
    x: 0,
    y: 0,
    width: W,
    height: H,
  });

  const data = {
    fullName: "Delhi Institute of Physiotherapy",
    membershipNumber: "125297",
    refId: "BPMA-2026-00002",
    state: "Delhi",
    issueDate: "2026-06-16T00:00:00.000Z",
    expiryDate: "2031-06-16T00:00:00.000Z",
    isLifetime: false,
  };

  const WHITE = rgb(1, 1, 1);

  // 1. Mask and Draw Membership Number
  // Pre-printed "166560" is around X = 285 to 335, Y = 510 to 522
  page.drawRectangle({
    x: 280,
    y: 508,
    width: 60,
    height: 18,
    color: WHITE,
  });
  page.drawText(data.membershipNumber, {
    x: 285,
    y: 512,
    size: 9.5,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.1),
  });

  // 2. Mask and Draw Expiry Date
  // Pre-printed "16-06-2031" is around X = 785 to 840, Y = 510 to 522
  page.drawRectangle({
    x: 780,
    y: 508,
    width: 60,
    height: 18,
    color: WHITE,
  });
  const expiryFormatted = new Date(data.expiryDate).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).replace(/\//g, "-");
  page.drawText(expiryFormatted, {
    x: 785,
    y: 512,
    size: 9.5,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.1),
  });

  // 3. Mask and Draw Full Name
  // Pre-printed "DR. KRISH (PT)" is around Y = 310, centered
  page.drawRectangle({
    x: 200,
    y: 300,
    width: 442,
    height: 25,
    color: WHITE,
  });

  let nameVal = data.fullName.trim().toUpperCase();
  if (!nameVal.startsWith("DR")) {
    nameVal = "DR. " + nameVal;
  }
  if (!nameVal.endsWith("(PT)") && !nameVal.endsWith("PT")) {
    nameVal = nameVal + " (PT)";
  }

  const nameSize = 16;
  const nameWidth = fontBold.widthOfTextAtSize(nameVal, nameSize);
  page.drawText(nameVal, {
    x: (W - nameWidth) / 2,
    y: 290,
    size: nameSize,
    font: fontBold,
    color: rgb(0.1, 0.17, 0.42), // Dark Navy #1A2B6B
  });

  // 4. Overlay QR Code on top of the pre-printed static QR code
  // Mask the pre-printed QR code first
  page.drawRectangle({
    x: 660,
    y: 160,
    width: 80,
    height: 80,
    color: WHITE,
  });

  const qrX = 668;
  const qrY = 168;
  const qrSize = 64;
  await embedRealQrCode(pdfDoc, page, `${VERIFY_BASE_URL}/verify?query=${data.membershipNumber}`, qrX, qrY, qrSize);

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(path.join(process.cwd(), "public", "test_reg_result_masked_v11.pdf"), pdfBytes);
  console.log("Generated test_reg_result_masked_v11.pdf successfully.");
}

main().catch(console.error);
