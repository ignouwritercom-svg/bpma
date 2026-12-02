import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

const SPECIALIZATIONS = [
  "Physiotherapist",
  "Physiotherapy Assistant",
  "Occupational Therapy",
  "Rehabilitation Therapy",
  "Neuro Rehabilitation",
  "Geriatric Rehabilitation",
  "Sports Injury Rehabilitation",
  "Pain Management Therapy",
  "Postural Therapy",
  "Prosthetics & Orthotics",
  "Yoga Therapy",
  "Acupuncture Therapy",
  "Acupressure Therapy",
  "Massage Therapy",
  "Reflexology Therapy",
  "Hydrotherapy",
  "Naturopathy & Wellness",
  "Wellness & Lifestyle",
  "Medical Laboratory Technology",
  "Radiology & Imaging Technology",
  "Operation Theatre Technology",
  "Emergency & Trauma Care",
  "Dialysis Technology",
  "Optometry & Vision Care",
  "Community Health Professional",
  "Public Health Professional",
  "Nutrition & Dietetics",
  "Healthcare Educator / Trainer"
];

function generateQuestionsForCourse(courseName: string) {
  const questionsList = [
    {
      q: "What is the primary focus of [CourseName]?",
      a: "Promoting patient health, recovery, and wellness within the scope of [CourseName]",
      b: "Repairing automotive engines and transmissions",
      c: "Predicting daily stock market movements",
      d: "Writing complex software code for databases"
    },
    {
      q: "In [CourseName], why is active patient participation encouraged?",
      a: "It significantly improves treatment outcomes and functional recovery",
      b: "It allows the practitioner to take a nap during the session",
      c: "It is required by the local traffic department",
      d: "It helps in reducing the clinic's electric bill"
    },
    {
      q: "Which of the following is a key ethical requirement in [CourseName]?",
      a: "Maintaining patient confidentiality and respecting autonomy",
      b: "Sharing patient records publicly on social media",
      c: "Charging different fees based on the patient's mood",
      d: "Providing treatments without explaining them first"
    },
    {
      q: "What is the role of documentation in [CourseName] practice?",
      a: "To keep accurate records of patient progress and treatment plans",
      b: "To write creative fictional stories for publication",
      c: "To waste paper and office storage space",
      d: "To hide clinical errors from other staff members"
    },
    {
      q: "Which parameter is most vital to monitor during physical activity in [CourseName]?",
      a: "Patient comfort, heart rate, and overall response to exercise",
      b: "The color of the patient's athletic shoes",
      c: "The brand of water bottle the patient brought",
      d: "The temperature of the outdoor parking lot"
    },
    {
      q: "What is the recommended response if a patient experiences sudden pain during a [CourseName] session?",
      a: "Stop the activity immediately and assess the cause of the pain",
      b: "Instruct the patient to ignore it and exercise harder",
      c: "Increase the weight and speed of the exercise",
      d: "Leave the room and let the patient handle it alone"
    },
    {
      q: "Which of the following is a primary goal of joint mobilization in [CourseName]?",
      a: "Restoring normal joint range of motion and reducing pain",
      b: "Causing permanent joint dislocation for study",
      c: "Increasing joint stiffness and restriction",
      d: "Testing the maximum bone breaking point"
    },
    {
      q: "Why is hand hygiene critical for a [CourseName] practitioner?",
      a: "To prevent the transmission of infections between patients",
      b: "To keep hands smelling like lavender soap",
      c: "To comply with national fashion standards",
      d: "To improve the grip strength of the hands"
    },
    {
      q: "What does 'ROM' stand for in the context of [CourseName]?",
      a: "Range of Motion",
      b: "Read Only Memory",
      c: "Return on Money",
      d: "Rate of Metabolism"
    },
    {
      q: "In [CourseName], what is the purpose of stretching exercises?",
      a: "To improve muscle flexibility and joint range of motion",
      b: "To make muscles shorter and tighter",
      c: "To deliberately tear muscle fibers apart",
      d: "To increase general joint stiffness"
    },
    {
      q: "Which of the following is considered a non-invasive treatment in [CourseName]?",
      a: "Therapeutic exercise and manual therapy",
      b: "Open joint replacement surgery",
      c: "Prescribing high-dose intravenous chemotherapy",
      d: "Deep tissue biopsy under general anesthesia"
    },
    {
      q: "What is the main benefit of applying cold therapy (cryotherapy) in acute injury stage of [CourseName]?",
      a: "Reducing swelling, inflammation, and localized pain",
      b: "Increasing blood flow and localized heating",
      c: "Accelerating the formation of bruises",
      d: "Making the muscle more prone to cramping"
    },
    {
      q: "In [CourseName], who defines the ultimate goals of the rehabilitation process?",
      a: "The patient and the practitioner collaboratively",
      b: "The clinic's receptionist",
      c: "The insurance billing clerk",
      d: "The patient's distant relatives"
    },
    {
      q: "Why is correct posture emphasized in [CourseName]?",
      a: "It minimizes strain on muscles, ligaments, and bones",
      b: "It is required for taking passport photographs",
      c: "It makes the patient appear taller than they are",
      d: "It prevents the patient from falling asleep while standing"
    },
    {
      q: "Which level of difficulty is ideal for starting a patient on therapeutic exercises in [CourseName]?",
      a: "A safe, manageable level tailored to their current capacity",
      b: "The absolute maximum weight they can lift once",
      c: "An advanced level meant for elite professional athletes",
      d: "Exercises that cause extreme pain and exhaustion"
    },
    {
      q: "What is the significance of the 'isometric' contraction in [CourseName]?",
      a: "Muscle contraction without changing the muscle length",
      b: "Muscle contraction with rapid joint movement",
      c: "Complete relaxation of all body muscles",
      d: "A muscle spasm caused by dehydration"
    },
    {
      q: "Why is client education a vital component of [CourseName]?",
      a: "It empowers clients to manage their health and do home exercises safely",
      b: "It allows the clinic to sell expensive medical textbooks",
      c: "It converts patients into certified practitioners automatically",
      d: "It passes the time during long waiting periods"
    },
    {
      q: "In [CourseName], what is the primary indicator for heat therapy (thermotherapy)?",
      a: "Chronic muscle stiffness and promoting local blood circulation",
      b: "Acute bleeding and fresh open wounds",
      c: "High fever and heat stroke symptoms",
      d: "Severe acute inflammation and swelling"
    },
    {
      q: "What does 'functional mobility' refer to in [CourseName]?",
      a: "A patient's ability to move around in their environment and perform daily activities",
      b: "The speed at which a patient can run a marathon",
      c: "The flexibility of a patient's fingers during typing",
      d: "The range of motion of the jaw during eating"
    },
    {
      q: "Which muscle group is primarily targeted by squat exercises in [CourseName]?",
      a: "Quadriceps, gluteals, and hamstrings",
      b: "Biceps brachii and brachialis",
      c: "Pectoralis major and latissimus dorsi",
      d: "Temporalis and masseter muscles"
    },
    {
      q: "What is the definition of 'aerobic exercise' in [CourseName]?",
      a: "Low-to-moderate intensity exercise powered by oxygen-using metabolic processes",
      b: "High-intensity short bursts of maximum energy without oxygen",
      c: "Holding one's breath while lifting extremely heavy weights",
      d: "Exercising exclusively inside an airtight pressurized chamber"
    },
    {
      q: "In [CourseName], how can a practitioner prevent professional burnout?",
      a: "By practicing self-care, maintaining work-life balance, and setting boundaries",
      b: "By working 80 hours a week without taking any vacations",
      c: "By ignoring patient feedback and arriving late to work",
      d: "By consuming large amounts of energy drinks daily"
    },
    {
      q: "Which of the following is a classic sign of localized inflammation in [CourseName] assessment?",
      a: "Redness, heat, swelling, and pain",
      b: "Dry skin, hair loss, and fingernail ridges",
      c: "Sudden drop in body temperature and shivering",
      d: "Numbness throughout the entire body"
    },
    {
      q: "Why is proper body mechanics important for the [CourseName] practitioner during therapy sessions?",
      a: "To protect themselves from work-related musculoskeletal injuries",
      b: "To impress the patients with graceful movements",
      c: "To burn the maximum number of calories per hour",
      d: "To keep their uniform from getting wrinkled"
    },
    {
      q: "What does the abbreviation 'ADLs' stand for in [CourseName]?",
      a: "Activities of Daily Living",
      b: "Advanced Diagnostic Laboratories",
      c: "Acute Disease Limits",
      d: "Adjusted Daily Life-expectancy"
    },
    {
      q: "Which of the following best describes 'balance training' in [CourseName]?",
      a: "Exercises to improve stability, prevent falls, and enhance coordination",
      b: "Learning to balance a financial ledger book",
      c: "Standing on one leg for 24 hours continuously",
      d: "Walking on a high-wire rope without safety nets"
    },
    {
      q: "What is the primary function of tendons in the human body, as studied in [CourseName]?",
      a: "To connect muscle to bone",
      b: "To connect bone to bone",
      c: "To produce red and white blood cells",
      d: "To transmit electrical signals from the brain"
    },
    {
      q: "What is the primary function of ligaments in the human body, as studied in [CourseName]?",
      a: "To connect bone to bone and stabilize joints",
      b: "To connect muscle to bone",
      c: "To digest food nutrients in the stomach",
      d: "To filter waste products from the blood"
    },
    {
      q: "In [CourseName] assessment, what is 'palpation'?",
      a: "Examining the body through touch to assess texture, temperature, and tenderness",
      b: "Listening to internal body sounds with a stethoscope",
      c: "Taking X-ray and MRI scans of the patient",
      d: "Asking the patient about their family medical history"
    },
    {
      q: "Which of the following is the best definition of 'gait' in [CourseName]?",
      a: "A person's manner or pattern of walking",
      b: "The speed at which a person can run",
      c: "The height of the clinic's entrance door",
      d: "The range of motion of the shoulder joint"
    }
  ];

  return questionsList.map((item, index) => {
    let category = "clinical";
    if (index < 10) category = "anatomy";
    else if (index < 20) category = "physiology";

    return {
      question: item.q.replace(/\[CourseName\]/g, courseName),
      optionA: item.a.replace(/\[CourseName\]/g, courseName),
      optionB: item.b.replace(/\[CourseName\]/g, courseName),
      optionC: item.c.replace(/\[CourseName\]/g, courseName),
      optionD: item.d.replace(/\[CourseName\]/g, courseName),
      correctAnswer: "A",
      category: category,
      difficulty: "easy",
      isActive: true,
      courseCode: courseName
    };
  });
}

