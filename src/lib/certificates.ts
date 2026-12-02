import { PDFDocument, rgb, StandardFonts, degrees } from "pdf-lib";
import fs from "fs";
import path from "path";
import QRCode from "qrcode";
import { isDiploma, formatNameWithDegreeRules } from "./courses";

const VERIFY_BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://bpma.org.in").replace(/\/$/, "");

// Generate a real QR code PNG and embed it into the PDF at (x, y) with given size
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

export interface CertificateData {
  fullName: string;
  fatherName: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  mobile: string;
  email: string;
  qualification: string;
  university: string;
  yearOfPassing: number;
  membershipNumber: string;
  refId: string;
  issueDate?: string;
  expiryDate?: string;
  isLifetime?: boolean;
  paymentId?: string;
  paymentAmount?: number;
  paymentDate?: string;
  photoUrl?: string | null;
}

// Convert hex to rgb helper
const hexToRgb = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return rgb(r, g, b);
};

// Colors
const NAVY = hexToRgb("#1A3A8F");
const GOLD = hexToRgb("#C8992A");
const TEAL = hexToRgb("#0D7377");
const GREY_600 = hexToRgb("#6C757D");
const GREY_800 = hexToRgb("#343A40");
const GREY_200 = hexToRgb("#E2E8F0");
const GREY_400 = hexToRgb("#94A3B8");
const LIGHT_GREY = hexToRgb("#F1F3F5");
const WHITE = rgb(1, 1, 1);
const BLACK = rgb(0, 0, 0);

// Simple mock QR code drawer helper
function drawMockQrCode(page: any, x: number, y: number, size: number) {
  // Draw border
  page.drawRectangle({
    x,
    y,
    width: size,
    height: size,
    borderColor: NAVY,
    borderWidth: 1.5,
    color: WHITE,
  });
  // Draw corners
  const margin = 4;
  const subSize = size / 4;
  // Top-left
  page.drawRectangle({ x: x + margin, y: y + size - subSize - margin, width: subSize, height: subSize, color: NAVY });
  // Top-right
  page.drawRectangle({ x: x + size - subSize - margin, y: y + size - subSize - margin, width: subSize, height: subSize, color: NAVY });
  // Bottom-left
  page.drawRectangle({ x: x + margin, y: y + margin, width: subSize, height: subSize, color: NAVY });
  // Center small noise dot
  page.drawRectangle({ x: x + size / 2 - 4, y: y + size / 2 - 4, width: 8, height: 8, color: NAVY });
}

// Simple mock seal drawer helper
function drawMockSeal(page: any, x: number, y: number, radius: number) {
  page.drawCircle({
    x,
    y,
    size: radius,
    borderColor: GOLD,
    borderWidth: 2,
    color: WHITE,
  });
  page.drawCircle({
    x,
    y,
    size: radius - 4,
    borderColor: GOLD,
    borderWidth: 1,
  });
  // Star/inner details
  page.drawCircle({
    x,
    y,
    size: radius - 12,
    color: GOLD,
    opacity: 0.1,
  });
}

// Simple mock signature drawer
function drawMockSignature(page: any, x: number, y: number) {
  // Draw a wavy line representing a signature
  page.drawLine({
    start: { x, y: y + 5 },
    end: { x: x + 15, y: y + 15 },
    color: NAVY,
    thickness: 1.5,
  });
  page.drawLine({
    start: { x: x + 12, y: y + 15 },
    end: { x: x + 35, y: y + 2 },
    color: NAVY,
    thickness: 1.5,
  });
  page.drawLine({
    start: { x: x + 30, y: y + 2 },
    end: { x: x + 60, y: y + 22 },
    color: NAVY,
    thickness: 1.5,
  });
}

