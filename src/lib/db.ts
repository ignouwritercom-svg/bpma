import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

// Initialize Prisma
const globalForPrisma = global as unknown as { prisma: PrismaClient };

function getPrismaUrl(): string | undefined {
  let url = process.env.DATABASE_URL;
  if (!url) return undefined;
  
  // Enforce connection limit of 10 in serverless environments to prevent serialization bottlenecks
  if (!url.includes("connection_limit=")) {
    const sep = url.includes("?") ? "&" : "?";
    url = `${url}${sep}connection_limit=10`;
  }
  
  if (url.includes("connect_timeout=")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}connect_timeout=10`;
}

const prismaUrl = getPrismaUrl();
export const prisma = globalForPrisma.prisma || new PrismaClient(prismaUrl ? {
  datasources: {
    db: {
      url: prismaUrl
    }
  }
} : undefined);
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Local JSON File Database Fallback
const DB_FILE_PATH = path.join(process.cwd(), "bpma_db.json");

interface LocalDbData {
  users: any[];
  applications: any[];
  payments: any[];
  examQuestions: any[];
  examAttempts: any[];
  partners: any[];
  partnerStudents: any[];
  partnerInquiries: any[];
  notices: any[];
  seoMetas: any[];
  settings: any[];
  officialDocuments: any[];
  blogs: any[];
  pages: any[];
}

// Helper to load pages from seed file for fallback initialization
function getPagesSeedFallback() {
  try {
    const seedPath = path.join(process.cwd(), "prisma", "pages_seed.json");
    if (fs.existsSync(seedPath)) {
      const raw = fs.readFileSync(seedPath, "utf-8");
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) {
        return list.map((p: any, idx: number) => ({
          id: p.id || `page_${idx + 1}`,
          title: p.title,
          slug: p.slug,
          content: p.content,
          isActive: p.isActive !== undefined ? p.isActive : true,
          category: p.category || "General",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }));
      }
    }
  } catch (e) {
    console.warn("Failed to load pages seed data in db client:", e);
  }
  return [
    {
      id: "page_1",
      title: "Executive Committees & Boards",
      slug: "committees",
      content: "The Bhartiye Physiotherapy Medical Association is guided by various executive committees, academic councils, and disciplinary boards to uphold clinical standards across India.",
      isActive: true,
      category: "Administration",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: "page_2",
      title: "Code of Clinical Conduct & Ethics",
      slug: "code-of-conduct",
      content: "BPMA registered practitioners must adhere to the highest standard of patient care, safety, and ethical rehabilitation practices.",
      isActive: true,
      category: "Ethics & Practice",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: "page_3",
      title: "Academic & Curriculum Standards",
      slug: "academic-standards",
      content: "Recommended syllabus and clinical posting hours for BPT and MPT programs across recognized universities in India.",
      isActive: true,
      category: "Academics",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
}

// Helper to load blogs from seed file for fallback initialization
function getBlogsSeedFallback() {
  try {
    const seedPath = path.join(process.cwd(), "prisma", "blogs_seed.json");
    if (fs.existsSync(seedPath)) {
      const raw = fs.readFileSync(seedPath, "utf-8");
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) {
        return list.map((b: any, idx: number) => ({
          id: b.id || `blog_${idx + 1}`,
          title: b.title,
          slug: b.slug,
          excerpt: b.excerpt || "",
          content: b.content,
          featuredImageUrl: b.featuredImageUrl || "",
          category: b.category || "General",
          tags: b.tags || "",
          seoTitle: b.seoTitle || "",
          seoDescription: b.seoDescription || "",
          ogImage: b.ogImage || "",
          canonicalUrl: b.canonicalUrl || "",
          structuredData: b.structuredData || "",
          robots: b.robots || "index, follow",
          status: b.status || "PUBLISHED",
          authorId: b.authorId || "BPMA Editorial Team",
          publishedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }));
      }
    }
  } catch (e) {
    console.warn("Failed to load blogs seed data in db client:", e);
  }
  return [];
}

const defaultDbData: LocalDbData = {
  users: [],
  applications: [],
  payments: [],
  examQuestions: [],
  examAttempts: [],
  partners: [],
  partnerStudents: [],
  partnerInquiries: [],
  notices: [],
  seoMetas: [],
  settings: [],
  officialDocuments: [
    { id: "doc_1", title: "Physiotherapy Central Council Bill - 2026", code: "BPMA-BILL-2026-04", desc: "Central legislative draft for regulating independent clinical practice and education requirements.", size: "1.4 MB", type: "PDF Legislation", fileUrl: "#", createdAt: new Date().toISOString() },
    { id: "doc_2", title: "Standard Clinical Practice Guidelines", code: "BPMA-GUIDE-V2", desc: "Ethical standard procedures for clinical assessment, diagnosis, and patient rehabilitation management.", size: "840 KB", type: "PDF Code of Conduct", fileUrl: "#", createdAt: new Date().toISOString() },
    { id: "doc_3", title: "BPT Curriculum & Minimum Syllabus Standards", code: "BPMA-SYLL-2025", desc: "Recommended course structure, hours, and clinical posting standards for recognized institutions.", size: "2.1 MB", type: "PDF Academic Syllabus", fileUrl: "#", createdAt: new Date().toISOString() },
    { id: "doc_4", title: "Eligibility Exam Structure & Study Directives", code: "BPMA-EXAM-DIR", desc: "Syllabus details, pattern of questions, and eligibility parameters for passing the online central exam.", size: "450 KB", type: "PDF Exam Guide", fileUrl: "#", createdAt: new Date().toISOString() }
  ],
  blogs: getBlogsSeedFallback(),
  pages: getPagesSeedFallback()
};

let isDbOffline = false;
let dbOfflineUntil = 0;

function isDatabaseOffline(): boolean {
  // Never lockout database queries globally to prevent serverless instances from falling back to ephemeral local storage.
  return false;
}

function markDatabaseOffline() {
  console.warn("Prisma Query Failure: Database connection issue detected.");
  isDbOffline = true;
  dbOfflineUntil = Date.now() + 5000; // Keep track of transient failure but do not lock out
}

// Check if we should use local JSON database fallback
export function useLocalFallback(): boolean {
  if (process.env.USE_MOCK_DB === "true") return true;
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("placeholder")) {
    return true;
  }
  return false;
}

function readLocalDb(): LocalDbData {
  try {
    if (!fs.existsSync(DB_FILE_PATH)) {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(defaultDbData, null, 2));
      return defaultDbData;
    }
    const content = fs.readFileSync(DB_FILE_PATH, "utf-8");
    const data = JSON.parse(content);
    
    // Auto-migrate for existing db files
    if (!data.officialDocuments) {
      data.officialDocuments = defaultDbData.officialDocuments;
    }
    if (!data.partnerInquiries) {
      data.partnerInquiries = [];
    }
    if (!data.blogs || data.blogs.length === 0) {
      data.blogs = getBlogsSeedFallback();
    }
    if (!data.pages || data.pages.length < 14) {
      data.pages = defaultDbData.pages;
    }
    writeLocalDb(data);
    
    return data;
  } catch (error) {
    console.error("Error reading mock DB file, using empty default:", error);
    return defaultDbData;
  }
}

function writeLocalDb(data: LocalDbData) {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing mock DB file:", error);
  }
}

// Mock DB Operations Helper
export const mockDb = {
  user: {
    findUnique: async (args: { where: { id?: string; email?: string; clerkId?: string; mobile?: string; refId?: string } }) => {
      const db = readLocalDb();
      return db.users.find(u => 
        (args.where.id && u.id === args.where.id) ||
        (args.where.email && u.email.toLowerCase() === args.where.email.toLowerCase()) ||
        (args.where.clerkId && u.clerkId === args.where.clerkId) ||
        (args.where.mobile && u.mobile === args.where.mobile) ||
        (args.where.refId && u.refId === args.where.refId)
      ) || null;
    },
    findFirst: async (args?: any) => {
      const db = readLocalDb();
      let users = [...db.users];
      if (args?.where) {
        const w = args.where;
        if (w.id) users = users.filter(u => u.id === w.id);
        if (w.email) users = users.filter(u => u.email?.toLowerCase() === w.email.toLowerCase());
        if (w.clerkId) users = users.filter(u => u.clerkId === w.clerkId);
        if (w.mobile) users = users.filter(u => u.mobile === w.mobile);
        if (w.refId) {
          if (typeof w.refId === 'object' && w.refId.startsWith) {
            users = users.filter(u => u.refId?.startsWith(w.refId.startsWith));
          } else {
            users = users.filter(u => u.refId === w.refId);
          }
        }
      }
      if (args?.orderBy?.createdAt === 'desc') {
        users.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
      return users[0] || null;
    },
    findMany: async (args?: any) => {
      const db = readLocalDb();
      return db.users;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      const newUser = {
        id: args.data.id || `u_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        role: "practitioner",
        ...args.data
      };
      db.users.push(newUser);
      writeLocalDb(db);
      return newUser;
    },
    update: async (args: { where: { id?: string; email?: string }; data: any }) => {
      const db = readLocalDb();
      const index = db.users.findIndex(u => 
        (args.where.id && u.id === args.where.id) ||
        (args.where.email && u.email.toLowerCase() === args.where.email.toLowerCase())
      );
      if (index === -1) throw new Error("User not found for update");
      db.users[index] = {
        ...db.users[index],
        ...args.data,
        updatedAt: new Date().toISOString()
      };
      writeLocalDb(db);
      return db.users[index];
    }
  },
  application: {
    findUnique: async (args: { where: { id?: string; userId?: string; membershipNumber?: string } }) => {
      const db = readLocalDb();
      const app = db.applications.find(a => 
        (args.where.id && a.id === args.where.id) ||
        (args.where.userId && a.userId === args.where.userId) ||
        (args.where.membershipNumber && a.membershipNumber === args.where.membershipNumber)
      );
      if (app) {
        // Hydrate with user details
        const user = db.users.find(u => u.id === app.userId);
        app.user = user || null;
        app.payment = db.payments.find(p => p.applicationId === app.id) || null;
      }
      return app || null;
    },
    findFirst: async (args?: any) => {
      const db = readLocalDb();
      let apps = [...db.applications];
      if (args?.where) {
        const w = args.where;
        if (w.id) apps = apps.filter(a => a.id === w.id);
        if (w.userId) apps = apps.filter(a => a.userId === w.userId);
        if (w.email) apps = apps.filter(a => a.email?.toLowerCase() === w.email.toLowerCase());
        if (w.status) apps = apps.filter(a => a.status === w.status);
      }
      return apps[0] || null;
    },
    findMany: async (args?: { where?: any; orderBy?: any }) => {
      const db = readLocalDb();
      let apps = [...db.applications];
      
      // Basic filter logic for state, qualification, status
      if (args?.where) {
        const w = args.where;
        if (w.status) {
          if (typeof w.status === 'object' && w.status.in) {
            apps = apps.filter(a => w.status.in.includes(a.status));
          } else {
            apps = apps.filter(a => a.status === w.status);
          }
        }
        if (w.state) apps = apps.filter(a => a.state === w.state);
        if (w.qualification) apps = apps.filter(a => a.qualification === w.qualification);
        if (w.specialization) apps = apps.filter(a => a.specialization === w.specialization);
        if (w.membershipNumber) {
          if (w.membershipNumber.not === null) {
            apps = apps.filter(a => a.membershipNumber !== null && a.membershipNumber !== undefined);
          }
        }
      }

      // Hydrate with user details
      apps = apps.map(app => {
        const user = db.users.find(u => u.id === app.userId);
        const payment = db.payments.find(p => p.applicationId === app.id);
        return { ...app, user: user || null, payment: payment || null };
      });

      return apps;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      const newApp = {
        id: `app_${Math.random().toString(36).substr(2, 9)}`,
        status: "DRAFT",
        isLifetime: false,
        specialization: "Physiotherapist",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...args.data
      };
      db.applications.push(newApp);
      writeLocalDb(db);
      return newApp;
    },
    update: async (args: { where: { id?: string; userId?: string }; data: any }) => {
      const db = readLocalDb();
      const index = db.applications.findIndex(a => 
        (args.where.id && a.id === args.where.id) ||
        (args.where.userId && a.userId === args.where.userId)
      );
      if (index === -1) throw new Error("Application not found for update");
      db.applications[index] = {
        ...db.applications[index],
        ...args.data,
        updatedAt: new Date().toISOString()
      };
      writeLocalDb(db);
      return db.applications[index];
    },
    count: async (args?: any) => {
      const apps = await mockDb.application.findMany(args);
      return apps.length;
    }
  },
  payment: {
    findUnique: async (args: { where: { id?: string; applicationId?: string; razorpayOrderId?: string } }) => {
      const db = readLocalDb();
      return db.payments.find(p => 
        (args.where.id && p.id === args.where.id) ||
        (args.where.applicationId && p.applicationId === args.where.applicationId) ||
        (args.where.razorpayOrderId && p.razorpayOrderId === args.where.razorpayOrderId)
      ) || null;
    },
    findMany: async (args?: any) => {
      const db = readLocalDb();
      return db.payments;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      const newPayment = {
        id: `pay_${Math.random().toString(36).substr(2, 9)}`,
        status: "pending",
        currency: "INR",
        createdAt: new Date().toISOString(),
        ...args.data
      };
      db.payments.push(newPayment);
      writeLocalDb(db);
      return newPayment;
    },
    update: async (args: { where: { id?: string; razorpayOrderId?: string; applicationId?: string }; data: any }) => {
      const db = readLocalDb();
      const index = db.payments.findIndex(p => 
        (args.where.id && p.id === args.where.id) ||
        (args.where.razorpayOrderId && p.razorpayOrderId === args.where.razorpayOrderId) ||
        (args.where.applicationId && p.applicationId === args.where.applicationId)
      );
      if (index === -1) throw new Error("Payment not found for update");
      db.payments[index] = {
        ...db.payments[index],
        ...args.data
      };
      writeLocalDb(db);
      return db.payments[index];
    }
  },
  examQuestion: {
    findMany: async (args?: { where?: any }) => {
      const db = readLocalDb();
      let q = [...db.examQuestions];
      if (args?.where) {
        if (args.where.isActive !== undefined) {
          q = q.filter(item => item.isActive === args.where.isActive);
        }
        if (args.where.courseCode !== undefined) {
          q = q.filter(item => item.courseCode === args.where.courseCode);
        }
      }
      return q;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      const newQ = {
        id: `q_${Math.random().toString(36).substr(2, 9)}`,
        isActive: true,
        difficulty: "medium",
        courseCode: "Physiotherapist",
        createdAt: new Date().toISOString(),
        ...args.data
      };
      db.examQuestions.push(newQ);
      writeLocalDb(db);
      return newQ;
    },
    update: async (args: { where: { id: string }; data: any }) => {
      const db = readLocalDb();
      const index = db.examQuestions.findIndex(q => q.id === args.where.id);
      if (index === -1) throw new Error("Question not found");
      db.examQuestions[index] = {
        ...db.examQuestions[index],
        ...args.data
      };
      writeLocalDb(db);
      return db.examQuestions[index];
    },
    delete: async (args: { where: { id: string } }) => {
      const db = readLocalDb();
      const index = db.examQuestions.findIndex(q => q.id === args.where.id);
      if (index === -1) throw new Error("Question not found");
      const removed = db.examQuestions.splice(index, 1)[0];
      writeLocalDb(db);
      return removed;
    }
  },
  examAttempt: {
    findMany: async (args?: { where?: { applicationId?: string } }) => {
      const db = readLocalDb();
      let attempts = [...db.examAttempts];
      const appId = args?.where?.applicationId;
      if (appId) {
        attempts = attempts.filter(a => a.applicationId === appId);
      }
      return attempts;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      const attempt = {
        id: `att_${Math.random().toString(36).substr(2, 9)}`,
        attemptedAt: new Date().toISOString(),
        ...args.data
      };
      db.examAttempts.push(attempt);
      writeLocalDb(db);
      return attempt;
    },
    deleteMany: async (args?: { where?: { applicationId?: string } }) => {
      const db = readLocalDb();
      const appId = args?.where?.applicationId;
      if (appId) {
        const beforeLen = db.examAttempts.length;
        db.examAttempts = db.examAttempts.filter(a => a.applicationId !== appId);
        writeLocalDb(db);
        return { count: beforeLen - db.examAttempts.length };
      }
      return { count: 0 };
    }
  },
  partner: {
    findUnique: async (args: { where: { id?: string; userId?: string; referralCode?: string } }) => {
      const db = readLocalDb();
      const p = db.partners.find(item => 
        (args.where.id && item.id === args.where.id) ||
        (args.where.userId && item.userId === args.where.userId) ||
        (args.where.referralCode && item.referralCode === args.where.referralCode)
      );
      if (p) {
        p.user = db.users.find(u => u.id === p.userId) || null;
        p.students = db.partnerStudents.filter(s => s.partnerId === p.id);
      }
      return p || null;
    },
    findMany: async (args?: any) => {
      const db = readLocalDb();
      return db.partners.map(p => {
        const user = db.users.find(u => u.id === p.userId);
        const students = db.partnerStudents.filter(s => s.partnerId === p.id);
        return { ...p, user: user || null, students };
      });
    },
    findFirst: async (args?: any) => {
      const db = readLocalDb();
      let partners = [...db.partners];
      if (args?.where) {
        if (args.where.userId) partners = partners.filter(p => p.userId === args.where.userId);
        if (args.where.id) partners = partners.filter(p => p.id === args.where.id);
        if (args.where.referralCode) partners = partners.filter(p => p.referralCode === args.where.referralCode);
        if (args.where.isActive !== undefined) partners = partners.filter(p => p.isActive === args.where.isActive);
      }
      const p = partners[0] || null;
      if (p) {
        p.user = db.users.find(u => u.id === p.userId) || null;
        p.students = db.partnerStudents.filter(s => s.partnerId === p.id);
      }
      return p;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      const newPartner = {
        id: `part_${Math.random().toString(36).substr(2, 9)}`,
        isActive: true,
        createdAt: new Date().toISOString(),
        ...args.data
      };
      db.partners.push(newPartner);
      writeLocalDb(db);
      return newPartner;
    },
    update: async (args: { where: { id: string }; data: any }) => {
      const db = readLocalDb();
      const index = db.partners.findIndex(p => p.id === args.where.id);
      if (index === -1) throw new Error("Partner not found");
      db.partners[index] = {
        ...db.partners[index],
        ...args.data
      };
      writeLocalDb(db);
      return db.partners[index];
    },
    count: async (args?: any) => {
      const partners = await mockDb.partner.findMany(args);
      return partners.length;
    }
  },
  partnerStudent: {
    findMany: async (args?: { where?: { partnerId?: string } }) => {
      const db = readLocalDb();
      let students = [...db.partnerStudents];
      const partId = args?.where?.partnerId;
      if (partId) {
        students = students.filter(s => s.partnerId === partId);
      }
      return students;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      const student = {
        id: `stud_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
        ...args.data
      };
      db.partnerStudents.push(student);
      writeLocalDb(db);
      return student;
    },
    update: async (args: { where: { id: string }; data: any }) => {
      const db = readLocalDb();
      const index = db.partnerStudents.findIndex(s => s.id === args.where.id);
      if (index === -1) throw new Error("Student not found");
      db.partnerStudents[index] = {
        ...db.partnerStudents[index],
        ...args.data
      };
      writeLocalDb(db);
      return db.partnerStudents[index];
    }
  },
  partnerInquiry: {
    findMany: async (args?: { where?: any; orderBy?: any }) => {
      const db = readLocalDb();
      let list = [...(db.partnerInquiries || [])];
      if (args?.where) {
        if (args.where.status) list = list.filter(i => i.status === args.where.status);
      }
      if (args?.orderBy?.createdAt === 'desc') {
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
      return list;
    },
    findUnique: async (args: { where: { id: string } }) => {
      const db = readLocalDb();
      return (db.partnerInquiries || []).find(i => i.id === args.where.id) || null;
    },
    findFirst: async (args?: any) => {
      const db = readLocalDb();
      let list = [...(db.partnerInquiries || [])];
      if (args?.where) {
        if (args.where.id) list = list.filter(i => i.id === args.where.id);
        if (args.where.officialEmail) list = list.filter(i => i.officialEmail?.toLowerCase() === args.where.officialEmail.toLowerCase());
      }
      return list[0] || null;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      if (!db.partnerInquiries) db.partnerInquiries = [];
      const item = {
        id: `inq_${Math.random().toString(36).substr(2, 9)}`,
        status: "PENDING",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...args.data
      };
      db.partnerInquiries.push(item);
      writeLocalDb(db);
      return item;
    },
    update: async (args: { where: { id: string }; data: any }) => {
      const db = readLocalDb();
      const index = (db.partnerInquiries || []).findIndex(i => i.id === args.where.id);
      if (index === -1) throw new Error("Inquiry not found");
      db.partnerInquiries[index] = {
        ...db.partnerInquiries[index],
        ...args.data,
        updatedAt: new Date().toISOString()
      };
      writeLocalDb(db);
      return db.partnerInquiries[index];
    },
    delete: async (args: { where: { id: string } }) => {
      const db = readLocalDb();
      const index = (db.partnerInquiries || []).findIndex(i => i.id === args.where.id);
      if (index === -1) throw new Error("Inquiry not found");
      const removed = db.partnerInquiries.splice(index, 1)[0];
      writeLocalDb(db);
      return removed;
    },
    count: async (args?: any) => {
      const db = readLocalDb();
      return (db.partnerInquiries || []).length;
    }
  },
  notice: {
    findMany: async (args?: { where?: any; orderBy?: any }) => {
      const db = readLocalDb();
      let n = [...db.notices];
      if (args?.where) {
        if (args.where.isActive !== undefined) {
          n = n.filter(item => item.isActive === args.where.isActive);
        }
        if (args.where.isPopup !== undefined) {
          n = n.filter(item => item.isPopup === args.where.isPopup);
        }
      }
      if (args?.orderBy?.publishedAt === 'desc' || args?.orderBy?.createdAt === 'desc') {
        n.sort((a, b) => new Date(b.publishedAt || b.createdAt).getTime() - new Date(a.publishedAt || a.createdAt).getTime());
      }
      return n;
    },
    findFirst: async (args?: any) => {
      const db = readLocalDb();
      let n = [...db.notices];
      if (args?.where) {
        if (args.where.isActive !== undefined) {
          n = n.filter(item => item.isActive === args.where.isActive);
        }
        if (args.where.isPopup !== undefined) {
          n = n.filter(item => item.isPopup === args.where.isPopup);
        }
      }
      if (args?.orderBy?.publishedAt === 'desc' || args?.orderBy?.createdAt === 'desc') {
        n.sort((a, b) => new Date(b.publishedAt || b.createdAt).getTime() - new Date(a.publishedAt || a.createdAt).getTime());
      }
      return n[0] || null;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      const notice = {
        id: `not_${Math.random().toString(36).substr(2, 9)}`,
        isActive: true,
        isPopup: false,
        publishedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        ...args.data
      };
      // If setting as popup, turn off other popups
      if (notice.isPopup) {
        db.notices.forEach(item => item.isPopup = false);
      }
      db.notices.push(notice);
      writeLocalDb(db);
      return notice;
    },
    update: async (args: { where: { id: string }; data: any }) => {
      const db = readLocalDb();
      const index = db.notices.findIndex(item => item.id === args.where.id);
      if (index === -1) throw new Error("Notice not found");
      
      // If setting as popup, turn off other popups
      if (args.data.isPopup === true) {
        db.notices.forEach(item => {
          if (item.id !== args.where.id) item.isPopup = false;
        });
      }

      db.notices[index] = {
        ...db.notices[index],
        ...args.data
      };
      writeLocalDb(db);
      return db.notices[index];
    },
    delete: async (args: { where: { id: string } }) => {
      const db = readLocalDb();
      const index = db.notices.findIndex(item => item.id === args.where.id);
      if (index === -1) throw new Error("Notice not found");
      const removed = db.notices.splice(index, 1)[0];
      writeLocalDb(db);
      return removed;
    }
  },
  seoMeta: {
    findUnique: async (args: { where: { pageKey: string } }) => {
      const db = readLocalDb();
      return db.seoMetas.find(s => s.pageKey === args.where.pageKey) || null;
    },
    findMany: async (args?: any) => {
      const db = readLocalDb();
      return db.seoMetas;
    },
    upsert: async (args: { where: { pageKey: string }; update: any; create: any }) => {
      const db = readLocalDb();
      const index = db.seoMetas.findIndex(s => s.pageKey === args.where.pageKey);
      if (index !== -1) {
        db.seoMetas[index] = {
          ...db.seoMetas[index],
          ...args.update,
          updatedAt: new Date().toISOString()
        };
        writeLocalDb(db);
        return db.seoMetas[index];
      } else {
        const item = {
          id: `seo_${Math.random().toString(36).substr(2, 9)}`,
          updatedAt: new Date().toISOString(),
          ...args.create
        };
        db.seoMetas.push(item);
        writeLocalDb(db);
        return item;
      }
    }
  },
  setting: {
    findMany: async (args?: any) => {
      const db = readLocalDb();
      return db.settings;
    },
    findUnique: async (args: { where: { key: string } }) => {
      const db = readLocalDb();
      return db.settings.find(s => s.key === args.where.key) || null;
    },
    upsert: async (args: { where: { key: string }; update: any; create: any }) => {
      const db = readLocalDb();
      const index = db.settings.findIndex(s => s.key === args.where.key);
      if (index !== -1) {
        db.settings[index] = {
          ...db.settings[index],
          ...args.update,
          updatedAt: new Date().toISOString()
        };
        writeLocalDb(db);
        return db.settings[index];
      } else {
        const item = {
          id: `set_${Math.random().toString(36).substr(2, 9)}`,
          updatedAt: new Date().toISOString(),
          ...args.create
        };
        db.settings.push(item);
        writeLocalDb(db);
        return item;
      }
    }
  },
  officialDocument: {
    findMany: async (args?: any) => {
      const db = readLocalDb();
      return db.officialDocuments || [];
    },
    findUnique: async (args: { where: { id: string } }) => {
      const db = readLocalDb();
      return db.officialDocuments?.find(d => d.id === args.where.id) || null;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      if (!db.officialDocuments) db.officialDocuments = [];
      const newDoc = {
        id: `doc_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
        ...args.data
      };
      db.officialDocuments.push(newDoc);
      writeLocalDb(db);
      return newDoc;
    },
    update: async (args: { where: { id: string }; data: any }) => {
      const db = readLocalDb();
      const idx = db.officialDocuments?.findIndex(d => d.id === args.where.id);
      if (idx !== undefined && idx !== -1) {
        db.officialDocuments[idx] = {
          ...db.officialDocuments[idx],
          ...args.data
        };
        writeLocalDb(db);
        return db.officialDocuments[idx];
      }
      return null;
    },
    delete: async (args: { where: { id: string } }) => {
      const db = readLocalDb();
      const idx = db.officialDocuments?.findIndex(d => d.id === args.where.id);
      if (idx !== undefined && idx !== -1) {
        const deleted = db.officialDocuments.splice(idx, 1)[0];
        writeLocalDb(db);
        return deleted;
      }
      return null;
    }
  },
  blog: {
    findMany: async (args?: any) => {
      const db = readLocalDb();
      let list = [...(db.blogs || [])];
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      return list;
    },
    findUnique: async (args: { where: { id?: string; slug?: string } }) => {
      const db = readLocalDb();
      return (db.blogs || []).find(b => 
        (args.where.id && b.id === args.where.id) ||
        (args.where.slug && b.slug === args.where.slug)
      ) || null;
    },
    findFirst: async (args?: { where: { id?: string; slug?: string } }) => {
      const db = readLocalDb();
      return (db.blogs || []).find(b => 
        (args?.where?.id && b.id === args.where.id) ||
        (args?.where?.slug && b.slug === args.where.slug)
      ) || null;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      if (!db.blogs) db.blogs = [];
      const newBlog = {
        id: `blog_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...args.data
      };
      db.blogs.push(newBlog);
      writeLocalDb(db);
      return newBlog;
    },
    update: async (args: { where: { id: string }; data: any }) => {
      const db = readLocalDb();
      const idx = db.blogs?.findIndex(b => b.id === args.where.id);
      if (idx !== undefined && idx !== -1) {
        db.blogs[idx] = {
          ...db.blogs[idx],
          ...args.data,
          updatedAt: new Date().toISOString()
        };
        writeLocalDb(db);
        return db.blogs[idx];
      }
      return null;
    },
    upsert: async (args: { where: { slug: string }; update: any; create: any }) => {
      const db = readLocalDb();
      if (!db.blogs) db.blogs = [];
      const index = db.blogs.findIndex(b => b.slug === args.where.slug);
      if (index !== -1) {
        db.blogs[index] = {
          ...db.blogs[index],
          ...args.update,
          updatedAt: new Date().toISOString()
        };
        writeLocalDb(db);
        return db.blogs[index];
      } else {
        const item = {
          id: `blog_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...args.create
        };
        db.blogs.push(item);
        writeLocalDb(db);
        return item;
      }
    },
    delete: async (args: { where: { id: string } }) => {
      const db = readLocalDb();
      const idx = db.blogs?.findIndex(b => b.id === args.where.id);
      if (idx !== undefined && idx !== -1) {
        const deleted = db.blogs.splice(idx, 1)[0];
        writeLocalDb(db);
        return deleted;
      }
      return null;
    },
    count: async (args?: any) => {
      const db = readLocalDb();
      return (db.blogs || []).length;
    }
  },
  page: {
    findMany: async (args?: any) => {
      const db = readLocalDb();
      let list = [...(db.pages || [])];
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      return list;
    },
    findUnique: async (args: { where: { id?: string; slug?: string } }) => {
      const db = readLocalDb();
      return (db.pages || []).find(p => 
        (args.where.id && p.id === args.where.id) ||
        (args.where.slug && p.slug === args.where.slug)
      ) || null;
    },
    findFirst: async (args?: { where: { id?: string; slug?: string } }) => {
      const db = readLocalDb();
      return (db.pages || []).find(p => 
        (args?.where?.id && p.id === args.where.id) ||
        (args?.where?.slug && p.slug === args.where.slug)
      ) || null;
    },
    create: async (args: { data: any }) => {
      const db = readLocalDb();
      if (!db.pages) db.pages = [];
      const newPage = {
        id: `page_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...args.data
      };
      db.pages.push(newPage);
      writeLocalDb(db);
      return newPage;
    },
    update: async (args: { where: { id: string }; data: any }) => {
      const db = readLocalDb();
      const idx = db.pages?.findIndex(p => p.id === args.where.id);
      if (idx !== undefined && idx !== -1) {
        db.pages[idx] = {
          ...db.pages[idx],
          ...args.data,
          updatedAt: new Date().toISOString()
        };
        writeLocalDb(db);
        return db.pages[idx];
      }
      return null;
    },
    upsert: async (args: { where: { slug: string }; update: any; create: any }) => {
      const db = readLocalDb();
      if (!db.pages) db.pages = [];
      const index = db.pages.findIndex(p => p.slug === args.where.slug);
      if (index !== -1) {
        db.pages[index] = {
          ...db.pages[index],
          ...args.update,
          updatedAt: new Date().toISOString()
        };
        writeLocalDb(db);
        return db.pages[index];
      } else {
        const item = {
          id: `page_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...args.create
        };
        db.pages.push(item);
        writeLocalDb(db);
        return item;
      }
    },
    delete: async (args: { where: { id: string } }) => {
      const db = readLocalDb();
      const idx = db.pages?.findIndex(p => p.id === args.where.id);
      if (idx !== undefined && idx !== -1) {
        const deleted = db.pages.splice(idx, 1)[0];
        writeLocalDb(db);
        return deleted;
      }
      return null;
    },
    count: async (args?: any) => {
      const db = readLocalDb();
      return (db.pages || []).length;
    }
  }
};