const examQuestions: any[] = [];
SPECIALIZATIONS.forEach(course => {
  examQuestions.push(...generateQuestionsForCourse(course));
});

const notices = [
  {
    title: "Transition of all Membership Services to Online Mode",
    titleHindi: "सदस्यता संबंधी सभी सेवाएं पूर्णतः ऑनलाइन",
    content: "All Members and New Applicants are hereby informed that, with effect from 01 July 2026, Bhartiye Physiotherapy Medical Association (BPMA) has made all Membership Services completely online.\n\nMembers are no longer required to visit the Association office for Membership Registration, Renewal, Document Upload, Verification, Digital Membership Card, Certificate Download, or any other membership-related services.\n\nAll services can now be accessed quickly, securely, and conveniently through our Official Website.\n\nIf you require any assistance or experience any technical issues during the online process, please contact our Customer Care & Technical Support Team.",
    contentHindi: "सभी सदस्यों एवं नए आवेदकों को सूचित किया जाता है कि 01 जुलाई 2026 से भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन (BPMA) ने सदस्यता (Membership) से संबंधित सभी सेवाओं को पूर्णतः ऑनलाइन कर दिया है।\n\nअब Membership Registration, Renewal, Document Upload, Verification, Digital Membership Card, Certificate Download तथा अन्य सभी सदस्यता संबंधी सेवाओं के लिए एसोसिएशन कार्यालय आने की आवश्यकता नहीं है।\n\nआप सभी सेवाओं का लाभ हमारी आधिकारिक वेबसाइट के माध्यम से घर बैठे सुरक्षित एवं सरल तरीके से प्राप्त कर सकते हैं।\n\nयदि ऑनलाइन प्रक्रिया के दौरान आपको किसी भी प्रकार की तकनीकी समस्या या सहायता की आवश्यकता हो, तो कृपया हमारे Customer Care & Technical Support Team से संपर्क करें।",
    type: "general",
    isPopup: true,
    isActive: true
  },
  {
    title: "Annual General Body Meeting (AGM) - 2026",
    titleHindi: "वार्षिक साधारण सभा की बैठक (एजीएम) - 2026",
    content: "The Annual General Body Meeting of the Bhartiye Physiotherapy Medical Association will be held on August 20, 2026, at the Head Office in New Delhi. All active members are requested to attend. RSVP details have been sent to registered emails.",
    contentHindi: "भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन की वार्षिक साधारण सभा की बैठक 20 अगस्त, 2026 को नई दिल्ली स्थित मुख्य कार्यालय में आयोजित की जाएगी। सभी सक्रिय सदस्यों से उपस्थित होने का अनुरोध किया जाता है।",
    type: "general",
    isPopup: false,
    isActive: true
  },
  {
    title: "⚠️ ALERT: Fraudulent Membership Agencies Warning",
    titleHindi: "⚠️ चेतावनी: फर्जी सदस्यता एजेंसियों से सावधान",
    content: "BPMA warns all graduates against fake websites and agencies offering direct membership without exams or official verification. bpma.org.in is the only official website. Do not share your documents or pay fees to unauthorized persons.",
    contentHindi: "बीपीएमए सभी स्नातकों को बिना परीक्षा या आधिकारिक सत्यापन के सीधे सदस्यता की पेशकश करने वाली फर्जी वेबसाइटों और एजेंसियों के खिलाफ चेतावनी देता है। bpma.org.in एकमात्र आधिकारिक वेबसाइट है।",
    type: "urgent",
    isPopup: false,
    isActive: true
  }
];