// ==========================================
// CERTIFICATE 1: MEMBERSHIP CERTIFICATE (A4)
// ==========================================
export async function generateMembershipCertificate(data: CertificateData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  // A4 size: 595.28 x 841.89 points
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Load base certificate image
  const imgPath = path.join(process.cwd(), "public", "membership_certificate.jpg.jpeg");
  if (!fs.existsSync(imgPath)) {
    throw new Error("Base membership certificate template image not found");
  }
  const imgBytes = fs.readFileSync(imgPath);
  const bgImage = await pdfDoc.embedJpg(imgBytes);

  // Draw background template image covering the whole page
  page.drawImage(bgImage, {
    x: 0,
    y: 0,
    width,
    height,
  });

  // 1. Overlay Full Name
  const nameVal = formatNameWithDegreeRules(data.fullName, data.qualification).toUpperCase();

  const nameSize = 18;
  const nameWidth = fontBold.widthOfTextAtSize(nameVal, nameSize);
  page.drawText(nameVal, {
    x: (width - nameWidth) / 2,
    y: 348,
    size: nameSize,
    font: fontBold,
    color: rgb(0.1, 0.17, 0.42), // Dark Navy #1A2B6B
  });

  // 2. Overlay QR Code on the bottom-left
  const qrX = 65;
  const qrY = 80;
  const qrSize = 70;
  await embedRealQrCode(pdfDoc, page, `${VERIFY_BASE_URL}/verify?query=${data.membershipNumber}`, qrX, qrY, qrSize);

  // 3. Overlay Membership Details next to QR Code
  const detailsX = 150;
  const detailsYStart = 142;
  const detailsGap = 14;

  const issueDateStr = data.issueDate ? new Date(data.issueDate).toLocaleDateString("en-IN") : new Date().toLocaleDateString("en-IN");
  let expiryDateStr = "LIFETIME";
  if (!data.isLifetime && data.expiryDate) {
    expiryDateStr = new Date(data.expiryDate).toLocaleDateString("en-IN");
  } else if (!data.isLifetime) {
    const d = data.issueDate ? new Date(data.issueDate) : new Date();
    d.setFullYear(d.getFullYear() + 5);
    expiryDateStr = d.toLocaleDateString("en-IN");
  }

  const details = [
    { label: "Mem. No:", val: data.membershipNumber },
    { label: "State:", val: data.state },
    { label: "Issue Date:", val: issueDateStr },
    { label: "Valid Up To:", val: expiryDateStr }
  ];

  details.forEach((item, index) => {
    const y = detailsYStart - (index * detailsGap);
    
    // Draw Label (bold)
    page.drawText(item.label, {
      x: detailsX,
      y,
      size: 8,
      font: fontBold,
      color: rgb(0.2, 0.2, 0.2),
    });

    // Draw Value (regular)
    const labelWidth = fontBold.widthOfTextAtSize(item.label + " ", 8);
    page.drawText(item.val, {
      x: detailsX + labelWidth,
      y,
      size: 8,
      font: fontRegular,
      color: rgb(0.3, 0.3, 0.3),
    });
  });

  // Verification instruction below details
  page.drawText("Scan to verify details", {
    x: qrX - 2,
    y: qrY - 10,
    size: 7,
    font: fontRegular,
    color: rgb(0.5, 0.5, 0.5),
  });

  return await pdfDoc.save();
}

// ==========================================
// CERTIFICATE 2: REGISTRATION CERTIFICATE (Landscape A4)
// Format: Certificate of Appreciation
// ==========================================
export async function generateRegistrationCertificate(data: CertificateData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const W = 841.89; // Landscape A4 width
  const H = 595.28; // Landscape A4 height
  const page = pdfDoc.addPage([W, H]);

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Load base certificate image
  const imgPath = path.join(process.cwd(), "public", "registration_certificate.jpg.jpeg");
  if (!fs.existsSync(imgPath)) {
    throw new Error("Base registration certificate template image not found");
  }
  const imgBytes = fs.readFileSync(imgPath);
  const bgImage = await pdfDoc.embedJpg(imgBytes);

  // Draw background template image covering the whole page
  page.drawImage(bgImage, {
    x: 0,
    y: 0,
    width: W,
    height: H,
  });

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

  // 2. Draw Expiry Date next to pre-printed "Valid Up To.:" label (which is located at X: 374 to 467, Y: 512)
  const expiryDateVal = data.expiryDate || "";
  const expiryFormatted = expiryDateVal
    ? new Date(expiryDateVal).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }).replace(/\//g, "-")
    : "N/A";
    
  page.drawText(expiryFormatted, {
    x: 472,
    y: 512,
    size: 9.5,
    font: fontBold,
    color: rgb(0.1, 0.1, 0.1),
  });

  // 3. Mask and Draw Full Name
  // Pre-printed name is around Y = 310, centered
  page.drawRectangle({
    x: 200,
    y: 300,
    width: 442,
    height: 25,
    color: WHITE,
  });

  const nameVal = formatNameWithDegreeRules(data.fullName, data.qualification).toUpperCase();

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
  // Mask the pre-printed QR code first to avoid any leakage/double visual artifacts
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

  return await pdfDoc.save();
}

