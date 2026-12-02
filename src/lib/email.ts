import { Resend } from "resend";
import fs from "fs";
import path from "path";

// Lazy getter — reads env at call time so Next.js has fully loaded it
function getResendClient(): Resend {
  return new Resend(process.env.RESEND_API_KEY || "re_placeholder");
}

// Helper to determine if we should mock email sending
export function useMockEmail(): boolean {
  return (
    !process.env.RESEND_API_KEY ||
    process.env.RESEND_API_KEY.includes("placeholder") ||
    process.env.USE_MOCK_EMAIL === "true"
  );
}

// Log directory for emails
const EMAILS_DIR = path.join(process.cwd(), "emails_sent");

interface EmailParams {
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; content: Buffer }>;
}

async function sendEmailInternal({ to, subject, html, attachments }: EmailParams): Promise<{ success: boolean; id?: string; error?: string }> {
  const fromName = process.env.FROM_NAME || "Bhartiye Physiotherapy Medical Association";
  const fromEmail = process.env.FROM_EMAIL || "info@bpma.org.in";

  if (useMockEmail()) {
    try {
      if (!fs.existsSync(EMAILS_DIR)) {
        fs.mkdirSync(EMAILS_DIR);
      }
      const filename = `email_${Date.now()}_${to.replace(/[@.]/g, "_")}.html`;
      const filePath = path.join(EMAILS_DIR, filename);
      
      let emailLog = `
<!--
Subject: ${subject}
To: ${to}
From: ${fromName} <${fromEmail}>
Date: ${new Date().toISOString()}
Has Attachments: ${attachments ? attachments.map(a => a.filename).join(", ") : "No"}
-->
${html}
`;
      fs.writeFileSync(filePath, emailLog);
      console.log(`[MOCK EMAIL] Sent to ${to}. Subject: "${subject}". Saved file: ${filePath}`);
      return { success: true, id: `mock_email_${Math.random().toString(36).substr(2, 9)}` };
    } catch (err: any) {
      console.error("Failed to write mock email to disk:", err);
      return { success: false, error: err.message };
    }
  }

  try {
    const resend = getResendClient();
    const payload: any = {
      from: `${fromName} <${fromEmail}>`,
      to: [to],
      subject: subject,
      html: html,
    };

    if (attachments && attachments.length > 0) {
      payload.attachments = attachments.map(att => ({
        filename: att.filename,
        content: att.content.toString("base64"),
      }));
    }

    const response = await resend.emails.send(payload);
    if (response.error) {
      console.error("Resend API error:", response.error);
      return { success: false, error: response.error.message };
    }
    return { success: true, id: response.data?.id };
  } catch (err: any) {
    console.error("Email send exception:", err);
    return { success: false, error: err?.message || "Unknown error" };
  }
}