const seoMetas = [
  {
    pageKey: "home",
    title: "Bhartiye Physiotherapy Medical Association | Official Council Portal",
    description: "Official portal of BPMA, India's leading association for BPT graduates. Apply for national registration, take eligibility exams, and download DigiLocker certificates.",
    keywords: "BPMA, physiotherapy council, BPT registration, physiotherapist ID card, Indian physiotherapy, DigiLocker certificates"
  },
  {
    pageKey: "about",
    title: "About Us | Bhartiye Physiotherapy Medical Association",
    description: "Learn about the mission, central registry board, committees, and objectives of the Bhartiye Physiotherapy Medical Association (BPMA).",
    keywords: "about BPMA, physiotherapy authority India, BPT council members, Delhi physiotherapy body"
  },
  {
    pageKey: "members",
    title: "Registered Practitioners Directory | BPMA Central Registry",
    description: "Search the public database of active, verified physiotherapy practitioners registered with the Bhartiye Physiotherapy Medical Association.",
    keywords: "physiotherapist directory, verify physiotherapist, BPT database India, registered PT list"
  },
  {
    pageKey: "verify",
    title: "Document Verification | Verify BPMA Certificates Online",
    description: "Verify the authenticity of BPMA membership certificates, registration certificates, and ID cards via membership number or QR scan.",
    keywords: "verify certificate, BPMA verification, QR code verification, doctor registration check"
  },
  {
    pageKey: "digilocker",
    title: "DigiLocker Integration | Access BPMA Documents Securely",
    description: "BPMA certificates are recognized by the Government of India and integrated with DigiLocker. Learn how to fetch and store your digital documents.",
    keywords: "DigiLocker BPMA, govt recognized certificate, digital registration card, e-sign documents"
  },
  {
    pageKey: "news",
    title: "News, Circulars & Important Notices | BPMA New Delhi",
    description: "Stay updated with the latest notices, exam schedules, warning bulletins, and legal circulars published by BPMA.",
    keywords: "BPMA notices, physiotherapy news, exam date BPT, council circulars"
  },
  {
    pageKey: "contact",
    title: "Contact Head Office | BPMA Connaught Place New Delhi",
    description: "Get in touch with Bhartiye Physiotherapy Medical Association. Address, official helpline, support email, and location map details.",
    keywords: "BPMA contact, CP Delhi helpline, helpbpma, physiotherapy association phone"
  },
  {
    pageKey: "pre-registration-bills",
    title: "Legal Bills & Pre-Registration Documents | BPMA Library",
    description: "Access official legal bills, draft bills, and notary formats relevant to physiotherapy registration policies in India.",
    keywords: "physiotherapy act bills, legal drafts, notary format PDF, association regulations"
  }
];