// ==========================================
// ID CARD: BPMA MEMBER ID CARD (85mm × 54mm)
// ==========================================
export async function generateIdCard(data: CertificateData): Promise<Uint8Array> {
  const templatePath = path.join(process.cwd(), "public", "ID_Card.pdf");
  
  let pdfDoc;
  let page;
  let isTemplate = false;

  if (fs.existsSync(templatePath)) {
    const templateBytes = fs.readFileSync(templatePath);
    pdfDoc = await PDFDocument.load(templateBytes);
    page = pdfDoc.getPage(0);
    isTemplate = true;
  } else {
    // Fallback if template doesn't exist
    pdfDoc = await PDFDocument.create();
    page = pdfDoc.addPage([241, 153]);
  }

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Load Signature if available
  let sigImage;
  try {
    const sigPathJpg = path.join(process.cwd(), "public", "signature_authorized.jpg");
    const sigPathPng = path.join(process.cwd(), "public", "signature_authorized.png");
    if (fs.existsSync(sigPathJpg)) {
      const sigBytes = fs.readFileSync(sigPathJpg);
      sigImage = await pdfDoc.embedJpg(sigBytes);
    } else if (fs.existsSync(sigPathPng)) {
      const sigBytes = fs.readFileSync(sigPathPng);
      sigImage = await pdfDoc.embedPng(sigBytes);
    }
  } catch (err) {
    console.error("Failed to load signature image for ID card:", err);
  }

  // Load Member Photo if available
  let photoImage;
  let photoPage;
  if (data.photoUrl && typeof data.photoUrl === "string" && data.photoUrl.trim()) {
    try {
      let photoBuffer: Buffer | null = null;
      const urlStr = data.photoUrl.trim();

      if (urlStr.startsWith("data:")) {
        const parts = urlStr.split(",");
        if (parts.length > 1) {
          photoBuffer = Buffer.from(parts[1], "base64");
        }
      } else if (urlStr.startsWith("http://") || urlStr.startsWith("https://")) {
        const res = await fetch(urlStr);
        if (res.ok) {
          photoBuffer = Buffer.from(await res.arrayBuffer());
        }
      } else {
        const cleanPath = urlStr.replace(/^[/\\]+/, "");
        const possiblePaths = [
          path.join(process.cwd(), "public", cleanPath),
          path.join(process.cwd(), cleanPath),
          cleanPath
        ];
        for (const p of possiblePaths) {
          if (fs.existsSync(p)) {
            photoBuffer = fs.readFileSync(p);
            break;
          }
        }
      }

      if (photoBuffer && photoBuffer.length > 0) {
        if (urlStr.toLowerCase().endsWith(".pdf")) {
          const [embeddedPage] = await pdfDoc.embedPdf(photoBuffer, [0]);
          photoPage = embeddedPage;
        } else {
          try {
            photoImage = await pdfDoc.embedPng(photoBuffer);
          } catch {
            try {
              photoImage = await pdfDoc.embedJpg(photoBuffer);
            } catch (errJpg) {
              console.error("Failed to embed photo as PNG or JPG:", errJpg);
            }
          }
        }
      }
    } catch (err) {
      console.error("Failed to embed photo:", err);
    }
  }

  // Load Logo (Stamp)
  let logoImage;
  try {
    const logoPath = path.join(process.cwd(), "public", "logo_transparent.png");
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      logoImage = await pdfDoc.embedPng(logoBytes);
    }
  } catch (err) {
    console.error("Failed to load logo_transparent for ID card stamp:", err);
  }

  // Helpers
  const formatDotDate = (dStr?: string) => {
    if (!dStr) return "N/A";
    try {
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return dStr;
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}.${mm}.${yyyy}`;
    } catch {
      return dStr;
    }
  };

  const wrapAddressText = (text: string, font: any, size: number, maxWidth: number): string[] => {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = "";
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const testWidth = font.widthOfTextAtSize(testLine, size);
      if (testWidth > maxWidth) {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
    return lines;
  };

  if (isTemplate) {
    // ------------------------------------------
    // FRONT CARD OVERLAYS (Left Side of Page)
    // ------------------------------------------
    
    // 1. Draw Practitioner Photo FIRST (so stamp overlays ON TOP of the photo)
    if (photoPage) {
      page.drawPage(photoPage, {
        x: 20.5,
        y: 12.0,
        width: 39,
        height: 59,
      });
    } else if (photoImage) {
      page.drawImage(photoImage, {
        x: 20.5,
        y: 12.0,
        width: 39,
        height: 59,
      });
    } else {
      // Fallback Photo Placeholder (LIGHT_GREY background)
      page.drawRectangle({
        x: 20.5,
        y: 12.0,
        width: 39,
        height: 59,
        color: LIGHT_GREY,
      });
      // Draw simple profile avatar
      page.drawCircle({ x: 40, y: 47.5, size: 6, color: GREY_600 });
      page.drawCircle({ x: 40, y: 25.5, size: 11, color: GREY_600 });
      page.drawRectangle({ x: 22, y: 12.0, width: 36, height: 8, color: LIGHT_GREY });
    }

    // 2. Draw BPMA Stamp SECOND over bottom-left corner of photo (making image appear BEHIND the stamp)
    if (logoImage) {
      page.drawImage(logoImage, {
        x: 13.5,
        y: 6.0,
        width: 22,
        height: 22,
      });
    }

    // Format Name
    const nameVal = formatNameWithDegreeRules(data.fullName, data.qualification);

    const drawFrontValue = (text: string, y: number, isBold: boolean = true) => {
      let size = 6.2;
      const font = isBold ? fontBold : fontRegular;
      let width = font.widthOfTextAtSize(text, size);
      while (width > 98 && size > 4.5) {
        size -= 0.2;
        width = font.widthOfTextAtSize(text, size);
      }
      page.drawText(text, {
        x: 138,
        y: y,
        size,
        font,
        color: BLACK,
      });
    };

    drawFrontValue(nameVal, 69, true);
    drawFrontValue(data.membershipNumber, 57, true);
    drawFrontValue("Registered Physiotherapist", 45, false);
    drawFrontValue(data.qualification, 33, false);

    // ------------------------------------------
    // BACK CARD OVERLAYS (Right Side of Page)
    // ------------------------------------------
    const drawBackValue = (text: string, y: number, customFontSize?: number) => {
      let size = customFontSize || 6.2;
      const isOverlappingQr = (y >= 75 && y <= 112);
      const maxWidth = isOverlappingQr ? 74 : 122;
      let width = fontBold.widthOfTextAtSize(text, size);
      while (width > maxWidth && size > 4.0) {
        size -= 0.2;
        width = fontBold.widthOfTextAtSize(text, size);
      }
      page.drawText(text, {
        x: 366,
        y: y,
        size,
        font: fontBold,
        color: BLACK,
      });
    };

    drawBackValue(data.fatherName.toUpperCase(), 130.5);
    drawBackValue(formatDotDate(data.dateOfBirth), 119.0);

    // Wrapped Address (Auto-scale font size to fit in 2 lines)
    const fullAddress = `${data.address}, ${data.city}, ${data.state}-${data.pincode}`;
    let addrFontSize = 6.2;
    let addressLines = wrapAddressText(fullAddress, fontBold, addrFontSize, 74);
    if (addressLines.length > 2) {
      addrFontSize = 5.2;
      addressLines = wrapAddressText(fullAddress, fontBold, addrFontSize, 74);
    }
    if (addressLines.length > 2) {
      addrFontSize = 4.5;
      addressLines = wrapAddressText(fullAddress, fontBold, addrFontSize, 74);
    }
    
    let addrY = 107.5;
    for (let i = 0; i < Math.min(addressLines.length, 2); i++) {
      drawBackValue(addressLines[i], addrY, addrFontSize);
      addrY -= 7.5;
    }

    // Contact No
    let formattedMobile = data.mobile.trim();
    if (formattedMobile.length === 10) {
      formattedMobile = "+91 " + formattedMobile;
    }
    drawBackValue(formattedMobile, 87.0);

    // Valid Till
    const expiryDateVal = data.isLifetime ? "LIFETIME" : formatDotDate(data.expiryDate);
    drawBackValue(expiryDateVal, 74.0);

    // QR Code
    await embedRealQrCode(pdfDoc, page, `${VERIFY_BASE_URL}/verify?query=${data.membershipNumber}`, 445, 75, 35);

  } else {
    // Fallback: draw front and back manually on two separate pages of the document
    const pageBack = pdfDoc.addPage([241, 153]);
    
    // Front manual draw...
    // Let's implement the fallback logic so compile works and doesn't break if template is missing.
    page.drawRectangle({ x: 0, y: 0, width: 241, height: 153, color: WHITE });
    page.drawText("BPMA Member ID Card", { x: 20, y: 130, size: 10, font: fontBold, color: BLACK });
    page.drawText(`Name: Dr ${data.fullName}`, { x: 20, y: 100, size: 8, font: fontRegular, color: BLACK });
    page.drawText(`Membership ID: ${data.membershipNumber}`, { x: 20, y: 80, size: 8, font: fontRegular, color: BLACK });

    pageBack.drawRectangle({ x: 0, y: 0, width: 241, height: 153, color: WHITE });
    pageBack.drawText("Member Details (Back)", { x: 20, y: 130, size: 10, font: fontBold, color: BLACK });
    pageBack.drawText(`Father's Name: ${data.fatherName}`, { x: 20, y: 100, size: 8, font: fontRegular, color: BLACK });
    pageBack.drawText(`Valid Till: ${data.isLifetime ? "LIFETIME" : formatDotDate(data.expiryDate)}`, { x: 20, y: 80, size: 8, font: fontRegular, color: BLACK });
  }

  return await pdfDoc.save();
}