// Styled Layout for Emails
function getEmailLayout(bodyHtml: string, hindiSummaryHtml: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>BPMA Notification</title>
  <style>
    body { font-family: Arial, sans-serif; background-color: #F8F9FA; color: #343A40; margin: 0; padding: 20px; }
    .container { max-width: 600px; background-color: #FFFFFF; border: 1px solid #E9ECEF; border-radius: 12px; margin: 0 auto; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .header { background-color: #1A3A8F; padding: 24px; text-align: center; color: #FFFFFF; }
    .header h1 { margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 0.5px; }
    .header p { margin: 4px 0 0 0; font-size: 11px; opacity: 0.8; }
    .content { padding: 30px; line-height: 1.6; font-size: 14px; }
    .hindi-section { margin-top: 30px; padding-top: 20px; border-top: 1px dashed #E9ECEF; color: #6C757D; font-size: 13px; font-style: italic; }
    .button-container { text-align: center; margin: 24px 0; }
    .btn { background-color: #1A3A8F; color: #FFFFFF !important; text-decoration: none; padding: 10px 20px; border-radius: 6px; font-weight: bold; display: inline-block; font-size: 13px; }
    .footer { background-color: #F1F3F5; padding: 20px; text-align: center; font-size: 11px; color: #6C757D; border-top: 1px solid #E9ECEF; }
    .footer p { margin: 4px 0; }
    .credential-box { background-color: #F8F9FA; border: 1px solid #E9ECEF; border-radius: 8px; padding: 15px; margin: 15px 0; font-family: monospace; font-size: 13px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन</h1>
      <p>Bhartiye Physiotherapy Medical Association (BPMA)</p>
    </div>
    <div class="content">
      ${bodyHtml}
      
      <div class="hindi-section">
        ${hindiSummaryHtml}
      </div>
    </div>
    <div class="footer">
      <p><strong>Bhartiye Physiotherapy Medical Association (BPMA)</strong></p>
      <p>Outer Circle, Block N, Connaught Place, New Delhi – 110001</p>
      <p>Helpline: +91 9990794361 | Email: helpbpma@gmail.com</p>
      <p>© 2026 BPMA. All Rights Reserved.</p>
    </div>
  </div>
</body>
</html>
`;
}

// 1. REGISTRATION_WELCOME
export async function sendWelcomeEmail(to: string, data: { name: string; passwordMobile: string; refId: string }) {
  const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login`;
  
  const bodyHtml = `
    <p>Dear <strong>${data.name}</strong>,</p>
    <p>Welcome to Bhartiye Physiotherapy Medical Association (BPMA). Your professional membership profile has been successfully created.</p>
    <p>Please use the following login credentials to access your portal and complete your application form, submit documents, and proceed with the eligibility exam.</p>
    
    <div class="credential-box">
      <strong>User ID (Email) :</strong> ${to}<br/>
      <strong>Password (Mobile):</strong> ${data.passwordMobile}
    </div>

    <div class="button-container">
      <a href="${loginUrl}" class="btn">Login to BPMA Portal</a>
    </div>

    <p>Best regards,<br/>BPMA Administration Team</p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.name}</strong>,</p>
    <p>भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन (BPMA) में आपका स्वागत है। आपका सदस्यता प्रोफ़ाइल बना दिया गया है। पोर्टल पर लॉग इन करने के लिए कृपया ऊपर दिए गए क्रेडेंशियल का उपयोग करें। उपयोगकर्ता आईडी आपका ईमेल पता है और पासवर्ड आपका मोबाइल नंबर है।</p>
  `;

  return sendEmailInternal({
    to,
    subject: "Welcome to BPMA — Your Login Credentials",
    html: getEmailLayout(bodyHtml, hindiHtml)
  });
}

// 2. PAYMENT_CONFIRMED
export async function sendPaymentConfirmedEmail(to: string, data: { name: string; amountPaid: number; paymentId: string; feeSlipBuffer: Buffer }) {
  const examUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard/exam`;

  const bodyHtml = `
    <p>Dear <strong>${data.name}</strong>,</p>
    <p>We are pleased to confirm that your payment of <strong>₹${(data.amountPaid).toFixed(2)}</strong> has been successfully received.</p>
    <p>Your official payment receipt/fee slip has been generated and is attached to this email. You can also download it anytime from your dashboard.</p>
    
    <div class="credential-box">
      <strong>Receipt Details:</strong><br/>
      Payment ID: ${data.paymentId}<br/>
      Amount Paid: ₹${data.amountPaid.toFixed(2)}<br/>
      Status: PAID ✅
    </div>

    <p><strong>Next Step:</strong> You are now eligible to take the BPMA MCQ Eligibility Examination. Please click the link below to start your exam. You have 30 minutes to answer 30 questions.</p>

    <div class="button-container">
      <a href="${examUrl}" class="btn">Proceed to MCQ Exam</a>
    </div>

    <p>Best regards,<br/>BPMA Accounts Registry</p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.name}</strong>,</p>
    <p>हमें पुष्टि करते हुए खुशी हो रही है कि आपका ₹${data.amountPaid.toFixed(2)} का भुगतान प्राप्त हो गया है। आपका आधिकारिक शुल्क रसीद पत्र इस ईमेल के साथ संलग्न है। आप अब एमसीक्यू पात्रता परीक्षा के लिए योग्य हैं।</p>
  `;

  return sendEmailInternal({
    to,
    subject: "Payment Confirmed — BPMA Membership Fee Receipt",
    html: getEmailLayout(bodyHtml, hindiHtml),
    attachments: [
      {
        filename: `BPMA_FeeSlip_${data.paymentId}.pdf`,
        content: data.feeSlipBuffer
      }
    ]
  });
}

// 3. EXAM_PASSED
export async function sendExamPassedEmail(to: string, data: { name: string; score: number }) {
  const bodyHtml = `
    <p>Dear <strong>${data.name}</strong>,</p>
    <p><strong>Congratulations!</strong> You have successfully passed the BPMA Physiotherapy Eligibility MCQ Examination.</p>
    
    <div class="credential-box">
      <strong>Exam Result:</strong><br/>
      Your Score: ${data.score}%<br/>
      Result: PASS
    </div>

    <p>Your application has been updated and is now undergoing final verification by our registry officer. Your membership certificates and membership numbers are being processed. This standard verification takes up to <strong>15 working days</strong>.</p>
    <p>You will receive an automated email notification once your documents are ready for download or available in your DigiLocker locker.</p>

    <p>Best regards,<br/>BPMA Examination Board</p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.name}</strong>,</p>
    <p>बधाई हो! आपने बीपीएमए पात्रता परीक्षा सफलतापूर्वक पास कर ली है। आपका स्कोर ${data.score}% है। आपका आवेदन अब अंतिम सत्यापन के दौर में है, जिसमें 15 कार्य दिवस लग सकते हैं।</p>
  `;

  return sendEmailInternal({
    to,
    subject: "Exam Passed — Certificate Processing Started",
    html: getEmailLayout(bodyHtml, hindiHtml)
  });
}

// 4. CERTIFICATES_READY
export async function sendCertificatesReadyEmail(
  to: string, 
  data: { 
    name: string; 
    membershipNumber: string; 
    cert1Buffer: Buffer; 
    cert2Buffer: Buffer; 
    idCardBuffer: Buffer; 
  }
) {
  const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard/certificates`;

  const bodyHtml = `
    <p>Dear <strong>${data.name}</strong>,</p>
    <p><strong>Your BPMA Certificates are ready!</strong> We are pleased to inform you that your membership is active and verified.</p>
    <p>Your official Membership Number is: <strong>${data.membershipNumber}</strong></p>
    <p>We have attached all three generated documents to this email for your convenience:</p>
    <ul>
      <li><strong>Certificate 1:</strong> Membership Certificate</li>
      <li><strong>Certificate 2:</strong> Professional Practitioner Certificate</li>
      <li><strong>ID Card:</strong> Member Identity Card (credit card size)</li>
    </ul>

    <p>You can also log in to your dashboard at any time to download these files, or fetch them directly into your government <strong>DigiLocker</strong> account using your mobile number and Aadhaar.</p>

    <div class="button-container">
      <a href="${dashboardUrl}" class="btn">View & Download Certificates</a>
    </div>

    <p>Best regards,<br/>Secretary General, BPMA Registry</p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.name}</strong>,</p>
    <p>आपके बीपीएमए प्रमाणपत्र तैयार हैं! आपका सदस्यता नंबर ${data.membershipNumber} है। हमने सभी 3 दस्तावेज़ (सदस्यता प्रमाणपत्र, व्यावसायिक प्रमाणपत्र और आईडी कार्ड) इस ईमेल के साथ संलग्न कर दिए हैं। आप इन्हें डिजिलॉकर से भी प्राप्त कर सकते हैं।</p>
  `;

  return sendEmailInternal({
    to,
    subject: "Your BPMA Certificates Are Ready!",
    html: getEmailLayout(bodyHtml, hindiHtml),
    attachments: [
      { filename: "BPMA_Membership_Certificate.pdf", content: data.cert1Buffer },
      { filename: "BPMA_Professional_Certificate.pdf", content: data.cert2Buffer },
      { filename: "BPMA_Member_IDCard.pdf", content: data.idCardBuffer }
    ]
  });
}

// 5. APPLICATION_REJECTED
export async function sendApplicationRejectedEmail(to: string, data: { name: string; adminNote: string }) {
  const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard/documents`;

  const bodyHtml = `
    <p>Dear <strong>${data.name}</strong>,</p>
    <p>Your BPMA Membership Application has been reviewed and requires some adjustments before approval.</p>
    
    <div class="credential-box" style="border-left: 4px solid #C0392B;">
      <strong>Reason for Rejection / Action Required:</strong><br/>
      ${data.adminNote || "Please upload a clearer copy of your degree certificate and marksheet."}
    </div>

    <p>Please log in to your portal, re-upload the requested documents or correct the information, and submit it again for verification.</p>

    <div class="button-container">
      <a href="${dashboardUrl}" class="btn" style="background-color: #C0392B;">Correct Documents</a>
    </div>

    <p>For assistance, contact helpbpma@gmail.com.</p>
    <p>Best regards,<br/>BPMA Verification Registry</p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.name}</strong>,</p>
    <p>आपके बीपीएमए सदस्यता आवेदन की समीक्षा की गई है और इसमें कुछ सुधारों की आवश्यकता है। कृपया ऊपर दिए गए कारणों को देखें और पोर्टल पर दस्तावेज़ पुन: अपलोड करें।</p>
  `;

  return sendEmailInternal({
    to,
    subject: "BPMA Application — Action Required",
    html: getEmailLayout(bodyHtml, hindiHtml)
  });
}

// 6. RENEWAL_REMINDER
export async function sendRenewalReminderEmail(to: string, data: { name: string; expiryDate: string }) {
  const renewalUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard`;

  const bodyHtml = `
    <p>Dear <strong>${data.name}</strong>,</p>
    <p>This is a courtesy reminder that your professional membership with Bhartiye Physiotherapy Medical Association (BPMA) is set to expire on <strong>${new Date(data.expiryDate).toLocaleDateString("en-IN")}</strong>.</p>
    
    <p>To ensure uninterrupted professional practice, credential verification validity, and access to DigiLocker services, please submit your renewal application and fee slip.</p>

    <div class="button-container">
      <a href="${renewalUrl}" class="btn">Renew Membership Online</a>
    </div>

    <p>Best regards,<br/>BPMA Renewal Department</p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.name}</strong>,</p>
    <p>यह एक अनुस्मारक है कि भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन (BPMA) के साथ आपकी सदस्यता ${new Date(data.expiryDate).toLocaleDateString("en-IN")} को समाप्त होने वाली है। कृपया इसे समय पर नवीनीकृत करें।</p>
  `;

  return sendEmailInternal({
    to,
    subject: "BPMA Membership Expiring Soon — Renew Now",
    html: getEmailLayout(bodyHtml, hindiHtml)
  });
}

// 7. PARTNER_STUDENT_ADDED
export async function sendPartnerStudentAddedEmail(to: string, data: { studentName: string; partnerName: string; passwordMobile: string }) {
  const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login`;

  const bodyHtml = `
    <p>Dear <strong>${data.studentName}</strong>,</p>
    <p>You have been enrolled with the Bhartiye Physiotherapy Medical Association (BPMA) by your institution/partner: <strong>${data.partnerName}</strong>.</p>
    
    <p>An official portal account has been prepared for you. Please log in to complete your detailed academic and personal membership records.</p>
    
    <div class="credential-box">
      <strong>User ID (Email) :</strong> ${to}<br/>
      <strong>Password (Mobile):</strong> ${data.passwordMobile}
    </div>

    <div class="button-container">
      <a href="${loginUrl}" class="btn">Complete Membership Setup</a>
    </div>

    <p>Best regards,<br/>BPMA Partner Relations</p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.studentName}</strong>,</p>
    <p>आपको आपके संस्थान <strong>${data.partnerName}</strong> द्वारा भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन (BPMA) में नामांकित किया गया है। कृपया ऊपर दिए गए क्रेडेंशियल का उपयोग कर लॉग इन करें और सदस्यता पूरा करें।</p>
  `;

  return sendEmailInternal({
    to,
    subject: `BPMA Membership — Credentials from ${data.partnerName}`,
    html: getEmailLayout(bodyHtml, hindiHtml)
  });
}

// 8. DIRECT_MEMBERSHIP_ACTIVE
export async function sendDirectMembershipActiveEmail(
  to: string, 
  data: { 
    name: string; 
    membershipNumber: string; 
    passwordMobile: string; 
    qualification: string;
    cert1Buffer: Buffer; 
    cert2Buffer: Buffer; 
    idCardBuffer: Buffer; 
  }
) {
  const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login`;

  const bodyHtml = `
    <p>Dear <strong>${data.name}</strong>,</p>
    <p>We are pleased to inform you that your professional membership with the <strong>Bhartiye Physiotherapy Medical Association (BPMA)</strong> has been directly registered and approved by the Administrator.</p>
    <p>Your official Membership has started, and your credentials have been generated.</p>
    <p>Your official Membership Number is: <strong>${data.membershipNumber}</strong></p>
    <p>We have attached your official certificates and digital member ID card to this email:</p>
    <ul>
      <li><strong>Membership Certificate</strong></li>
      <li><strong>Professional Practitioner Certificate</strong></li>
      <li><strong>Member Identity Card</strong></li>
    </ul>

    <p>You can log in to the portal and access your courses using the following credentials:</p>
    <div class="credential-box">
      <strong>Portal/Course Login URL:</strong> <a href="${loginUrl}">${loginUrl}</a><br/>
      <strong>Username (Email):</strong> ${to}<br/>
      <strong>Password (Mobile):</strong> ${data.passwordMobile}<br/>
      <strong>Specialization/Course:</strong> ${data.qualification}
    </div>

    <div class="button-container">
      <a href="${loginUrl}" class="btn">Log In to Portal & Courses</a>
    </div>

    <p>Best regards,<br/>Secretary General, BPMA Registry</p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.name}</strong>,</p>
    <p>हमें आपको सूचित करते हुए प्रसन्नता हो रही है कि <strong>भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन (BPMA)</strong> के साथ आपकी सदस्यता सीधे प्रशासक द्वारा पंजीकृत और स्वीकृत कर दी गई है।</p>
    <p>आपका सदस्यता नंबर है: <strong>${data.membershipNumber}</strong>। आपकी लॉगिन जानकारी ऊपर दी गई है (यूज़र आईडी आपका ईमेल और पासवर्ड आपका मोबाइल नंबर है)। हमने आपके प्रमाणपत्र और सदस्य आईडी कार्ड इस ईमेल के साथ संलग्न कर दिए हैं।</p>
  `;

  return sendEmailInternal({
    to,
    subject: "Your BPMA Membership is Active — Download Certificates & Access Courses",
    html: getEmailLayout(bodyHtml, hindiHtml),
    attachments: [
      { filename: "BPMA_Membership_Certificate.pdf", content: data.cert1Buffer },
      { filename: "BPMA_Professional_Certificate.pdf", content: data.cert2Buffer },
      { filename: "BPMA_Member_IDCard.pdf", content: data.idCardBuffer }
    ]
  });
}

// 9. CONTACT_FORM_SUBMISSION (Admin Notification)
export async function sendContactSubmissionEmail(data: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}) {
  const bodyHtml = `
    <p>You have received a new support ticket / query from the BPMA Portal contact form:</p>
    
    <div class="credential-box">
      <strong>Category/Subject:</strong> ${data.subject}<br/>
      <strong>Sender Name:</strong> ${data.name}<br/>
      <strong>Sender Email:</strong> ${data.email}<br/>
      <strong>Sender Mobile:</strong> ${data.phone}<br/>
      <strong>Submission Date:</strong> ${new Date().toLocaleString("en-IN")}<br/>
    </div>

    <h3>Message/Query Details:</h3>
    <p style="white-space: pre-wrap; background-color: #F8F9FA; padding: 15px; border-radius: 8px; border: 1px solid #E9ECEF; line-height: 1.6;">${data.message}</p>

    <p>Please reply directly to the user's email: <a href="mailto:${data.email}">${data.email}</a>.</p>
  `;

  const hindiHtml = `
    <p>पोर्टल संपर्क फ़ॉर्म से एक नया प्रश्न/टिकट प्राप्त हुआ है। कृपया विवरण देखें और उपयोगकर्ता को उत्तर दें।</p>
  `;

  // Always send contact form tickets to the admin
  const adminEmail = "bpma.tech101@gmail.com";

  return sendEmailInternal({
    to: adminEmail,
    subject: `New BPMA Help Desk Ticket: ${data.subject}`,
    html: getEmailLayout(bodyHtml, hindiHtml)
  });
}

// 10. CUSTOM_ADMIN_EMAIL
export async function sendCustomEmail(to: string, subject: string, bodyContent: string, hindiFooter?: string) {
  const formattedBody = `<div style="font-size: 15px; color: #333333; line-height: 1.6;">${bodyContent}</div>`;
  const formattedHindi = hindiFooter 
    ? `<p>${hindiFooter}</p>` 
    : `<p>यह भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन (BPMA) की ओर से भेजा गया एक आधिकारिक संचार है।</p>`;

  return sendEmailInternal({
    to,
    subject,
    html: getEmailLayout(formattedBody, formattedHindi)
  });
}

// 11. PARTNER_INQUIRY_ADMIN_NOTIFICATION
export async function sendPartnerInquiryAdminNotificationEmail(data: {
  organizationName: string;
  institutionType: string;
  website?: string;
  officialEmail: string;
  officialPhone: string;
  address: string;
  authorizedPersonName: string;
  designation: string;
  authorizedMobile: string;
  authorizedEmail: string;
  details?: string;
  registrationDocUrl?: string;
  idProofUrl?: string;
  logoUrl?: string;
  otherDocUrl?: string;
}) {
  const adminEmail = process.env.ADMIN_EMAIL || "bpma.tech101@gmail.com";

  const bodyHtml = `
    <p>A new <strong>BPMA Partner Application / Inquiry</strong> has been submitted online:</p>
    
    <div class="credential-box">
      <strong>Institution / Org Name:</strong> ${data.organizationName}<br/>
      <strong>Institution Type:</strong> ${data.institutionType}<br/>
      <strong>Official Website:</strong> ${data.website || "N/A"}<br/>
      <strong>Official Email:</strong> ${data.officialEmail}<br/>
      <strong>Contact Number:</strong> ${data.officialPhone}<br/>
      <strong>Address:</strong> ${data.address}<br/>
    </div>

    <div class="credential-box">
      <strong>Authorized Person Name:</strong> ${data.authorizedPersonName}<br/>
      <strong>Designation:</strong> ${data.designation}<br/>
      <strong>Authorized Mobile:</strong> ${data.authorizedMobile}<br/>
      <strong>Authorized Email:</strong> ${data.authorizedEmail}<br/>
    </div>

    ${data.details ? `
    <h3>Partnership / Collaboration Details:</h3>
    <p style="white-space: pre-wrap; background-color: #F8F9FA; padding: 15px; border-radius: 8px; border: 1px solid #E9ECEF; line-height: 1.6;">${data.details}</p>
    ` : ""}

    <h3>Uploaded Documents:</h3>
    <ul>
      <li><strong>Registration / Authorization Document:</strong> ${data.registrationDocUrl ? `<a href="${data.registrationDocUrl}" target="_blank">View File</a>` : "Not provided"}</li>
      <li><strong>Authorized Person ID Proof:</strong> ${data.idProofUrl ? `<a href="${data.idProofUrl}" target="_blank">View File</a>` : "Not provided"}</li>
      <li><strong>Institution Logo:</strong> ${data.logoUrl ? `<a href="${data.logoUrl}" target="_blank">View File</a>` : "Not provided"}</li>
      <li><strong>Other Supporting Documents:</strong> ${data.otherDocUrl ? `<a href="${data.otherDocUrl}" target="_blank">View File</a>` : "Not provided"}</li>
    </ul>

    <p>You can review and approve this application directly in your <strong>BPMA Admin Control Panel</strong>.</p>
  `;

  const hindiHtml = `
    <p>बीपीएमए पार्टनरशिप के लिए एक नया आवेदन प्राप्त हुआ है: <strong>${data.organizationName}</strong> (${data.institutionType})। कृपया समीक्षा के लिए व्यवस्थापक पैनल में लॉग इन करें।</p>
  `;

  return sendEmailInternal({
    to: adminEmail,
    subject: `New BPMA Partner Application: ${data.organizationName} (${data.institutionType})`,
    html: getEmailLayout(bodyHtml, hindiHtml)
  });
}

// 12. PARTNER_APPROVAL_CONFIRMATION (Sent to selected Partner)
export async function sendPartnerApprovalConfirmationEmail(
  to: string, 
  data: { 
    organizationName: string; 
    authorizedPersonName?: string; 
    passwordMobile: string; 
    referralCode: string;
    type?: string;
  }
) {
  const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login`;

  const bodyHtml = `
    <p>Dear <strong>${data.authorizedPersonName || data.organizationName}</strong>,</p>
    <p><strong>🎉 Congratulations!</strong> We are delighted to inform you that your organization, <strong>${data.organizationName}</strong>, has been officially selected and registered as an approved <strong>BPMA Partner</strong>.</p>

    <p>As an official BPMA Partner, your institution is now connected to our central physiotherapy & paramedical network for educational, academic, professional, and student registration activities.</p>
    
    <div class="credential-box">
      <strong>Organization Name:</strong> ${data.organizationName}<br/>
      <strong>Partner Code / Referral Code:</strong> <span style="color: #1A3A8F; font-size: 16px; font-weight: bold;">${data.referralCode}</span><br/>
      <strong>Portal Login URL:</strong> <a href="${loginUrl}">${loginUrl}</a><br/>
      <strong>User ID (Email):</strong> ${to}<br/>
      <strong>Password (Mobile):</strong> ${data.passwordMobile}
    </div>

    <p>You can now log in to the BPMA Partner Desk to register students, update clinical evaluation marks, and access partner resources.</p>

    <div class="button-container">
      <a href="${loginUrl}" class="btn">Access BPMA Partner Desk</a>
    </div>

    <p>Best regards,<br/>Executive Secretariat & Partner Relations,<br/><strong>Bhartiye Physiotherapy Medical Association (BPMA)</strong></p>
  `;

  const hindiHtml = `
    <p>प्रिय <strong>${data.authorizedPersonName || data.organizationName}</strong>,</p>
    <p><strong>बधाई हो!</strong> हमें आपको यह सूचित करते हुए अत्यधिक प्रसन्नता हो रही है कि आपके संस्थान <strong>${data.organizationName}</strong> को भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन (BPMA) के आधिकारिक भागीदार (Partner) के रूप में चुना गया है।</p>
    <p>आपका पार्टनर रेफरल कोड है: <strong>${data.referralCode}</strong>। पोर्टल पर लॉग इन करने के लिए आपकी उपयोगकर्ता आईडी <strong>${to}</strong> तथा पासवर्ड <strong>${data.passwordMobile}</strong> है।</p>
  `;

  return sendEmailInternal({
    to,
    subject: `Congratulations! ${data.organizationName} Selected as Official BPMA Partner`,
    html: getEmailLayout(bodyHtml, hindiHtml)
  });
}