const settings = [
  { key: "practitioner_fee", value: "2500" },
  { key: "student_fee", value: "1500" },
  { key: "associate_fee", value: "2000" },
  { key: "lifetime_addon", value: "5000" },
  { key: "exam_questions", value: "30" },
  { key: "exam_time_minutes", value: "30" },
  { key: "quiz_passing_percentage", value: "0" },
  { key: "site_name", value: "Bhartiye Physiotherapy Medical Association" },
  { key: "contact_email", value: "helpbpma@gmail.com" },
  { key: "contact_phone", value: "+91 9990794361" }
];

async function main() {
  console.log("Seeding started...");

  // Load pages seed
  let pagesSeed: any[] = [];
  let blogsSeed: any[] = [];
  try {
    const pagesSeedPath = path.join(__dirname, "pages_seed.json");
    if (fs.existsSync(pagesSeedPath)) {
      const raw = fs.readFileSync(pagesSeedPath, "utf8");
      pagesSeed = JSON.parse(raw);
    }
    const blogsSeedPath = path.join(__dirname, "blogs_seed.json");
    if (fs.existsSync(blogsSeedPath)) {
      const rawB = fs.readFileSync(blogsSeedPath, "utf8");
      blogsSeed = JSON.parse(rawB);
    }
  } catch (err) {
    console.error("Failed to load seed JSON files:", err);
  }

  // Write to JSON Mock Database fallback if present or target file
  const localDbPath = path.join(__dirname, "../bpma_db.json");
  
  const dbData = {
    users: [
      {
        id: "admin_1",
        clerkId: "clerk_admin123",
        email: "admin@bpma.org.in",
        mobile: "9999999999",
        name: "Admin Administrator",
        role: "admin",
        refId: "BPMA-2026-00000",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: "partner_1",
        clerkId: "clerk_partner123",
        email: "partner@bpma.org.in",
        mobile: "8888888888",
        name: "Delhi Institute of Physiotherapy",
        role: "partner",
        refId: "BPMA-2026-00001",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    applications: [
      // Sample application linked to partner to make dashboard look rich
      {
        id: "app_sample",
        userId: "partner_1", // linked temporarily
        fullName: "Delhi Institute of Physiotherapy",
        fatherName: "N/A",
        dateOfBirth: "2000-01-01T00:00:00.000Z",
        gender: "Male",
        address: "Outer Circle, Block N, CP",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110001",
        mobile: "8888888888",
        email: "partner@bpma.org.in",
        qualification: "BPT",
        specialization: "Physiotherapist",
        university: "Delhi University",
        yearOfPassing: 2025,
        status: "APPROVED",
        membershipType: "PRACTITIONER",
        membershipNumber: "125297",
        refId: "BPMA-2026-00001",
        issueDate: new Date().toISOString(),
        expiryDate: new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000).toISOString(),
        isLifetime: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    payments: [
      {
        id: "pay_sample",
        applicationId: "app_sample",
        razorpayOrderId: "order_sample123",
        razorpayPaymentId: "pay_sample123",
        amount: 250000,
        currency: "INR",
        status: "paid",
        method: "upi",
        paidAt: new Date().toISOString(),
        feeSlipGenerated: true,
        createdAt: new Date().toISOString()
      }
    ],
    examQuestions: examQuestions.map((q, i) => ({ id: `q_${i+1}`, ...q, isActive: true, createdAt: new Date().toISOString() })),
    examAttempts: [],
    partners: [
      {
        id: "part_sample",
        userId: "partner_1",
        organizationName: "Delhi Institute of Physiotherapy",
        type: "institute",
        state: "Delhi",
        referralCode: "DIP2026",
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ],
    partnerStudents: [
      {
        id: "stud_1",
        partnerId: "part_sample",
        studentName: "Rahul Kumar",
        email: "rahul@gmail.com",
        mobile: "7777777777",
        qualification: "BPT",
        marks: { Anatomy: 85, Physiology: 78, Clinical: 82 },
        applicationId: null,
        createdAt: new Date().toISOString()
      },
      {
        id: "stud_2",
        partnerId: "part_sample",
        studentName: "Priya Sharma",
        email: "priya@gmail.com",
        mobile: "7666666666",
        qualification: "BPT",
        marks: { Anatomy: 90, Physiology: 88, Clinical: 89 },
        applicationId: null,
        createdAt: new Date().toISOString()
      }
    ],
    notices: notices.map((n, i) => ({ id: `not_${i+1}`, ...n, publishedAt: new Date().toISOString(), createdAt: new Date().toISOString() })),
    seoMetas: seoMetas.map((s, i) => ({ id: `seo_${i+1}`, ...s, updatedAt: new Date().toISOString() })),
    settings: settings.map((s, i) => ({ id: `set_${i+1}`, ...s, updatedAt: new Date().toISOString() })),
    pages: pagesSeed.map((p, i) => ({
      id: `page_ext_${i+1}`,
      slug: p.slug,
      title: p.title,
      content: p.content,
      category: p.category,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })),
    blogs: blogsSeed.map((b, i) => ({
      id: b.id || `blog_ext_${i+1}`,
      slug: b.slug,
      title: b.title,
      excerpt: b.excerpt,
      content: b.content,
      featuredImageUrl: b.featuredImageUrl,
      category: b.category,
      tags: b.tags,
      seoTitle: b.seoTitle,
      seoDescription: b.seoDescription,
      ogImage: b.ogImage,
      canonicalUrl: b.canonicalUrl,
      structuredData: b.structuredData,
      robots: b.robots || "index, follow",
      status: b.status || "PUBLISHED",
      authorId: b.authorId || "BPMA Editorial Team",
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }))
  };

  // Write file
  fs.writeFileSync(localDbPath, JSON.stringify(dbData, null, 2));
  console.log("Mock JSON DB seeded successfully at:", localDbPath);

  // Now seed Prisma database if DATABASE_URL is present
  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("placeholder")) {
    try {
      // Clear tables
      await prisma.setting.deleteMany();
      await prisma.seoMeta.deleteMany();
      await prisma.notice.deleteMany();
      await prisma.examQuestion.deleteMany();
      await prisma.page.deleteMany();
      await prisma.blog.deleteMany();
      
      console.log("Database cleared for seeding...");

      // Seed Settings
      for (const s of settings) {
        await prisma.setting.create({ data: s });
      }
      console.log("Settings seeded in database.");

      // Seed SEO Meta
      for (const s of seoMetas) {
        await prisma.seoMeta.create({ data: s });
      }
      console.log("SEO Metas seeded in database.");

      // Seed Notices
      for (const n of notices) {
        await prisma.notice.create({ data: n });
      }
      console.log("Notices seeded in database.");

      // Seed Exam Questions
      for (const q of examQuestions) {
        await prisma.examQuestion.create({ data: q });
      }
      console.log("Exam Questions seeded in database.");

      // Seed Pages
      for (const p of pagesSeed) {
        await prisma.page.create({
          data: {
            slug: p.slug,
            title: p.title,
            content: p.content,
            category: p.category,
            isActive: true
          }
        });
      }
      console.log("Pages seeded in database.");

      // Seed Blogs
      for (const b of blogsSeed) {
        await prisma.blog.create({
          data: {
            slug: b.slug,
            title: b.title,
            excerpt: b.excerpt,
            content: b.content,
            featuredImageUrl: b.featuredImageUrl,
            category: b.category,
            tags: b.tags,
            seoTitle: b.seoTitle,
            seoDescription: b.seoDescription,
            ogImage: b.ogImage,
            canonicalUrl: b.canonicalUrl,
            structuredData: b.structuredData,
            robots: b.robots || "index, follow",
            status: b.status || "PUBLISHED",
            authorId: b.authorId || "BPMA Editorial Team"
          }
        });
      }
      console.log("Blogs seeded in database.");
      
      // Seed Admin User
      await prisma.user.upsert({
        where: { email: "admin@bpma.org.in" },
        update: {},
        create: {
          clerkId: "clerk_admin123",
          email: "admin@bpma.org.in",
          mobile: "9999999999",
          name: "Admin Administrator",
          role: "admin",
          refId: "BPMA-2026-00000"
        }
      });
      console.log("Admin seeded in database.");

    } catch (dbError) {
      console.error("Failed to seed to database directly, continuing with mock DB seed:", dbError);
    }
  }

  console.log("Seeding complete!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