// ==========================================
// FEE SLIP: PAYMENT RECEIPT (A4)
// ==========================================
export async function generateFeeSlip(data: CertificateData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Outer border
  page.drawRectangle({
    x: 30,
    y: 30,
    width: width - 60,
    height: height - 60,
    borderColor: GREY_200,
    borderWidth: 1,
    color: WHITE,
  });

  // Letterhead
  page.drawText("BHARTIYE PHYSIOTHERAPY MEDICAL ASSOCIATION", { x: 50, y: height - 70, size: 14, font: fontBold, color: NAVY });
  page.drawText("Outer Circle, Block N, Connaught Place, New Delhi – 110001", { x: 50, y: height - 85, size: 8, font: fontRegular, color: GREY_600 });
  page.drawText("Email: helpbpma@gmail.com  |  Web: www.bpma.org.in", { x: 50, y: height - 98, size: 8, font: fontRegular, color: GREY_600 });

  page.drawLine({ start: { x: 50, y: height - 110 }, end: { x: width - 50, y: height - 110 }, color: GREY_200, thickness: 1 });

  // Receipt Title
  page.drawText("OFFICIAL FEE RECEIPT", { x: 50, y: height - 135, size: 12, font: fontBold, color: TEAL });

  // Receipt meta
  const receiptNo = `BPMA-REC-${data.paymentId || Math.floor(100000 + Math.random() * 900000)}`;
  const receiptDate = data.paymentDate ? new Date(data.paymentDate).toLocaleDateString("en-IN") : new Date().toLocaleDateString("en-IN");

  page.drawText(`Receipt No:  ${receiptNo}`, { x: 50, y: height - 165, size: 9, font: fontBold, color: GREY_800 });
  page.drawText(`Date:  ${receiptDate}`, { x: width - 180, y: height - 165, size: 9, font: fontBold, color: GREY_800 });

  // Applicant Details
  page.drawRectangle({
    x: 50,
    y: height - 250,
    width: width - 100,
    height: 70,
    color: LIGHT_GREY,
  });

  page.drawText(`Applicant Name  :  ${data.fullName.toUpperCase()}`, { x: 65, y: height - 200, size: 9, font: fontBold, color: GREY_800 });
  page.drawText(`Email / Contact     :  ${data.email}  |  ${data.mobile}`, { x: 65, y: height - 220, size: 9, font: fontRegular, color: GREY_800 });

  // Table
  const tableY = height - 290;
  const col1X = 50;
  const col2X = width - 150;

  // Header row
  page.drawRectangle({ x: col1X, y: tableY - 20, width: width - 100, height: 20, color: NAVY });
  page.drawText("PARTICULARS", { x: col1X + 15, y: tableY - 14, size: 8, font: fontBold, color: WHITE });
  page.drawText("AMOUNT (INR)", { x: col2X + 15, y: tableY - 14, size: 8, font: fontBold, color: WHITE });

  // Data rows
  const feeBase = data.paymentAmount || 2500;
  const hasLifetimeAddon = !!data.isLifetime;
  const basePrice = hasLifetimeAddon ? feeBase - 5000 : feeBase;

  let rowY = tableY - 45;
  const drawTableRow = (particular: string, amt: number) => {
    page.drawText(particular, { x: col1X + 15, y: rowY, size: 9, font: fontRegular, color: GREY_800 });
    page.drawText(`Rs. ${amt.toFixed(2)}`, { x: col2X + 15, y: rowY, size: 9, font: fontRegular, color: BLACK });
    // draw dividing line
    page.drawLine({ start: { x: col1X, y: rowY - 8 }, end: { x: width - 50, y: rowY - 8 }, color: GREY_200, thickness: 0.5 });
    rowY -= 25;
  };

  drawTableRow("Membership Fee", basePrice);
  if (hasLifetimeAddon) {
    drawTableRow("Lifetime Membership Add-on Option", 5000);
  }
  drawTableRow("Central Membership Processing (GST Inclusive)", 0);

  // Total row
  page.drawRectangle({ x: col1X, y: rowY - 5, width: width - 100, height: 22, color: LIGHT_GREY });
  page.drawText("TOTAL PAID", { x: col1X + 15, y: rowY + 2, size: 9, font: fontBold, color: NAVY });
  page.drawText(`Rs. ${feeBase.toFixed(2)}`, { x: col2X + 15, y: rowY + 2, size: 9, font: fontBold, color: NAVY });

  // Payment status
  const statusY = rowY - 60;
  page.drawText("Payment Method : UPI / Online Gate", { x: 50, y: statusY, size: 9, font: fontRegular, color: GREY_600 });
  page.drawText("Status           : PAID / SUCCESS", { x: 50, y: statusY - 15, size: 9, font: fontBold, color: hexToRgb("#1B7F4F") });

  // Verification Seal - Load and Draw BPMA Logo instead of Paid Stamp
  let logoImage;
  try {
    const logoPath = path.join(process.cwd(), "public", "logo.png");
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      logoImage = await pdfDoc.embedPng(logoBytes);
    }
  } catch (err) {
    console.error("Failed to load logo for fee slip:", err);
  }

  if (logoImage) {
    page.drawImage(logoImage, {
      x: width - 120,
      y: statusY - 35,
      width: 60,
      height: 60,
    });
  }

  // Footer Disclaimer
  const disclaimer1 = "This is an official computer-generated fee receipt of Bhartiye Physiotherapy Medical Association.";
  const disclaimer2 = "It is electronically signed and does not require physical signature or stamp verification.";
  page.drawText(disclaimer1, { x: 50, y: 80, size: 8, font: fontRegular, color: GREY_600 });
  page.drawText(disclaimer2, { x: 50, y: 68, size: 8, font: fontRegular, color: GREY_600 });

  return await pdfDoc.save();
}