// Resilient wrapper that catches DB connection failures and dynamically falls back to mockDb
const delegateCache = new Map<string, any>();

function createResilientModelDelegate(modelName: string) {
  if (delegateCache.has(modelName)) {
    return delegateCache.get(modelName);
  }

  const realDelegate = (prisma as any)[modelName];
  const mockDelegate = (mockDb as any)[modelName];

  if (!realDelegate) {
    return mockDelegate;
  }

  const proxyDelegate = new Proxy(realDelegate, {
    get(target, prop) {
      const realFunc = target[prop];
      const mockFunc = mockDelegate ? mockDelegate[prop] : null;

      if (typeof realFunc === "function") {
        return async function (...args: any[]) {
          const isWriteOp = ["create", "update", "upsert", "delete", "deleteMany", "updateMany"].includes(prop as string);
          try {
            const result = await realFunc.apply(target, args);
            if (isWriteOp && mockFunc) {
              try {
                await mockFunc.apply(mockDelegate, args);
              } catch (mockErr) {
                console.error(`Failed to mirror write operation to mock DB for ${modelName}.${String(prop)}:`, mockErr);
              }
            }
            return result;
          } catch (error: any) {
            const errMsg = error?.message || "";
            const isConnectionError = 
              error?.code?.startsWith("P1") || 
              errMsg.includes("Can't reach database") ||
              errMsg.includes("PrismaClientInitializationError") ||
              errMsg.includes("connection") ||
              errMsg.includes("timed out") ||
              errMsg.includes("timeout") ||
              errMsg.includes("socket");

            if (isConnectionError) {
              markDatabaseOffline();
              // Prevent silent fallback on write operations to avoid data loss
              if (isWriteOp) {
                console.error(`Database write failed for ${modelName}.${String(prop)}. Throwing error to prevent silent data loss:`, error);
                throw new Error(`Database connection failed for write operation: ${error.message || error}`);
              }
              if (process.env.USE_MOCK_DB === "true" && mockFunc) {
                console.warn(`Database connection failed for ${modelName}.${String(prop)}. Falling back to mock JSON database. Error:`, error);
                return await mockFunc.apply(mockDelegate, args);
              }
            }
            throw error;
          }
        };
      }
      return realFunc;
    }
  });

  delegateCache.set(modelName, proxyDelegate);
  return proxyDelegate;
}

// Unified client that decides between real Prisma and local JSON mock DB
export const db = new Proxy({} as typeof prisma & typeof mockDb, {
  get(target, prop) {
    if (useLocalFallback()) {
      return (mockDb as any)[prop];
    }
    return createResilientModelDelegate(prop as string);
  }
});