// ==========================================
// NOTARY FORMAT DOCUMENT (A4)
// ==========================================
export async function generateNotaryFormat(data: CertificateData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Outer border
  page.drawRectangle({
    x: 40,
    y: 40,
    width: width - 80,
    height: height - 80,
    borderColor: GREY_600,
    borderWidth: 1,
    color: WHITE,
  });

  // Notary Stamp Box Placeholder (top center)
  page.drawRectangle({
    x: (width - 150) / 2,
    y: height - 150,
    width: 150,
    height: 80,
    borderColor: GREY_600,
    borderWidth: 1,
    borderDashArray: [4, 4],
  });
  page.drawText("PLACE NOTARY STAMP HERE", { x: (width - 130) / 2, y: height - 105, size: 7.5, font: fontBold, color: GREY_600 });
  page.drawText("(Rs. 10 / Rs. 50 Stamp Paper)", { x: (width - 115) / 2, y: height - 120, size: 7.5, font: fontRegular, color: GREY_600 });

  // Heading
  const title = "AFFIDAVIT / UNDERTAKING";
  page.drawText(title, { x: (width - fontBold.widthOfTextAtSize(title, 14)) / 2, y: height - 190, size: 14, font: fontBold, color: BLACK });

  // Body Content (Affidavit Terms)
  let yPos = height - 230;
  const leading = 18;

  const drawParagraph = (text: string, isBold: boolean = false) => {
    page.drawText(text, {
      x: 60,
      y: yPos,
      size: 10,
      font: isBold ? fontBold : fontRegular,
      color: BLACK,
    });
    yPos -= leading;
  };

  drawParagraph(`I, ${data.fullName.toUpperCase()}, Son/Daughter of ${data.fatherName.toUpperCase()}, aged ____ years,`);
  drawParagraph(`resident of ${data.address}, ${data.city}, ${data.state} - ${data.pincode},`);
  drawParagraph("do hereby solemnly affirm and state on oath as under:");
  yPos -= 10; // extra gap

  const drawPoint = (num: string, text: string) => {
    page.drawText(num, { x: 60, y: yPos, size: 10, font: fontBold, color: BLACK });
    
    // Simple text wrapping for typical length
    if (text.length > 80) {
      const splitIndex = text.lastIndexOf(" ", 80);
      const part1 = text.substring(0, splitIndex);
      const part2 = text.substring(splitIndex + 1);
      
      page.drawText(part1, { x: 80, y: yPos, size: 10, font: fontRegular, color: BLACK });
      yPos -= leading;
      page.drawText(part2, { x: 80, y: yPos, size: 10, font: fontRegular, color: BLACK });
    } else {
      page.drawText(text, { x: 80, y: yPos, size: 10, font: fontRegular, color: BLACK });
    }
    yPos -= leading;
  };

  drawPoint("1.", `That I am a qualified Physiotherapist, having completed my degree program in ${data.qualification}`);
  drawPoint("", `from the institution/university: ${data.university} in the year ${data.yearOfPassing}.`);
  
  drawPoint("2.", `That I have applied for professional membership with Bhartiye Physiotherapy Medical Association`);
  drawPoint("", `under membership number: ${data.membershipNumber || "Pending"}.`);

  drawPoint("3.", "That all clinical and academic documents, degree certificates, final year marksheets, and");
  drawPoint("", "government identity records submitted by me are authentic, true, and legally correct.");

  drawPoint("4.", "That I shall abide by the professional Code of Conduct, clinical ethics, and regulations");
  drawPoint("", "established by Bhartiye Physiotherapy Medical Association (BPMA) at all times.");

  drawPoint("5.", "That in case any statement or document submitted is found to be false, the association");
  drawPoint("", "reserves the right to cancel my membership and initiate appropriate legal proceedings.");

  yPos -= 40;

  // Signatures
  page.drawText("DEPONENT", { x: width - 180, y: yPos, size: 10, font: fontBold, color: BLACK });
  page.drawText("Signature of the Applicant", { x: width - 185, y: yPos - 12, size: 8, font: fontRegular, color: GREY_600 });

  yPos -= 50;
  
  // Verification
  page.drawText("VERIFICATION", { x: 60, y: yPos, size: 11, font: fontBold, color: BLACK });
  yPos -= 15;
  
  const verTxt1 = "Verified at New Delhi on this _____ day of ____________ 2026 that the contents of this";
  const verTxt2 = "affidavit are true and correct to the best of my knowledge, and nothing has been concealed.";
  
  page.drawText(verTxt1, { x: 60, y: yPos, size: 9, font: fontRegular, color: BLACK });
  yPos -= 14;
  page.drawText(verTxt2, { x: 60, y: yPos, size: 9, font: fontRegular, color: BLACK });

  yPos -= 60;
  
  // Notary Seal placeholder
  page.drawRectangle({ x: 60, y: yPos, width: 100, height: 40, borderColor: GREY_400, borderWidth: 0.5 });
  page.drawText("NOTARY PUBLIC SEAL", { x: 65, y: yPos + 15, size: 7.5, font: fontBold, color: GREY_600 });

  page.drawText("DEPONENT", { x: width - 140, y: yPos + 15, size: 10, font: fontBold, color: BLACK });
  page.drawText("Signature of Deponent", { x: width - 150, y: yPos + 3, size: 8, font: fontRegular, color: GREY_600 });

  return await pdfDoc.save();
}

// ==========================================
// STUDENT ENROLLMENT CERTIFICATE (A4)
// ==========================================
export async function generateStudentEnrollmentCertificate(data: CertificateData & { membershipType?: string }): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  // Outer navy border
  page.drawRectangle({ x: 15, y: 15, width: width - 30, height: height - 30, borderColor: TEAL, borderWidth: 3, color: WHITE });
  // Inner gold border
  page.drawRectangle({ x: 22, y: 22, width: width - 44, height: height - 44, borderColor: GOLD, borderWidth: 1.5 });

  // Watermark
  for (let i = 0; i < 5; i++) {
    page.drawText("BPMA STUDENT  ".repeat(5), { x: 30, y: 100 + i * 150, size: 36, font: fontBold, color: TEAL, opacity: 0.03, rotate: degrees(25) });
  }

  // Header
  const title = "BHARTIYE PHYSIOTHERAPY MEDICAL ASSOCIATION";
  const sub = "Registered under Govt. of India | Student Enrollment Division";
  let w = fontBold.widthOfTextAtSize(title, 15);
  page.drawText(title, { x: (width - w) / 2, y: height - 70, size: 15, font: fontBold, color: TEAL });
  w = fontRegular.widthOfTextAtSize(sub, 9);
  page.drawText(sub, { x: (width - w) / 2, y: height - 86, size: 9, font: fontRegular, color: GREY_600 });

  // Tri-color strip
  page.drawRectangle({ x: 40, y: height - 104, width: width - 80, height: 1.5, color: hexToRgb("#F4C430") });
  page.drawRectangle({ x: 40, y: height - 105.5, width: width - 80, height: 1.5, color: GREY_600, opacity: 0.2 });
  page.drawRectangle({ x: 40, y: height - 107, width: width - 80, height: 1.5, color: hexToRgb("#006400") });

  // Certificate Title
  const certTitle = "STUDENT ENROLLMENT CERTIFICATE";
  w = fontBold.widthOfTextAtSize(certTitle, 20);
  page.drawText(certTitle, { x: (width - w) / 2, y: height - 155, size: 20, font: fontBold, color: TEAL });

  const subCertTitle = "Final Year BPT Student Membership";
  w = fontRegular.widthOfTextAtSize(subCertTitle, 11);
  page.drawText(subCertTitle, { x: (width - w) / 2, y: height - 172, size: 11, font: fontRegular, color: GREY_600 });

  // Body text
  let yPos = height - 230;
  const drawCentered = (text: string, size: number, font: any, color: any, gap: number) => {
    const tw = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: (width - tw) / 2, y: yPos, size, font, color });
    yPos -= gap;
  };

  drawCentered("This is to certify that", 13, fontRegular, GREY_800, 28);
  drawCentered(data.fullName.toUpperCase(), 20, fontBold, TEAL, 38);
  drawCentered(`Son / Daughter of   ${data.fatherName.toUpperCase()}`, 12, fontRegular, GREY_800, 28);
  drawCentered(`enrolled in  ${data.qualification}  at  ${data.university}`, 12, fontRegular, GREY_800, 28);
  drawCentered("is hereby enrolled as a registered Student Member of", 12, fontRegular, GREY_800, 24);
  drawCentered("Bhartiye Physiotherapy Medical Association", 14, fontBold, TEAL, 30);

  // Enrollment Number Box (Teal)
  const boxW = 220;
  const boxH = 54;
  const boxX = (width - boxW) / 2;
  const boxY = yPos - 70;

  page.drawRectangle({ x: boxX, y: boxY, width: boxW, height: boxH, borderColor: TEAL, borderWidth: 2, color: LIGHT_GREY });
  page.drawText("STUDENT ENROLLMENT NUMBER", { x: boxX + 28, y: boxY + boxH + 6, size: 9, font: fontBold, color: GREY_800 });
  const numW = fontMono.widthOfTextAtSize(data.membershipNumber, 22);
  page.drawText(data.membershipNumber, { x: boxX + (boxW - numW) / 2, y: boxY + 16, size: 22, font: fontMono, color: TEAL });

  yPos = boxY - 45;

  // Details row
  const detailsX = 60;
  const issueDateStr = data.issueDate ? new Date(data.issueDate).toLocaleDateString("en-IN") : new Date().toLocaleDateString("en-IN");
  let expiryDateStr = "LIFETIME";
  if (!data.isLifetime && data.expiryDate) {
    expiryDateStr = new Date(data.expiryDate).toLocaleDateString("en-IN");
  } else if (!data.isLifetime) {
    const d = data.issueDate ? new Date(data.issueDate) : new Date();
    d.setFullYear(d.getFullYear() + 5);
    expiryDateStr = d.toLocaleDateString("en-IN");
  }

  page.drawText(`State:  ${data.state}`, { x: detailsX, y: yPos, size: 10, font: fontRegular, color: GREY_800 });
  page.drawText(`Enrolled On:  ${issueDateStr}`, { x: width - 220, y: yPos, size: 10, font: fontRegular, color: GREY_800 });
  page.drawText(`Valid Until:  ${expiryDateStr}`, { x: width - 220, y: yPos - 20, size: 10, font: fontRegular, color: GREY_800 });

  // Benefits box
  yPos -= 60;
  page.drawRectangle({ x: 50, y: yPos - 90, width: width - 100, height: 85, borderColor: hexToRgb("#E9ECEF"), borderWidth: 1, color: LIGHT_GREY });
  page.drawText("BENEFITS INCLUDED WITH THIS ENROLLMENT:", { x: 65, y: yPos - 12, size: 9, font: fontBold, color: TEAL });
  page.drawText("✓  Student Enrollment Certificate (This Document)", { x: 70, y: yPos - 28, size: 9, font: fontRegular, color: GREY_800 });
  page.drawText("✓  Access to Official BPMA Study Materials & Practice Guidelines", { x: 70, y: yPos - 42, size: 9, font: fontRegular, color: GREY_800 });
  page.drawText("✓  Direct upgrade path to Full Practitioner Membership", { x: 70, y: yPos - 56, size: 9, font: fontRegular, color: GREY_800 });
  page.drawText("✓  Reduced fee structure for future full membership", { x: 70, y: yPos - 70, size: 9, font: fontRegular, color: GREY_800 });

  // Footer
  const footerY = 70;
  drawMockSeal(page, 100, footerY + 30, 35);
  page.drawText("BPMA SEAL", { x: 72, y: footerY - 15, size: 8, font: fontBold, color: GOLD });

  // QR code on the back of the card - placed at bottom right above declaration
  page.drawText("Scan to Verify", { x: (width - 60) / 2, y: footerY - 15, size: 8, font: fontRegular, color: GREY_600 });

  drawMockSignature(page, width - 150, footerY + 20);
  page.drawLine({ start: { x: width - 160, y: footerY + 15 }, end: { x: width - 60, y: footerY + 15 }, color: GREY_600, thickness: 1 });
  page.drawText("Secretary General, BPMA", { x: width - 152, y: footerY - 2, size: 8, font: fontBold, color: TEAL });
  page.drawText("Student Enrollment Division", { x: width - 148, y: footerY - 12, size: 7, font: fontRegular, color: GREY_600 });

  const noticeTxt = "Certificate available on DigiLocker  |  Official Portal: www.bpma.org.in";
  const wNotice = fontRegular.widthOfTextAtSize(noticeTxt, 8);
  page.drawText(noticeTxt, { x: (width - wNotice) / 2, y: 35, size: 8, font: fontRegular, color: GREY_600 });

  return await pdfDoc.save();
}

