"use client";

import { useState, useTransition, useEffect, Fragment } from "react";
import { useRouter } from "next/navigation";
import { 
  adminApproveApplicationAction, 
  adminRejectApplicationAction, 
  adminSaveNoticeAction,
  adminUpdateSettingsAction,
  adminSaveQuestionAction,
  adminDeleteQuestionAction,
  adminSaveOfficialDocumentAction,
  adminDeleteOfficialDocumentAction,
  adminCreatePartnerAction,
  getCoursePricesAction,
  adminSaveCoursesAction,
  adminUpdateSeoAction,
  setUserPasswordAction,
  adminUpdateUserPasswordAction,
  adminDirectRegisterMemberAction,
  adminSendCustomEmailAction,
  adminDeleteMemberAction,
  adminUpdateMemberDetailsAction,
  adminApprovePartnerInquiryAction,
  adminDeletePartnerInquiryAction,
  type CourseEntry
} from "@/app/actions";
import { getAllUniqueCourses, categories, isDiploma, formatNameWithDegreeRules } from "@/lib/courses";

function resolveCourseCode(rawQual?: string | null): string {
  if (!rawQual) return "BPT";
  const trimmed = rawQual.trim();
  const upper = trimmed.toUpperCase();

  for (const cat of categories) {
    for (const spec of cat.specializations) {
      for (const opt of spec.options) {
        if (
          opt.code.toUpperCase() === upper ||
          opt.name.toUpperCase() === upper ||
          upper.includes(opt.code.toUpperCase())
        ) {
          return opt.code;
        }
      }
    }
  }
  return trimmed || "BPT";
}

import { BulkUploadModal } from "./BulkUploadModal";

interface Application {
  id: string;
  fullName: string;
  fatherName: string;
  state: string;
  qualification: string;
  university: string;
  yearOfPassing: number;
  rollNumber?: string | null;
  status: string;
  refId?: string | null;
  examPassed?: boolean | null;
  examScore: number | null;
  degreeUrl?: string | null;
  marksheetUrl?: string | null;
  photoUrl?: string | null;
  idProofUrl?: string | null;
  notaryUrl?: string | null;
  uploadedNotaryUrl?: string | null;
}

interface Notice {
  id: string;
  title: string;
  titleHindi: string | null;
  content: string;
  contentHindi: string | null;
  type: string;
  isActive: boolean;
  publishedAt: Date | string;
}

interface Setting {
  id: string;
  key: string;
  value: string;
}

interface ExamQuestion {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  category: string;
  difficulty: string;
  isActive: boolean;
  courseCode?: string;
}

interface User {
  id: string;
  clerkId: string;
  email: string;
  mobile: string;
  password?: string | null;
  name: string;
  role: string;
  refId: string;
  createdAt: Date | string;
}

interface AllApplication {
  id: string;
  userId: string;
  fullName: string;
  fatherName?: string | null;
  dateOfBirth?: Date | string | null;
  gender?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  mobile?: string | null;
  email?: string | null;
  qualification?: string | null;
  specialization?: string | null;
  university?: string | null;
  yearOfPassing?: number | null;
  rollNumber?: string | null;
  membershipNumber?: string | null;
  status: string;
  refId?: string | null;
  photoUrl?: string | null;
  degreeUrl?: string | null;
  marksheetUrl?: string | null;
  idProofUrl?: string | null;
  marksheet10Url?: string | null;
  marksheet12Url?: string | null;
  aadhaarBackUrl?: string | null;
  otherDoc1Url?: string | null;
  uploadedNotaryUrl?: string | null;
  issueDate?: Date | string | null;
  expiryDate?: Date | string | null;
}

interface SeoMeta {
  id?: string;
  pageKey: string;
  title: string;
  description: string;
  keywords?: string | null;
  canonicalUrl?: string | null;
  structuredData?: string | null;
  updatedAt?: Date | string;
}

export default function AdminClient({
  applications,
  notices,
  settings,
  metrics,
  examQuestions = [],
  users = [],
  allApplications = [],
  officialDocuments = [],
  partners = [],
  partnerInquiries = [],
  seoMetas = [],
  blogs = [],
  pages = []
}: {
  applications: Application[];
  notices: Notice[];
  settings: Setting[];
  metrics: { totalPractitioners: number; pendingReview: number; totalPartners: number };
  examQuestions?: ExamQuestion[];
  users?: User[];
  allApplications?: AllApplication[];
  officialDocuments?: any[];
  partners?: any[];
  partnerInquiries?: any[];
  seoMetas?: SeoMeta[];
  blogs?: any[];
  pages?: any[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("applications");
  const [isPending, startTransition] = useTransition();

  // Filter & Search states for registered members
  const [memberSearch, setMemberSearch] = useState("");
  const [memberRoleFilter, setMemberRoleFilter] = useState("all");
  const [memberPasswordFilter, setMemberPasswordFilter] = useState("all");

  // Admin password reset states
  const [adminNewPassword, setAdminNewPassword] = useState("");
  const [adminConfirmPassword, setAdminConfirmPassword] = useState("");

  // Member password reset states
  const [passwordChangeUser, setPasswordChangeUser] = useState<User | null>(null);
  const [newPasswordForUser, setNewPasswordForUser] = useState("");

  // Review states
  const [rejectionNote, setRejectionNote] = useState("");
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  // New Notice form state
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeTitleHindi, setNoticeTitleHindi] = useState("");
  const [noticeContent, setNoticeContent] = useState("");
  const [noticeContentHindi, setNoticeContentHindi] = useState("");
  const [noticeType, setNoticeType] = useState("general");

  // System Settings state
  const [helpline, setHelpline] = useState(settings.find(s => s.key === "helpline_phone")?.value || "");
  const [email, setEmail] = useState(settings.find(s => s.key === "support_email")?.value || "");

  // Exam Config settings state
  const [quizQuestionsCount, setQuizQuestionsCount] = useState(
    settings.find(s => s.key === "quiz_total_questions")?.value || "30"
  );
  const [quizPassingPct, setQuizPassingPct] = useState(
    settings.find(s => s.key === "quiz_passing_percentage")?.value || "0"
  );
  const [quizTimeLimit, setQuizTimeLimit] = useState(
    settings.find(s => s.key === "quiz_time_limit")?.value || "1800"
  );

  // Exam Question management states
  const [editingQuestion, setEditingQuestion] = useState<ExamQuestion | null>(null);
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);

  // Filter & Search states for exam questions
  const [questionSearch, setQuestionSearch] = useState("");
  const [questionCategoryFilter, setQuestionCategoryFilter] = useState("all");
  const [questionCourseFilter, setQuestionCourseFilter] = useState("all");

  // Official Document CMS states
  const [docTitle, setDocTitle] = useState("");
  const [docCode, setDocCode] = useState("");
  const [docDesc, setDocDesc] = useState("");
  const [docSize, setDocSize] = useState("");
  const [docType, setDocType] = useState("PDF Legislation");
  const [docFileUrl, setDocFileUrl] = useState("");
  const [docFileBase64, setDocFileBase64] = useState<string | null>(null);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [docSearch, setDocSearch] = useState("");

  // Direct Membership Registration form states
  const [directFullName, setDirectFullName] = useState("");
  const [directFatherName, setDirectFatherName] = useState("");
  const [directDob, setDirectDob] = useState("1995-01-01");
  const [directGender, setDirectGender] = useState("Male");
  const [directEmail, setDirectEmail] = useState("");
  const [directMobile, setDirectMobile] = useState("");
  const [directAddress, setDirectAddress] = useState("");
  const [directCity, setDirectCity] = useState("");
  const [directState, setDirectState] = useState("");
  const [directPincode, setDirectPincode] = useState("");
  const [directQualification, setDirectQualification] = useState("BPT");
  const [directUniversity, setDirectUniversity] = useState("");
  const [directYearOfPassing, setDirectYearOfPassing] = useState(new Date().getFullYear());
  const [directRollNumber, setDirectRollNumber] = useState("");
  const [directCustomMembershipNo, setDirectCustomMembershipNo] = useState("");
  const [directPaymentMethod, setDirectPaymentMethod] = useState("CASH");
  const [directPaymentDetails, setDirectPaymentDetails] = useState("");
  const [directError, setDirectError] = useState("");
  const [directSuccess, setDirectSuccess] = useState("");
  const [directIsSubmitting, setDirectIsSubmitting] = useState(false);
  // Direct Membership Registration document states (8 docs total: 6 mandatory, 2 optional)
  const [directPhoto, setDirectPhoto] = useState<string | null>(null);
  const [directPhotoName, setDirectPhotoName] = useState("");
  const [directDegree, setDirectDegree] = useState<string | null>(null);
  const [directDegreeName, setDirectDegreeName] = useState("");
  const [directMarksheet, setDirectMarksheet] = useState<string | null>(null);
  const [directMarksheetName, setDirectMarksheetName] = useState("");
  const [directMarksheet10, setDirectMarksheet10] = useState<string | null>(null);
  const [directMarksheet10Name, setDirectMarksheet10Name] = useState("");
  const [directMarksheet12, setDirectMarksheet12] = useState<string | null>(null);
  const [directMarksheet12Name, setDirectMarksheet12Name] = useState("");
  const [directIdProof, setDirectIdProof] = useState<string | null>(null);
  const [directIdProofName, setDirectIdProofName] = useState("");
  const [directAadhaarBack, setDirectAadhaarBack] = useState<string | null>(null);
  const [directAadhaarBackName, setDirectAadhaarBackName] = useState("");
  const [directOtherDoc1, setDirectOtherDoc1] = useState<string | null>(null);
  const [directOtherDoc1Name, setDirectOtherDoc1Name] = useState("");

  const handleDirectFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (v: string | null) => void,
    nameSetter: (n: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert("File must be under 5MB"); return; }
    nameSetter(file.name);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          const MAX = 1200;
          if (w > h ? w > MAX : h > MAX) { if (w > h) { h *= MAX / w; w = MAX; } else { w *= MAX / h; h = MAX; } }
          const canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) { ctx.drawImage(img, 0, 0, w, h); setter(canvas.toDataURL("image/jpeg", 0.7)); }
          else setter(ev.target?.result as string);
        };
        img.src = ev.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onloadend = () => setter(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  // Delete Member state & handlers
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<any | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);

  const handleDeleteMemberConfirm = async () => {
    if (!deleteConfirmUser) return;
    setIsDeletingUser(true);
    try {
      const res = await adminDeleteMemberAction(deleteConfirmUser.id);
      if (res.success) {
        alert(`Member ${deleteConfirmUser.name} (${deleteConfirmUser.email}) has been permanently deleted.`);
        setDeleteConfirmUser(null);
        router.refresh();
      } else {
        alert(res.error || "Failed to delete member.");
      }
    } catch (err: any) {
      alert(err.message || "An error occurred while deleting member.");
    } finally {
      setIsDeletingUser(false);
    }
  };

  // Edit Member state & handlers
  const [editingMemberUser, setEditingMemberUser] = useState<any | null>(null);
  const [isUpdatingMember, setIsUpdatingMember] = useState(false);
  const [editMemberError, setEditMemberError] = useState("");
  const [editMemberSuccess, setEditMemberSuccess] = useState("");
  const [editFormData, setEditFormData] = useState({
    fullName: "",
    fatherName: "",
    dateOfBirth: "1995-01-01",
    gender: "Male",
    email: "",
    mobile: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    qualification: "BPT",
    university: "",
    yearOfPassing: new Date().getFullYear(),
    rollNumber: "",
    membershipNumber: "",
    status: "APPROVED",
    photoUrl: "",
    degreeUrl: "",
    marksheetUrl: "",
    marksheet10Url: "",
    marksheet12Url: "",
    idProofUrl: "",
    aadhaarBackUrl: "",
    otherDoc1Url: ""
  });
  const [editDocNames, setEditDocNames] = useState<{ [key: string]: string }>({});

  const openEditMemberModal = (user: any) => {
    const app = allApplications.find((a) => a.userId === user.id);
    setEditingMemberUser(user);
    setEditMemberError("");
    setEditMemberSuccess("");
    setEditFormData({
      fullName: app?.fullName || user.name || "",
      fatherName: app?.fatherName || "",
      dateOfBirth: app?.dateOfBirth ? new Date(app.dateOfBirth).toISOString().substring(0, 10) : "1995-01-01",
      gender: app?.gender || "Male",
      email: app?.email || user.email || "",
      mobile: app?.mobile || user.mobile || "",
      address: app?.address || "",
      city: app?.city || "",
      state: app?.state || "",
      pincode: app?.pincode || "",
      qualification: app?.qualification || "BPT",
      university: app?.university || "",
      yearOfPassing: app?.yearOfPassing || new Date().getFullYear(),
      rollNumber: app?.rollNumber || "",
      membershipNumber: app?.membershipNumber || app?.refId || user.refId || "",
      status: app?.status || "APPROVED",
      photoUrl: app?.photoUrl || "",
      degreeUrl: app?.degreeUrl || "",
      marksheetUrl: app?.marksheetUrl || "",
      marksheet10Url: app?.marksheet10Url || "",
      marksheet12Url: app?.marksheet12Url || "",
      idProofUrl: app?.idProofUrl || "",
      aadhaarBackUrl: app?.aadhaarBackUrl || "",
      otherDoc1Url: app?.otherDoc1Url || ""
    });
    setEditDocNames({});
  };

  const handleEditFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    fieldKey: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert("File size must be under 5MB"); return; }
    setEditDocNames((prev) => ({ ...prev, [fieldKey]: file.name }));

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          const MAX = 1200;
          if (w > h ? w > MAX : h > MAX) { if (w > h) { h *= MAX / w; w = MAX; } else { w *= MAX / h; h = MAX; } }
          const canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            setEditFormData((prev) => ({ ...prev, [fieldKey]: canvas.toDataURL("image/jpeg", 0.7) }));
          } else {
            setEditFormData((prev) => ({ ...prev, [fieldKey]: ev.target?.result as string }));
          }
        };
        img.src = ev.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditFormData((prev) => ({ ...prev, [fieldKey]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveEditMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMemberUser) return;
    setIsUpdatingMember(true);
    setEditMemberError("");
    setEditMemberSuccess("");

    try {
      const res = await adminUpdateMemberDetailsAction({
        userId: editingMemberUser.id,
        ...editFormData
      });

      if (res.success) {
        setEditMemberSuccess("✓ Member details updated! New certificates and QR code regenerated.");
        setTimeout(() => {
          setEditingMemberUser(null);
          router.refresh();
        }, 1200);
      } else {
        setEditMemberError(res.error || "Failed to update member.");
      }
    } catch (err: any) {
      setEditMemberError(err.message || "Failed to update member details.");
    } finally {
      setIsUpdatingMember(false);
    }
  };

  // Show Certificates state & handlers
  const [viewingCertificatesUser, setViewingCertificatesUser] = useState<any | null>(null);

  // SEO Meta management states
  const [selectedSeoPageKey, setSelectedSeoPageKey] = useState("home");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [seoCanonicalUrl, setSeoCanonicalUrl] = useState("");
  const [seoStructuredData, setSeoStructuredData] = useState("");

  const PUBLIC_PAGES = [
    { key: "home", name: "Home Page", path: "/" },
    { key: "about", name: "About Us", path: "/about" },
    { key: "contact", name: "Contact Us", path: "/contact" },
    { key: "news", name: "Circulars & News", path: "/news" },
    { key: "verify", name: "Verify Credentials", path: "/verify" },
    { key: "digilocker", name: "DigiLocker Guide", path: "/digilocker" },
    { key: "pre-registration-bills", name: "Pre-Membership Bills", path: "/pre-registration-bills" },
    { key: "register", name: "Membership Signup", path: "/register" }
  ];

  const selectSeoPage = (pageKey: string) => {
    setSelectedSeoPageKey(pageKey);
    const existing = (seoMetas || []).find((s: any) => s.pageKey === pageKey);
    if (existing) {
      setSeoTitle(existing.title || "");
      setSeoDescription(existing.description || "");
      setSeoKeywords(existing.keywords || "");
      setSeoCanonicalUrl(existing.canonicalUrl || "");
      setSeoStructuredData(existing.structuredData || "");
    } else {
      setSeoTitle("");
      setSeoDescription("");
      setSeoKeywords("");
      setSeoCanonicalUrl("");
      setSeoStructuredData("");
    }
  };

  useEffect(() => {
    const existing = (seoMetas || []).find((s: any) => s.pageKey === selectedSeoPageKey);
    if (existing) {
      setSeoTitle(existing.title || "");
      setSeoDescription(existing.description || "");
      setSeoKeywords(existing.keywords || "");
      setSeoCanonicalUrl(existing.canonicalUrl || "");
      setSeoStructuredData(existing.structuredData || "");
    } else {
      setSeoTitle("");
      setSeoDescription("");
      setSeoKeywords("");
      setSeoCanonicalUrl("");
      setSeoStructuredData("");
    }
  }, [selectedSeoPageKey, seoMetas]);

  // Blogs & Pages states
  const [blogsList, setBlogsList] = useState<any[]>(blogs);
  const [pagesList, setPagesList] = useState<any[]>(pages);
  const [editingBlog, setEditingBlog] = useState<any | null>(null);
  const [isBlogFormOpen, setIsBlogFormOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<any | null>(null);
  const [isPageFormOpen, setIsPageFormOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkType, setBulkType] = useState<"blogs" | "pages">("blogs");
  const [blogSearch, setBlogSearch] = useState("");
  const [pageSearch, setPageSearch] = useState("");

  // Send Custom Email states
  const [emailRecipientGroup, setEmailRecipientGroup] = useState<"partners" | "members" | "all" | "individual">("partners");
  const [selectedIndividualEmails, setSelectedIndividualEmails] = useState<string[]>([]);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBodyContent, setEmailBodyContent] = useState("");
  const [emailHindiFooter, setEmailHindiFooter] = useState("");
  const [emailSearchQuery, setEmailSearchQuery] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailResult, setEmailResult] = useState<{ success: boolean; successCount: number; failCount: number; error?: string } | null>(null);


  const [blogFormState, setBlogFormState] = useState({
    title: "",
    excerpt: "",
    content: "",
    featuredImageUrl: "",
    category: "General",
    tags: "",
    seoTitle: "",
    seoDescription: "",
    ogImage: "",
    canonicalUrl: "",
    structuredData: "",
    robots: "index, follow",
    status: "DRAFT"
  });

  const [pageFormState, setPageFormState] = useState({
    title: "",
    content: "",
    category: "General",
    seoTitle: "",
    seoDescription: "",
    ogImage: "",
    canonicalUrl: "",
    structuredData: "",
    robots: "index, follow",
    status: "DRAFT",
    featuredImageUrl: ""
  });

  const fetchBlogs = async () => {
    try {
      const res = await fetch("/api/admin/blogs");
      if (res.ok) {
        const data = await res.json();
        setBlogsList(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPages = async () => {
    try {
      const res = await fetch("/api/admin/pages");
      if (res.ok) {
        const data = await res.json();
        setPagesList(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditBlog = (blog: any) => {
    setEditingBlog(blog);
    setBlogFormState({
      title: blog.title || "",
      excerpt: blog.excerpt || "",
      content: blog.content || "",
      featuredImageUrl: blog.featuredImageUrl || "",
      category: blog.category || "General",
      tags: blog.tags || "",
      seoTitle: blog.seoTitle || "",
      seoDescription: blog.seoDescription || "",
      ogImage: blog.ogImage || "",
      canonicalUrl: blog.canonicalUrl || "",
      structuredData: blog.structuredData || "",
      robots: blog.robots || "index, follow",
      status: blog.status || "DRAFT"
    });
    setIsBlogFormOpen(true);
  };

  const handleCreateBlogOpen = () => {
    setEditingBlog(null);
    setBlogFormState({
      title: "",
      excerpt: "",
      content: "",
      featuredImageUrl: "",
      category: "General",
      tags: "",
      seoTitle: "",
      seoDescription: "",
      ogImage: "",
      canonicalUrl: "",
      structuredData: "",
      robots: "index, follow",
      status: "DRAFT"
    });
    setIsBlogFormOpen(true);
  };

  const handleEditPage = (page: any) => {
    setEditingPage(page);
    setPageFormState({
      title: page.title || "",
      content: page.content || "",
      category: page.category || "General",
      seoTitle: page.seoTitle || "",
      seoDescription: page.seoDescription || "",
      ogImage: page.ogImage || "",
      canonicalUrl: page.canonicalUrl || "",
      structuredData: page.structuredData || "",
      robots: page.robots || "index, follow",
      status: page.isActive ? "PUBLISHED" : "DRAFT",
      featuredImageUrl: page.featuredImageUrl || ""
    });
    setIsPageFormOpen(true);
  };

  const handleCreatePageOpen = () => {
    setEditingPage(null);
    setPageFormState({
      title: "",
      content: "",
      category: "General",
      seoTitle: "",
      seoDescription: "",
      ogImage: "",
      canonicalUrl: "",
      structuredData: "",
      robots: "index, follow",
      status: "DRAFT",
      featuredImageUrl: ""
    });
    setIsPageFormOpen(true);
  };

  const handleSaveBlogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let cleanJson = blogFormState.structuredData.trim();
    if (cleanJson.startsWith("<script") && cleanJson.endsWith("</script>")) {
      const startIdx = cleanJson.indexOf(">") + 1;
      const endIdx = cleanJson.lastIndexOf("<");
      if (startIdx > 0 && endIdx > startIdx) {
        cleanJson = cleanJson.substring(startIdx, endIdx).trim();
      }
    }
    if (cleanJson) {
      try {
        JSON.parse(cleanJson);
      } catch (err) {
        alert("Warning: Structured Data JSON is invalid. Please check formatting.");
        return;
      }
    }

    try {
      const method = editingBlog?.id ? "PUT" : "POST";
      const payload = {
        ...blogFormState,
        structuredData: cleanJson,
        id: editingBlog?.id
      };
      const res = await fetch("/api/admin/blogs", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert(editingBlog?.id ? "Blog post updated successfully!" : "Blog post created successfully!");
        setIsBlogFormOpen(false);
        setEditingBlog(null);
        fetchBlogs();
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to save blog post");
      }
    } catch (err: any) {
      alert(err.message || "An error occurred");
    }
  };

  const handleDeleteBlogClick = async (id: string) => {
    if (!confirm("Are you sure you want to delete this blog post?")) return;
    try {
      const res = await fetch("/api/admin/blogs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        alert("Blog post deleted successfully!");
        fetchBlogs();
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete blog post");
      }
    } catch (err: any) {
      alert(err.message || "An error occurred");
    }
  };

  const handleSavePageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let cleanJson = pageFormState.structuredData.trim();
    if (cleanJson.startsWith("<script") && cleanJson.endsWith("</script>")) {
      const startIdx = cleanJson.indexOf(">") + 1;
      const endIdx = cleanJson.lastIndexOf("<");
      if (startIdx > 0 && endIdx > startIdx) {
        cleanJson = cleanJson.substring(startIdx, endIdx).trim();
      }
    }
    if (cleanJson) {
      try {
        JSON.parse(cleanJson);
      } catch (err) {
        alert("Warning: Structured Data JSON is invalid. Please check formatting.");
        return;
      }
    }

    try {
      const method = editingPage?.id ? "PUT" : "POST";
      const payload = {
        ...pageFormState,
        structuredData: cleanJson,
        id: editingPage?.id
      };
      const res = await fetch("/api/admin/pages", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert(editingPage?.id ? "Page updated successfully!" : "Page created successfully!");
        setIsPageFormOpen(false);
        setEditingPage(null);
        fetchPages();
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to save page");
      }
    } catch (err: any) {
      alert(err.message || "An error occurred");
    }
  };

  const handleDeletePageClick = async (id: string) => {
    if (!confirm("Are you sure you want to delete this page?")) return;
    try {
      const res = await fetch("/api/admin/pages", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        alert("Page deleted successfully!");
        fetchPages();
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete page");
      }
    } catch (err: any) {
      alert(err.message || "An error occurred");
    }
  };

  const handleSaveSeo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!seoTitle || !seoDescription) {
      alert("SEO Title and Description are required.");
      return;
    }

    let cleanJson = seoStructuredData.trim();
    if (cleanJson.startsWith("<script") && cleanJson.endsWith("</script>")) {
      const startIdx = cleanJson.indexOf(">") + 1;
      const endIdx = cleanJson.lastIndexOf("<");
      if (startIdx > 0 && endIdx > startIdx) {
        cleanJson = cleanJson.substring(startIdx, endIdx).trim();
      }
    }

    if (cleanJson) {
      try {
        JSON.parse(cleanJson);
      } catch (err) {
        alert("Warning: Structured Data JSON is invalid. Please check the format before saving.");
        return;
      }
    }

    startTransition(async () => {
      try {
        const res = await adminUpdateSeoAction(selectedSeoPageKey, {
          title: seoTitle,
          description: seoDescription,
          keywords: seoKeywords,
          canonicalUrl: seoCanonicalUrl,
          structuredData: cleanJson
        });
        if (res.success) {
          alert("SEO configurations updated successfully!");
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to update SEO settings.");
      }
    });
  };

  // Partners search/expand states
  const [partnerSearch, setPartnerSearch] = useState("");
  const [expandedPartnerId, setExpandedPartnerId] = useState<string | null>(null);

  // Partner creation states
  const [isCreatePartnerOpen, setIsCreatePartnerOpen] = useState(false);
  const [partnerOrgName, setPartnerOrgName] = useState("");
  const [partnerEmail, setPartnerEmail] = useState("");
  const [partnerMobile, setPartnerMobile] = useState("");
  const [partnerType, setPartnerType] = useState("institute");
  const [partnerState, setPartnerState] = useState("Delhi");
  const [partnerReferralCode, setPartnerReferralCode] = useState("");

  // Partner Inquiries states
  const [inquirySearch, setInquirySearch] = useState("");
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<"ALL" | "PENDING" | "APPROVED">("ALL");
  const [selectedInquiryForApproval, setSelectedInquiryForApproval] = useState<any | null>(null);
  const [customApprovalCode, setCustomApprovalCode] = useState("");
  const [isProcessingInquiry, setIsProcessingInquiry] = useState(false);

  const handleApproveInquiry = async () => {
    if (!selectedInquiryForApproval) return;
    setIsProcessingInquiry(true);
    try {
      const res = await adminApprovePartnerInquiryAction(selectedInquiryForApproval.id, customApprovalCode.trim() || undefined);
      if (res.success) {
        alert(`Partner inquiry approved! Referral Code: ${res.partnerCode}. Confirmation email sent with login credentials.`);
        setSelectedInquiryForApproval(null);
        setCustomApprovalCode("");
        router.refresh();
      }
    } catch (err: any) {
      alert(err.message || "Failed to approve inquiry.");
    } finally {
      setIsProcessingInquiry(false);
    }
  };

  const handleDeleteInquiry = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete inquiry for "${name}"?`)) return;
    try {
      await adminDeletePartnerInquiryAction(id);
      alert("Partner inquiry deleted successfully.");
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to delete inquiry.");
    }
  };

  // Course Prices + List state
  const staticCourses = getAllUniqueCourses();
  const savedCourseListSetting = settings.find(s => s.key === "course_list");
  const parsedCourseList: CourseEntry[] = savedCourseListSetting
    ? (() => { try { return JSON.parse(savedCourseListSetting.value); } catch { return staticCourses; } })()
    : staticCourses;

  const [dynamicCourses, setDynamicCourses] = useState<CourseEntry[]>(parsedCourseList);

  function defaultPrice(code: string): number {
    const q = code.toUpperCase();
    if (q.startsWith("M") || q === "PHD") return 12500;
    if (q.startsWith("C") || q === "PTA") return 6500;
    if (q.startsWith("D")) return 8500;
    return 9750;
  }

  const savedPrices = settings.find(s => s.key === "course_prices");
  const parsedSaved: Record<string, number> = savedPrices
    ? (() => { try { return JSON.parse(savedPrices.value); } catch { return {}; } })()
    : {};

  function buildInitialPrices(courseList: CourseEntry[], saved: Record<string, number>) {
    const map: Record<string, number> = {};
    courseList.forEach(c => {
      map[c.code] = saved[c.code] !== undefined ? Number(saved[c.code]) : defaultPrice(c.code);
    });
    return map;
  }

  const [coursePrices, setCoursePrices] = useState<Record<string, number>>(
    () => buildInitialPrices(parsedCourseList, parsedSaved)
  );
  const [pricesSaved, setPricesSaved] = useState(false);

  // Add course modal state
  const CATEGORIES_LIST = ["Physiotherapy & Rehabilitation", "Wellness & Complementary Therapies", "Allied Health Professionals"];
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newSpec, setNewSpec] = useState("");
  const [newCategory, setNewCategory] = useState(CATEGORIES_LIST[0]);
  const [newPrice, setNewPrice] = useState(9750);

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim() || !newSpec.trim()) {
      alert("Please fill in all fields.");
      return;
    }
    const entry: CourseEntry = {
      code: newCode.trim().toUpperCase(),
      name: newName.trim(),
      specialization: newSpec.trim(),
      category: newCategory
    };
    setDynamicCourses(prev => [...prev, entry]);
    setCoursePrices(prev => ({ ...prev, [entry.code]: newPrice }));
    setNewCode(""); setNewName(""); setNewSpec(""); setNewPrice(9750);
    setIsAddCourseOpen(false);
  };

  const handleDeleteCourse = (code: string, specialization: string) => {
    if (!confirm(`Remove course "${code} — ${specialization}" from the list?`)) return;
    setDynamicCourses(prev => prev.filter(c => !(c.code === code && c.specialization === specialization)));
  };

  const handleSaveCoursePrices = () => {
    startTransition(async () => {
      try {
        await adminUpdateSettingsAction({ course_prices: JSON.stringify(coursePrices) });
        await adminSaveCoursesAction(dynamicCourses);
        setPricesSaved(true);
        setTimeout(() => setPricesSaved(false), 3000);
        router.refresh();
      } catch (err: any) {
        alert(err.message || "Failed to save.");
      }
    });
  };

  const handleResetCoursePrices = () => {
    const fresh = getAllUniqueCourses();
    setDynamicCourses(fresh);
    setCoursePrices(buildInitialPrices(fresh, {}));
  };

  const handleCreatePartnerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerOrgName || !partnerEmail || !partnerMobile || !partnerType || !partnerState || !partnerReferralCode) {
      alert("Please fill in all fields.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await adminCreatePartnerAction({
          organizationName: partnerOrgName,
          email: partnerEmail,
          mobile: partnerMobile,
          type: partnerType,
          state: partnerState,
          referralCode: partnerReferralCode
        });
        if (res.success) {
          alert("New partner created successfully!");
          setPartnerOrgName("");
          setPartnerEmail("");
          setPartnerMobile("");
          setPartnerType("institute");
          setPartnerState("Delhi");
          setPartnerReferralCode("");
          setIsCreatePartnerOpen(false);
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to create partner.");
      }
    });
  };

  const handleSendCustomEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailSubject.trim()) {
      alert("Subject is required.");
      return;
    }
    if (!emailBodyContent.trim()) {
      alert("Message content is required.");
      return;
    }

    // Determine target emails
    let targetEmails: string[] = [];
    if (emailRecipientGroup === "partners") {
      targetEmails = partners
        .map((p: any) => p.user?.email || p.email)
        .filter((email): email is string => !!email && email !== "—");
    } else if (emailRecipientGroup === "members") {
      targetEmails = users
        .filter((u: any) => u.role !== "admin")
        .map((u: any) => u.email)
        .filter((email): email is string => !!email);
    } else if (emailRecipientGroup === "all") {
      const partnerEmails = partners
        .map((p: any) => p.user?.email || p.email)
        .filter((email): email is string => !!email && email !== "—");
      const memberEmails = users
        .filter((u: any) => u.role !== "admin")
        .map((u: any) => u.email)
        .filter((email): email is string => !!email);
      targetEmails = Array.from(new Set([...partnerEmails, ...memberEmails]));
    } else if (emailRecipientGroup === "individual") {
      targetEmails = selectedIndividualEmails;
    }

    if (targetEmails.length === 0) {
      alert("No valid recipient emails selected.");
      return;
    }

    if (!confirm(`Are you sure you want to send this email to ${targetEmails.length} recipient(s)?`)) {
      return;
    }

    setIsSendingEmail(true);
    setEmailResult(null);

    try {
      const res = await adminSendCustomEmailAction({
        recipients: targetEmails,
        subject: emailSubject.trim(),
        bodyContent: emailBodyContent.trim(),
        hindiFooter: emailHindiFooter.trim() || undefined
      });

      if (res.success) {
        setEmailResult({
          success: true,
          successCount: res.successCount || 0,
          failCount: res.failCount || 0
        });
        // Reset form inputs
        setEmailSubject("");
        setEmailBodyContent("");
        setEmailHindiFooter("");
        setSelectedIndividualEmails([]);
      } else {
        setEmailResult({
          success: false,
          successCount: 0,
          failCount: 0,
          error: res.error || "Failed to dispatch email broadcast"
        });
      }
    } catch (err: any) {
      setEmailResult({
        success: false,
        successCount: 0,
        failCount: 0,
        error: err.message || "An unexpected error occurred"
      });
    } finally {
      setIsSendingEmail(false);
    }
  };


  const handleUpdateExamSettings = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        await adminUpdateSettingsAction({
          quiz_total_questions: quizQuestionsCount,
          quiz_passing_percentage: quizPassingPct,
          quiz_time_limit: quizTimeLimit
        });
        alert("Exam structure configurations updated successfully!");
        router.refresh();
      } catch (err: any) {
        alert(err.message || "Failed to update exam configurations.");
      }
    });
  };

  const handleSaveQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;

    startTransition(async () => {
      try {
        const res = await adminSaveQuestionAction(
          editingQuestion.id || null,
          {
            question: editingQuestion.question,
            optionA: editingQuestion.optionA,
            optionB: editingQuestion.optionB,
            optionC: editingQuestion.optionC,
            optionD: editingQuestion.optionD,
            correctAnswer: editingQuestion.correctAnswer,
            category: editingQuestion.category,
            difficulty: editingQuestion.difficulty,
            isActive: editingQuestion.isActive === true || String(editingQuestion.isActive) === "true",
            courseCode: editingQuestion.courseCode || "Physiotherapist"
          }
        );
        if (res.success) {
          alert(editingQuestion.id ? "Question updated successfully!" : "Question added successfully!");
          setIsQuestionModalOpen(false);
          setEditingQuestion(null);
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to save question.");
      }
    });
  };

  const handleDeleteQuestion = (questionId: string) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this question?");
    if (!confirmDelete) return;

    startTransition(async () => {
      try {
        const res = await adminDeleteQuestionAction(questionId);
        if (res.success) {
          alert("Question deleted successfully!");
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to delete question.");
      }
    });
  };

  const startAddQuestion = () => {
    setEditingQuestion({
      id: "",
      question: "",
      optionA: "",
      optionB: "",
      optionC: "",
      optionD: "",
      correctAnswer: "A",
      category: "anatomy",
      difficulty: "easy",
      isActive: true,
      courseCode: questionCourseFilter !== "all" ? questionCourseFilter : "Physiotherapist"
    });
    setIsQuestionModalOpen(true);
  };

  const startEditQuestion = (q: ExamQuestion) => {
    setEditingQuestion({ ...q });
    setIsQuestionModalOpen(true);
  };

  // Review handlers
  const handleApprove = (appId: string, fullName: string, qualification?: string | null) => {
    const formattedName = formatNameWithDegreeRules(fullName, qualification || "");
    const confirmApprove = window.confirm(`Are you sure you want to APPROVE the application of ${formattedName}?`);
    if (!confirmApprove) return;

    startTransition(async () => {
      try {
        const res = await adminApproveApplicationAction(appId);
        if (res.success) {
          alert("Application approved, credentials generated, and notification email dispatched!");
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Approval failed.");
      }
    });
  };

  const handleRejectClick = (appId: string) => {
    setSelectedAppId(appId);
  };

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionNote) return;

    startTransition(async () => {
      try {
        const res = await adminRejectApplicationAction(selectedAppId!, rejectionNote);
        if (res.success) {
          alert("Application rejected and note dispatched to applicant.");
          setSelectedAppId(null);
          setRejectionNote("");
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Rejection failed.");
      }
    });
  };

  // Notice creation
  const handleCreateNotice = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        const res = await adminSaveNoticeAction(null, {
          title: noticeTitle,
          titleHindi: noticeTitleHindi || null,
          content: noticeContent,
          contentHindi: noticeContentHindi || null,
          type: noticeType,
          isPopup: noticeType === "urgent",
          isActive: true
        });
        if (res.success) {
          alert("Circular published successfully!");
          setNoticeTitle("");
          setNoticeTitleHindi("");
          setNoticeContent("");
          setNoticeContentHindi("");
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to publish notice.");
      }
    });
  };

  const handleToggleNotice = (notice: Notice, active: boolean) => {
    startTransition(async () => {
      try {
        const res = await adminSaveNoticeAction(notice.id, {
          title: notice.title,
          titleHindi: notice.titleHindi,
          content: notice.content,
          contentHindi: notice.contentHindi,
          type: notice.type,
          isPopup: notice.type === "urgent",
          isActive: active
        });
        if (res.success) {
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to update notice status.");
      }
    });
  };

  // Settings update
  const handleUpdateSettings = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        await adminUpdateSettingsAction({
          helpline_phone: helpline,
          support_email: email
        });
        alert("System configurations updated successfully!");
        router.refresh();
      } catch (err: any) {
        alert(err.message || "Failed to update settings.");
      }
    });
  };

  const handleAdminPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminNewPassword !== adminConfirmPassword) {
      alert("New password and confirm password do not match.");
      return;
    }
    if (adminNewPassword.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }
    startTransition(async () => {
      try {
        await setUserPasswordAction(adminNewPassword);
        alert("Your password has been successfully updated!");
        setAdminNewPassword("");
        setAdminConfirmPassword("");
        router.refresh();
      } catch (err: any) {
        alert(err.message || "Failed to update password.");
      }
    });
  };

  const handleUserPasswordResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordChangeUser) return;
    if (newPasswordForUser.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }
    startTransition(async () => {
      try {
        const res = await adminUpdateUserPasswordAction(passwordChangeUser.id, newPasswordForUser);
        if (res.success) {
          alert(`Password for ${passwordChangeUser.name} updated successfully!`);
          setPasswordChangeUser(null);
          setNewPasswordForUser("");
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to update password.");
      }
    });
  };
  // Document CMS action handlers
  const handleDocFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds the 5MB limit. Please upload a smaller file.");
      e.target.value = "";
      return;
    }

    const sizeInKb = file.size / 1024;
    let formattedSize = "";
    if (sizeInKb > 1024) {
      formattedSize = `${(sizeInKb / 1024).toFixed(1)} MB`;
    } else {
      formattedSize = `${Math.round(sizeInKb)} KB`;
    }
    setDocSize(formattedSize);

    const reader = new FileReader();
    reader.onload = () => {
      setDocFileBase64(reader.result as string);
    };
    reader.onerror = () => {
      alert("Failed to read file.");
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle || !docCode || !docDesc) {
      alert("Please fill in all required fields.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await adminSaveOfficialDocumentAction(editingDocId, {
          title: docTitle,
          code: docCode,
          desc: docDesc,
          size: docSize || "Unknown size",
          type: docType,
          fileUrl: docFileUrl || "#",
          fileBase64: docFileBase64
        });
        if (res.success) {
          alert(editingDocId ? "Document updated successfully!" : "Document added successfully!");
          resetDocForm();
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to save document.");
      }
    });
  };

  const handleEditDoc = (doc: any) => {
    setEditingDocId(doc.id);
    setDocTitle(doc.title);
    setDocCode(doc.code);
    setDocDesc(doc.desc);
    setDocSize(doc.size);
    setDocType(doc.type);
    setDocFileUrl(doc.fileUrl || "");
    setDocFileBase64(null);
  };

  const handleDeleteDoc = (id: string) => {
    if (!confirm("Are you sure you want to delete this document from the library?")) return;
    startTransition(async () => {
      try {
        const res = await adminDeleteOfficialDocumentAction(id);
        if (res.success) {
          alert("Document deleted successfully!");
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to delete document.");
      }
    });
  };

  const resetDocForm = () => {
    setEditingDocId(null);
    setDocTitle("");
    setDocCode("");
    setDocDesc("");
    setDocSize("");
    setDocType("PDF Legislation");
    setDocFileUrl("");
    setDocFileBase64(null);
  };

  const handleDirectRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDirectError("");
    setDirectSuccess("");

    // Validate 6 compulsory documents
    if (!directPhoto || !directDegree || !directMarksheet || !directMarksheet10 || !directMarksheet12 || !directIdProof) {
      setDirectError("Please upload all 6 required documents (Student Photo, Degree/Provisional Cert, Final Year Marksheet, 10th Marksheet, 12th Marksheet, Aadhaar Card Front).");
      return;
    }

    setDirectIsSubmitting(true);

    try {
      const res = await adminDirectRegisterMemberAction({
        fullName: directFullName,
        fatherName: directFatherName,
        dateOfBirth: directDob,
        gender: directGender,
        email: directEmail,
        mobile: directMobile,
        address: directAddress,
        city: directCity,
        state: directState,
        pincode: directPincode,
        qualification: directQualification,
        university: directUniversity,
        yearOfPassing: Number(directYearOfPassing),
        rollNumber: directRollNumber || undefined,
        customRegistrationNumber: directCustomMembershipNo || undefined,
        paymentMethod: directPaymentMethod,
        paymentDetails: directPaymentDetails || undefined,
        photoUrl: directPhoto || undefined,
        degreeUrl: directDegree || undefined,
        marksheetUrl: directMarksheet || undefined,
        marksheet10Url: directMarksheet10 || undefined,
        marksheet12Url: directMarksheet12 || undefined,
        idProofUrl: directIdProof || undefined,
        aadhaarBackUrl: directAadhaarBack || undefined,
        otherDoc1Url: directOtherDoc1 || undefined
      });

      if (res.success) {
        setDirectSuccess(`Successfully registered member! Membership Number: ${res.membershipNumber}. Welcome email sent.`);
        // Reset form
        setDirectFullName("");
        setDirectFatherName("");
        setDirectDob("1995-01-01");
        setDirectGender("Male");
        setDirectEmail("");
        setDirectMobile("");
        setDirectAddress("");
        setDirectCity("");
        setDirectState("");
        setDirectPincode("");
        setDirectQualification("BPT");
        setDirectUniversity("");
        setDirectYearOfPassing(new Date().getFullYear());
        setDirectRollNumber("");
        setDirectCustomMembershipNo("");
        setDirectPaymentMethod("CASH");
        setDirectPaymentDetails("");
        setDirectPhoto(null); setDirectPhotoName("");
        setDirectDegree(null); setDirectDegreeName("");
        setDirectMarksheet(null); setDirectMarksheetName("");
        setDirectMarksheet10(null); setDirectMarksheet10Name("");
        setDirectMarksheet12(null); setDirectMarksheet12Name("");
        setDirectIdProof(null); setDirectIdProofName("");
        setDirectAadhaarBack(null); setDirectAadhaarBackName("");
        setDirectOtherDoc1(null); setDirectOtherDoc1Name("");
        router.refresh();
      } else {
        setDirectError(res.error || "An error occurred during registration.");
      }
    } catch (err: any) {
      setDirectError(err.message || "Failed to submit registration request.");
    } finally {
      setDirectIsSubmitting(false);
    }
  };

  return (
    <div className="w-full flex flex-col md:flex-row gap-8 text-left font-dm-sans items-start">
      
      {/* Sidebar Navigation */}
      <div className="w-full md:w-64 flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-x-visible border-b md:border-b-0 md:border-r border-grey-200 pb-4 md:pb-0 pr-0 md:pr-4 md:sticky md:top-24 h-fit scrollbar-none shrink-0">
        <div className="mb-4 hidden md:block">
          <span className="text-[10px] bg-navy/10 text-navy font-bold px-2 py-0.5 rounded uppercase tracking-wider font-sora">
            Navigation Menu
          </span>
        </div>
        
        <button 
          onClick={() => setActiveTab("applications")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "applications" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>📋</span>
          <span className="truncate">Verification Queue</span>
        </button>

        <button 
          onClick={() => setActiveTab("members")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "members" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>👥</span>
          <span className="truncate">Members List</span>
        </button>

        <button 
          onClick={() => setActiveTab("direct-membership")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "direct-membership" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>➕</span>
          <span className="truncate">Direct Registration</span>
        </button>

        <button 
          onClick={() => setActiveTab("notices")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "notices" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>📢</span>
          <span className="truncate">Circulars & Notices</span>
        </button>

        <button 
          onClick={() => setActiveTab("settings")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "settings" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>⚙️</span>
          <span className="truncate">System Config</span>
        </button>

        <button 
          onClick={() => setActiveTab("exam")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "exam" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>📝</span>
          <span className="truncate">Manage Exam</span>
        </button>

        <button 
          onClick={() => setActiveTab("documents")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "documents" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>📁</span>
          <span className="truncate">Manage Documents</span>
        </button>

        <button 
          onClick={() => setActiveTab("partners")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "partners" 
              ? "bg-teal text-white shadow-md shadow-teal/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-teal"
          }`}
        >
          <span>🤝</span>
          <span className="truncate">Affiliate Partners</span>
        </button>

        <button 
          onClick={() => setActiveTab("partner-inquiries")}
          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "partner-inquiries" 
              ? "bg-[#0F2B5C] text-[#D4AF37] shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <div className="flex items-center gap-3 truncate">
            <span>🏛️</span>
            <span className="truncate">Partner Inquiries</span>
          </div>
          {partnerInquiries.filter(i => i.status === "PENDING").length > 0 && (
            <span className="bg-[#D4AF37] text-black text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm">
              {partnerInquiries.filter(i => i.status === "PENDING").length}
            </span>
          )}
        </button>

        <button 
          onClick={() => setActiveTab("courseprices")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "courseprices" 
              ? "bg-gold text-navy shadow-md shadow-gold/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-gold"
          }`}
        >
          <span>💰</span>
          <span className="truncate">Course Prices</span>
        </button>

        <button 
          onClick={() => setActiveTab("seo")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "seo" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>🔍</span>
          <span className="truncate">SEO & Meta</span>
        </button>

        <button 
          onClick={() => setActiveTab("blogs")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "blogs" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>📰</span>
          <span className="truncate">Manage Blogs</span>
        </button>

        <button 
          onClick={() => setActiveTab("pages")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "pages" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>📄</span>
          <span className="truncate">Manage Pages</span>
        </button>

        <button 
          onClick={() => setActiveTab("send-email")}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-left text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === "send-email" 
              ? "bg-navy text-white shadow-md shadow-navy/20 scale-[1.02]" 
              : "text-grey-600 hover:bg-grey-100 hover:text-navy"
          }`}
        >
          <span>✉️</span>
          <span className="truncate">Send Emails</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col gap-8 w-full">
        
        {/* Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <button 
            onClick={() => {
              setActiveTab("members");
              setMemberRoleFilter("practitioner");
            }}
            className="card-premium p-6 bg-white flex flex-col gap-1 text-left cursor-pointer hover:border-navy hover:shadow-md transition-all active:scale-[0.98] outline-none group"
          >
            <span className="text-[10px] text-grey-400 font-bold uppercase font-sora group-hover:text-navy transition-colors">Verified Members</span>
            <span className="text-2xl font-black font-sora text-navy">{metrics.totalPractitioners}</span>
          </button>
          <button 
            onClick={() => {
              setActiveTab("applications");
            }}
            className="card-premium p-6 bg-white flex flex-col gap-1 text-left cursor-pointer hover:border-gold hover:shadow-md transition-all active:scale-[0.98] outline-none group"
          >
            <span className="text-[10px] text-grey-400 font-bold uppercase font-sora group-hover:text-gold transition-colors">Pending Approvals</span>
            <span className="text-2xl font-black font-sora text-gold">{metrics.pendingReview}</span>
          </button>
          <button 
            onClick={() => {
              setActiveTab("members");
              setMemberRoleFilter("partner");
            }}
            className="card-premium p-6 bg-white flex flex-col gap-1 text-left cursor-pointer hover:border-teal hover:shadow-md transition-all active:scale-[0.98] outline-none group"
          >
            <span className="text-[10px] text-grey-400 font-bold uppercase font-sora group-hover:text-teal transition-colors">Affiliated Institutes</span>
            <span className="text-2xl font-black font-sora text-teal">{metrics.totalPartners}</span>
          </button>
        </div>

      {/* Rejection Modal overlay */}
      {selectedAppId && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 border border-grey-200 shadow-2xl flex flex-col gap-4">
            <h3 className="text-base font-black font-sora text-navy uppercase tracking-tight">Decline Application</h3>
            <form onSubmit={handleRejectSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase">Provide Reason / Corrective Steps</label>
                <textarea
                  value={rejectionNote}
                  onChange={(e) => setRejectionNote(e.target.value)}
                  rows={3}
                  placeholder="e.g. Please re-upload degree certificate. Current scan is blurry."
                  className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  required
                ></textarea>
              </div>
              <div className="flex justify-end gap-2.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => { setSelectedAppId(null); setRejectionNote(""); }}
                  className="px-4 py-2 border border-grey-300 text-grey-600 rounded-lg hover:bg-grey-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 bg-red text-white rounded-lg hover:bg-red/90 cursor-pointer disabled:opacity-50"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit/Add Question Modal Overlay */}
      {isQuestionModalOpen && editingQuestion && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 border border-grey-200 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto my-8">
            <h3 className="text-base font-black font-sora text-navy uppercase tracking-tight">
              {editingQuestion.id ? "Edit Quiz Question" : "Add Quiz Question"}
            </h3>
            <form onSubmit={handleSaveQuestionSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase">Question text</label>
                <textarea
                  value={editingQuestion.question}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, question: e.target.value })}
                  rows={3}
                  placeholder="Enter the question text here..."
                  className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  required
                ></textarea>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase">Course / Specialization</label>
                <select
                  value={editingQuestion.courseCode || "Physiotherapist"}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, courseCode: e.target.value })}
                  className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                >
                  {Array.from(new Set(dynamicCourses.map(c => c.specialization))).map(spec => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Option A</label>
                  <input
                    type="text"
                    value={editingQuestion.optionA}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, optionA: e.target.value })}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Option B</label>
                  <input
                    type="text"
                    value={editingQuestion.optionB}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, optionB: e.target.value })}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Option C</label>
                  <input
                    type="text"
                    value={editingQuestion.optionC}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, optionC: e.target.value })}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Option D</label>
                  <input
                    type="text"
                    value={editingQuestion.optionD}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, optionD: e.target.value })}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Correct Answer</label>
                  <select
                    value={editingQuestion.correctAnswer}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value })}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Category</label>
                  <select
                    value={editingQuestion.category}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, category: e.target.value })}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  >
                    <option value="anatomy">Anatomy</option>
                    <option value="physiology">Physiology</option>
                    <option value="clinical">Clinical</option>
                    <option value="general">General</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Difficulty</label>
                  <select
                    value={editingQuestion.difficulty}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, difficulty: e.target.value })}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-1">
                <input
                  type="checkbox"
                  id="isActiveQ"
                  checked={editingQuestion.isActive}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, isActive: e.target.checked })}
                  className="rounded border-grey-300 text-navy focus:ring-navy cursor-pointer"
                />
                <label htmlFor="isActiveQ" className="text-xs text-grey-700 font-bold uppercase cursor-pointer select-none">
                  Active (Included in question pool)
                </label>
              </div>

              <div className="flex justify-end gap-2.5 text-xs font-bold mt-2">
                <button
                  type="button"
                  onClick={() => { setIsQuestionModalOpen(false); setEditingQuestion(null); }}
                  className="px-4 py-2 border border-grey-300 text-grey-600 rounded-lg hover:bg-grey-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 bg-navy text-white rounded-lg hover:bg-navy/90 cursor-pointer disabled:opacity-50"
                >
                  {editingQuestion.id ? "Update Question" : "Add Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab Panels */}
      <div>
        
        {/* Registered Members tab */}
        {activeTab === "members" && (
          <div className="flex flex-col gap-6 text-left">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Platform Members & Users</h2>
                <p className="text-[10px] text-grey-600 font-medium">
                  View all enrolled platform members and users, including practitioners, administrators, and affiliated institutes.
                </p>
              </div>
            </div>

            {/* Filter controls */}
            <div className="flex gap-4 items-center bg-white p-4 rounded-xl border border-grey-200 shadow-xs flex-wrap">
              <div className="flex-grow flex flex-col gap-1 min-w-[200px]">
                <label className="text-[9px] text-grey-600 font-bold uppercase">Search Members</label>
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search by name, email, mobile number/password, or membership no..."
                  className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-medium"
                />
              </div>
              <div className="w-48 flex flex-col gap-1 min-w-[150px]">
                <label className="text-[9px] text-grey-600 font-bold uppercase">Role Filter</label>
                <select
                  value={memberRoleFilter}
                  onChange={(e) => setMemberRoleFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-semibold"
                >
                  <option value="all">All Roles</option>
                  <option value="practitioner">Practitioners</option>
                  <option value="partner">Partners / Institutes</option>
                  <option value="admin">Administrators</option>
                </select>
              </div>
              <div className="w-48 flex flex-col gap-1 min-w-[150px]">
                <label className="text-[9px] text-grey-600 font-bold uppercase">Password Status</label>
                <select
                  value={memberPasswordFilter}
                  onChange={(e) => setMemberPasswordFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-semibold"
                >
                  <option value="all">All Statuses</option>
                  <option value="set">Password Set</option>
                  <option value="pending">Password Pending</option>
                </select>
              </div>
            </div>

            {/* Members table */}
            <div className="bg-white rounded-xl border border-grey-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-grey-50 text-grey-600 font-bold border-b border-grey-200 uppercase text-[9px] tracking-wider">
                      <th className="p-4">Name</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Reg. No</th>
                      <th className="p-4">Email (Username)</th>
                      <th className="p-4">Password Status</th>
                      <th className="p-4">Password / Mobile</th>
                      <th className="p-4">Date Joined</th>
                      <th className="p-4 text-center">Actions & Credentials</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-grey-150">
                    {(() => {
                      const filtered = users.filter((u) => {
                        const app = allApplications.find((a) => a.userId === u.id);
                        const regNo = app?.membershipNumber || app?.refId || u.refId || "N/A";
                        
                        const matchesSearch = 
                          u.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
                          u.email.toLowerCase().includes(memberSearch.toLowerCase()) ||
                          u.mobile.includes(memberSearch) ||
                          (u.password && u.password.toLowerCase().includes(memberSearch.toLowerCase())) ||
                          regNo.toLowerCase().includes(memberSearch.toLowerCase());
                          
                        const matchesRole = 
                          memberRoleFilter === "all" || 
                          u.role.toLowerCase() === memberRoleFilter.toLowerCase();

                        const matchesPasswordStatus = 
                          memberPasswordFilter === "all" ||
                          (memberPasswordFilter === "set" && !!u.password) ||
                          (memberPasswordFilter === "pending" && !u.password);
                          
                        return matchesSearch && matchesRole && matchesPasswordStatus;
                      });

                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan={8} className="p-8 text-center text-grey-500 font-medium">
                              No members found matching the search criteria.
                            </td>
                          </tr>
                        );
                      }

                      return filtered.map((u) => {
                        const app = allApplications.find((a) => a.userId === u.id);
                        const regNo = app?.membershipNumber || app?.refId || u.refId || "N/A";
                        
                        return (
                          <tr key={u.id} className="hover:bg-grey-50/50">
                            <td className="p-4">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                  u.role === "admin" 
                                    ? "bg-red/10 text-red" 
                                    : u.role === "partner" 
                                    ? "bg-teal/10 text-teal" 
                                    : "bg-navy/10 text-navy"
                                }`}>
                                  {u.name.substring(0, 2).toUpperCase()}
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-semibold text-grey-800 leading-snug">{u.name}</span>
                                  {app?.status && (
                                    <span className="text-[9px] text-grey-400 font-bold uppercase">
                                      Status: {app.status}
                                    </span>
                                  )}
                                  {app?.uploadedNotaryUrl && (
                                    <a href={app.uploadedNotaryUrl} target="_blank" rel="noopener noreferrer" className="text-[9px] text-teal font-extrabold hover:underline mt-0.5 w-fit">
                                      ⚖️ View Signed Notary
                                    </a>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                u.role === "admin" 
                                  ? "bg-red/10 text-red" 
                                  : u.role === "partner" 
                                  ? "bg-teal/10 text-teal" 
                                  : "bg-green/10 text-green"
                              }`}>
                                {u.role}
                              </span>
                            </td>
                            <td className="p-4">
                              <span className="font-mono text-grey-700 font-semibold">{regNo}</span>
                            </td>
                            <td className="p-4 text-grey-600 font-medium">{u.email}</td>
                            <td className="p-4">
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                u.password 
                                  ? "bg-green/10 text-green" 
                                  : "bg-gold/15 text-gold-800"
                              }`}>
                                {u.password ? "Password Set" : "Password Pending"}
                              </span>
                            </td>
                            <td className="p-4">
                              {u.password ? (
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-mono text-grey-700 font-semibold bg-green/5 border border-green/20 px-2 py-0.5 rounded select-all w-fit">
                                    {u.password}
                                  </span>
                                  <span className="text-[8px] text-grey-400 font-bold uppercase">Custom Password</span>
                                </div>
                              ) : (
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-mono text-grey-500 font-medium bg-grey-100 px-2 py-0.5 rounded select-all w-fit">
                                    {u.mobile}
                                  </span>
                                  <span className="text-[8px] text-grey-400 font-bold uppercase">Mobile Fallback</span>
                                </div>
                              )}
                            </td>
                            <td className="p-4 text-grey-500 font-medium text-[11px]">
                              {new Date(u.createdAt).toLocaleDateString("en-IN", {
                                year: "numeric",
                                month: "short",
                                day: "numeric"
                              })}
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                <button
                                  onClick={() => setViewingCertificatesUser(u)}
                                  className="px-2.5 py-1 bg-navy text-white hover:bg-navy/90 text-[10px] font-bold rounded transition-all cursor-pointer shrink-0 shadow-xs flex items-center gap-1"
                                  title="View member certificates & credentials"
                                >
                                  👁️ Show
                                </button>
                                <button
                                  onClick={() => openEditMemberModal(u)}
                                  className="px-2.5 py-1 bg-teal/10 text-teal hover:bg-teal/20 border border-teal/30 text-[10px] font-bold rounded transition-all cursor-pointer shrink-0 flex items-center gap-1"
                                  title="Edit member details & regenerate certificates"
                                >
                                  ✏️ Edit
                                </button>
                                <button
                                  onClick={() => setDeleteConfirmUser(u)}
                                  className="px-2.5 py-1 bg-red/10 text-red hover:bg-red/20 border border-red/30 text-[10px] font-bold rounded transition-all cursor-pointer shrink-0 flex items-center gap-1"
                                  title="Delete member account completely"
                                >
                                  🗑️ Delete
                                </button>
                                <button
                                  onClick={() => {
                                    const pwd = u.password || u.mobile;
                                    navigator.clipboard.writeText(`Email: ${u.email}\nPassword: ${pwd}`);
                                    alert(`Credentials for ${u.name} copied to clipboard!`);
                                  }}
                                  className="px-2 py-1 bg-grey-100 text-grey-700 hover:bg-grey-200 text-[10px] font-bold rounded transition-all cursor-pointer shrink-0"
                                  title="Copy email & password"
                                >
                                  📋 Copy
                                </button>
                                <button
                                  onClick={() => {
                                    setPasswordChangeUser(u);
                                    setNewPasswordForUser(u.password || "");
                                  }}
                                  className="px-2 py-1 bg-grey-100 text-grey-700 hover:bg-grey-200 text-[10px] font-bold rounded transition-all cursor-pointer shrink-0"
                                  title="Change password for this user"
                                >
                                  🔑 Reset
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Verification Queue tab */}
        {activeTab === "applications" && (
          <div className="flex flex-col gap-6">
            <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Applications Under Review</h2>

            {applications.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-grey-200 rounded-xl">
                <span className="text-2xl">📋</span>
                <p className="text-xs text-grey-600 font-bold mt-2">Verification Queue is Empty</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {applications.map((app) => (
                  <div key={app.id} className="card-premium p-6 bg-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    
                    <div className="flex-grow flex flex-col gap-1 text-left">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black font-sora text-grey-800 uppercase">
                          {app.fullName}
                        </span>
                        <span className="text-[10px] text-teal font-bold bg-teal/10 px-2 py-0.5 rounded">
                          Score: {app.examScore !== null ? `${(app.examScore / 30 * 100).toFixed(0)}%` : "N/A"}
                        </span>
                      </div>
                      <p className="text-xs text-grey-600 font-medium">
                        Father: {app.fatherName} | State: {app.state} | {app.qualification} ({app.yearOfPassing})
                      </p>
                      
                      {/* Document Download links for review */}
                      <div className="flex flex-wrap gap-2.5 mt-3">
                        {app.degreeUrl && (
                          <a href={app.degreeUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-navy font-bold hover:underline bg-navy/5 px-2.5 py-1 rounded">
                            🎓 View Degree
                          </a>
                        )}
                        {app.marksheetUrl && (
                          <a href={app.marksheetUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-navy font-bold hover:underline bg-navy/5 px-2.5 py-1 rounded">
                            📊 View Marksheet
                          </a>
                        )}
                        {app.idProofUrl && (
                          <a href={app.idProofUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-navy font-bold hover:underline bg-navy/5 px-2.5 py-1 rounded">
                            🪪 View ID Proof
                          </a>
                        )}
                        {app.uploadedNotaryUrl && (
                          <a href={app.uploadedNotaryUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-teal font-bold hover:underline bg-teal/5 px-2.5 py-1 rounded border border-teal/10">
                            ⚖️ View Uploaded Notary
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex gap-2.5">
                      <button
                        onClick={() => handleRejectClick(app.id)}
                        disabled={isPending}
                        className="px-4 py-2 border border-red text-red text-xs font-bold rounded-lg hover:bg-red/5 cursor-pointer disabled:opacity-50"
                      >
                        Decline
                      </button>
                      <button
                        onClick={() => handleApprove(app.id, app.fullName, app.qualification)}
                        disabled={isPending}
                        className="px-4 py-2 bg-green text-white text-xs font-bold rounded-lg hover:bg-green/95 shadow-sm cursor-pointer disabled:opacity-50"
                      >
                        Approve & Issue
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Notices Board tab */}
        {activeTab === "notices" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Create form */}
            <div className="lg:col-span-5 card-premium p-6 bg-white flex flex-col gap-4 h-fit">
              <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Publish Circular notice</h3>
              
              <form onSubmit={handleCreateNotice} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Notice Title (English)</label>
                  <input
                    type="text"
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Notice Title (Hindi - Optional)</label>
                  <input
                    type="text"
                    value={noticeTitleHindi}
                    onChange={(e) => setNoticeTitleHindi(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Notice Category</label>
                  <select
                    value={noticeType}
                    onChange={(e) => setNoticeType(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none"
                  >
                    <option value="general">📢 General Circular</option>
                    <option value="urgent">⚠️ Urgent Warning Alert</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Notice Content (English)</label>
                  <textarea
                    value={noticeContent}
                    onChange={(e) => setNoticeContent(e.target.value)}
                    rows={3}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none"
                    required
                  ></textarea>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Notice Content (Hindi - Optional)</label>
                  <textarea
                    value={noticeContentHindi}
                    onChange={(e) => setNoticeContentHindi(e.target.value)}
                    rows={3}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none"
                  ></textarea>
                </div>
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full py-2.5 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isPending ? "Publishing..." : "Publish Announcement"}
                </button>
              </form>
            </div>

            {/* List and deactivator */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Active Announcements</h3>
              
              <div className="flex flex-col gap-4">
                {notices.map((n) => (
                  <div key={n.id} className="card-premium p-5 bg-white flex justify-between items-start">
                    <div className="text-left">
                      <span className={`text-[9px] font-black uppercase ${n.type === "urgent" ? "text-red" : "text-navy"}`}>
                        {n.type === "urgent" ? "⚠️ URGENT" : "📢 GENERAL"}
                      </span>
                      <h4 className="text-xs font-extrabold text-grey-800 leading-tight mt-1">{n.title}</h4>
                      <p className="text-[10px] text-grey-600 leading-relaxed mt-2 line-clamp-2">{n.content}</p>
                    </div>
                    <button
                      onClick={() => handleToggleNotice(n, !n.isActive)}
                      className={`text-[9px] font-black px-2 py-1 rounded border uppercase ml-4 cursor-pointer transition-colors ${
                        n.isActive 
                          ? "bg-green/10 text-green border-green/20 hover:bg-red/10 hover:text-red hover:border-red/20" 
                          : "bg-grey-100 text-grey-400 border-grey-200 hover:bg-green/10 hover:text-green hover:border-green/20"
                      }`}
                    >
                      {n.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}
        {/* System Settings tab */}
        {activeTab === "settings" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left max-w-4xl">
            <div className="card-premium p-6 md:p-8 bg-white flex flex-col gap-4">
              <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Global System Settings</h3>
              
              <form onSubmit={handleUpdateSettings} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Official Support Telephone</label>
                  <input
                    type="text"
                    value={helpline}
                    onChange={(e) => setHelpline(e.target.value)}
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none font-medium text-grey-800"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Official Helpline Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none font-medium text-grey-800"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isPending}
                  className="py-2.5 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-sm cursor-pointer mt-2 disabled:opacity-50"
                >
                  {isPending ? "Updating Configuration..." : "Save System Config"}
                </button>
              </form>
            </div>

            <div className="card-premium p-6 md:p-8 bg-white flex flex-col gap-4">
              <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Change Your Password</h3>
              <p className="text-[10px] text-grey-500 font-semibold uppercase tracking-wider">Update your administrator login password</p>
              
              <form onSubmit={handleAdminPasswordSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase font-sora">New Password</label>
                  <input
                    type="password"
                    value={adminNewPassword}
                    onChange={(e) => setAdminNewPassword(e.target.value)}
                    placeholder="Enter new password (min. 6 chars)"
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none font-medium text-grey-800"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase font-sora">Confirm Password</label>
                  <input
                    type="password"
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none font-medium text-grey-800"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isPending}
                  className="py-2.5 bg-teal text-white text-xs font-bold font-sora rounded-lg hover:bg-teal/95 transition-all shadow-sm cursor-pointer mt-2 disabled:opacity-50"
                >
                  {isPending ? "Updating Password..." : "Update Password"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Manage Exam tab */}
        {activeTab === "exam" && (
          <div className="flex flex-col gap-8">
            
            {/* Exam structure configuration card */}
            <div className="card-premium p-6 md:p-8 bg-white max-w-xl text-left">
              <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight mb-4">
                Eligibility Exam Settings
              </h3>
              
              <form onSubmit={handleUpdateExamSettings} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Questions asked</label>
                    <input
                      type="number"
                      min="1"
                      max={examQuestions.length || 100}
                      value={quizQuestionsCount}
                      onChange={(e) => setQuizQuestionsCount(e.target.value)}
                      className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none font-medium text-grey-800"
                      required
                    />
                  </div>
                  
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Passing Score (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={quizPassingPct}
                      onChange={(e) => setQuizPassingPct(e.target.value)}
                      className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none font-medium text-grey-800"
                      required
                    />
                  </div>
                  
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Time Limit (Seconds)</label>
                    <input
                      type="number"
                      min="60"
                      value={quizTimeLimit}
                      onChange={(e) => setQuizTimeLimit(e.target.value)}
                      className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none font-medium text-grey-800"
                      required
                    />
                  </div>
                </div>
                
                <p className="text-[10px] text-grey-500 font-medium leading-relaxed">
                  * Note: The current quiz has {examQuestions.length} total questions in the question pool. A time limit of {quizTimeLimit} seconds corresponds to {Math.floor(parseInt(quizTimeLimit, 10)/60)} minutes.
                </p>
                
                <button
                  type="submit"
                  disabled={isPending}
                  className="py-2.5 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-sm cursor-pointer mt-1 max-w-xs disabled:opacity-50 text-center"
                >
                  Save Exam Configurations
                </button>
              </form>
            </div>

            {/* Exam Question Audit Section */}
            <div className="card-premium p-6 md:p-8 bg-white text-left">
              <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight mb-2">
                Exam Question Audit
              </h3>
              <p className="text-[10px] text-grey-600 font-medium mb-6">
                Monitor question coverage for each specialization. Ensure each specialization has enough questions seeded.
              </p>

              <div className="overflow-x-auto border border-grey-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-grey-50 border-b border-grey-200 text-[10px] font-bold uppercase tracking-wider text-grey-600">
                      <th className="px-4 py-3">Specialization Name</th>
                      <th className="px-4 py-3 text-center">Questions Count</th>
                      <th className="px-4 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-grey-100 text-xs font-semibold text-grey-800">
                    {Array.from(new Set(dynamicCourses.map(c => c.specialization))).map(spec => {
                      const count = examQuestions.filter(q => q.courseCode === spec).length;
                      const required = parseInt(quizQuestionsCount, 10) || 30;
                      let badge = null;
                      if (count >= required) {
                        badge = (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-green/10 text-green uppercase">
                            🟢 Fully Covered ({count})
                          </span>
                        );
                      } else if (count > 0) {
                        badge = (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 uppercase">
                            🟡 Partially Covered ({count}/{required})
                          </span>
                        );
                      } else {
                        badge = (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red/10 text-red uppercase">
                            🔴 No Questions
                          </span>
                        );
                      }
                      return (
                        <tr key={spec} className="hover:bg-grey-50/50 transition-colors">
                          <td className="px-4 py-3.5 font-bold text-navy">{spec}</td>
                          <td className="px-4 py-3.5 text-center font-bold text-grey-600">{count}</td>
                          <td className="px-4 py-3.5 text-center">{badge}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Questions Bank section */}
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Question Bank</h3>
                  <p className="text-[10px] text-grey-600 font-medium">
                    Manage the database of MCQ questions for the BPT Eligibility Exam.
                  </p>
                </div>
                <button
                  onClick={startAddQuestion}
                  className="px-4 py-2 bg-navy text-white text-xs font-bold rounded-lg hover:bg-navy/95 cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  ➕ Add New Question
                </button>
              </div>

              {/* Filter controls */}
              <div className="flex gap-4 items-center bg-white p-4 rounded-xl border border-grey-200 shadow-xs">
                <div className="flex-grow flex flex-col gap-1">
                  <label className="text-[9px] text-grey-600 font-bold uppercase">Search Questions</label>
                  <input
                    type="text"
                    value={questionSearch}
                    onChange={(e) => setQuestionSearch(e.target.value)}
                    placeholder="Search by keyword..."
                    className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-medium"
                  />
                </div>
                <div className="w-48 flex flex-col gap-1">
                  <label className="text-[9px] text-grey-600 font-bold uppercase">Category</label>
                  <select
                    value={questionCategoryFilter}
                    onChange={(e) => setQuestionCategoryFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-semibold"
                  >
                    <option value="all">All Categories</option>
                    <option value="anatomy">Anatomy</option>
                    <option value="physiology">Physiology</option>
                    <option value="clinical">Clinical</option>
                    <option value="general">General</option>
                  </select>
                </div>
                <div className="w-64 flex flex-col gap-1">
                  <label className="text-[9px] text-grey-600 font-bold uppercase">Course / Specialization</label>
                  <select
                    value={questionCourseFilter}
                    onChange={(e) => setQuestionCourseFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-semibold"
                  >
                    <option value="all">All Courses</option>
                    {Array.from(new Set(dynamicCourses.map(c => c.specialization))).map(spec => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Questions table */}
              <div className="bg-white rounded-xl border border-grey-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-grey-50 text-grey-600 font-bold border-b border-grey-200 uppercase text-[9px] tracking-wider">
                        <th className="p-4">Q. No</th>
                        <th className="p-4 w-1/3">Question</th>
                        <th className="p-4">Options</th>
                        <th className="p-4">Correct</th>
                        <th className="p-4">Category</th>
                        <th className="p-4 font-semibold text-grey-600 uppercase text-[9px]">Course</th>
                        <th className="p-4">Difficulty</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-grey-150">
                      {examQuestions
                        .filter((q) => {
                          const matchesSearch = q.question.toLowerCase().includes(questionSearch.toLowerCase()) ||
                            q.optionA.toLowerCase().includes(questionSearch.toLowerCase()) ||
                            q.optionB.toLowerCase().includes(questionSearch.toLowerCase()) ||
                            q.optionC.toLowerCase().includes(questionSearch.toLowerCase()) ||
                            q.optionD.toLowerCase().includes(questionSearch.toLowerCase());
                          const matchesCategory = questionCategoryFilter === "all" || q.category === questionCategoryFilter;
                          const matchesCourse = questionCourseFilter === "all" || q.courseCode === questionCourseFilter;
                          return matchesSearch && matchesCategory && matchesCourse;
                        })
                        .map((q, idx) => (
                          <tr key={q.id} className="hover:bg-grey-50/50">
                            <td className="p-4 font-bold text-grey-600">{idx + 1}</td>
                            <td className="p-4">
                              <p className="font-semibold text-grey-800 leading-snug">{q.question}</p>
                            </td>
                            <td className="p-4 font-medium text-grey-500 text-[10px]">
                              <div className="flex flex-col gap-0.5">
                                <span>A: {q.optionA}</span>
                                <span>B: {q.optionB}</span>
                                <span>C: {q.optionC}</span>
                                <span>D: {q.optionD}</span>
                              </div>
                            </td>
                            <td className="p-4">
                              <span className="font-bold text-navy bg-navy/10 px-2 py-0.5 rounded">
                                {q.correctAnswer}
                              </span>
                            </td>
                            <td className="p-4 font-semibold text-grey-600 uppercase text-[9px]">
                              {q.category}
                            </td>
                            <td className="p-4 font-semibold text-grey-600 uppercase text-[9px]">
                              {q.courseCode || "Physiotherapist"}
                            </td>
                            <td className="p-4 font-semibold uppercase text-[9px]">
                              <span className={`px-2 py-0.5 rounded ${
                                q.difficulty === "easy" 
                                  ? "bg-green/10 text-green" 
                                  : q.difficulty === "hard" 
                                  ? "bg-red/10 text-red" 
                                  : "bg-gold/10 text-gold"
                              }`}>
                                {q.difficulty}
                              </span>
                            </td>
                            <td className="p-4">
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                q.isActive ? "bg-green/10 text-green" : "bg-grey-100 text-grey-400"
                              }`}>
                                {q.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="flex gap-2 justify-center">
                                <button
                                  onClick={() => startEditQuestion(q)}
                                  className="p-1 text-navy hover:bg-navy/5 rounded transition-colors cursor-pointer"
                                  title="Edit Question"
                                >
                                  ✏️
                                </button>
                                <button
                                  onClick={() => handleDeleteQuestion(q.id)}
                                  className="p-1 text-red hover:bg-red/5 rounded transition-colors cursor-pointer"
                                  title="Delete Question"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Manage Documents Tab */}
        {activeTab === "documents" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
            
            {/* Form Column */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              <div className="card-premium p-6 bg-white flex flex-col gap-4 border border-grey-200 shadow-sm">
                <div>
                  <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">
                    {editingDocId ? "📝 Edit Document Info" : "➕ Upload New Document"}
                  </h3>
                  <p className="text-[10px] text-grey-500 font-medium mt-0.5">
                    {editingDocId ? "Modify details of an existing document library entry." : "Publish a new bill, guide, or syllabus document."}
                  </p>
                </div>

                <form onSubmit={handleSaveDocSubmit} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase font-sora">Document Title</label>
                    <input
                      type="text"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder="e.g. Standard Clinical Practice Guidelines"
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase font-sora">Document Code</label>
                      <input
                        type="text"
                        value={docCode}
                        onChange={(e) => setDocCode(e.target.value)}
                        placeholder="e.g. BPMA-GUIDE-V2"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                        required
                      />
                    </div>
                    
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase font-sora">Document Type</label>
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                      >
                        <option value="PDF Legislation">PDF Legislation</option>
                        <option value="PDF Code of Conduct">PDF Code of Conduct</option>
                        <option value="PDF Academic Syllabus">PDF Academic Syllabus</option>
                        <option value="PDF Exam Guide">PDF Exam Guide</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase font-sora">Description</label>
                    <textarea
                      value={docDesc}
                      onChange={(e) => setDocDesc(e.target.value)}
                      placeholder="Provide a brief summary of the contents and purpose..."
                      rows={3}
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                      required
                    ></textarea>
                  </div>

                  <div className="border-t border-grey-150 pt-4 flex flex-col gap-3">
                    <span className="text-[10px] text-grey-600 font-bold uppercase font-sora">Document Attachment</span>
                    
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] text-grey-500 font-bold uppercase">Option A: Upload PDF File (Max 5MB)</label>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={handleDocFileChange}
                        className="text-xs text-grey-600 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy/10 file:text-navy hover:file:bg-navy/20 cursor-pointer"
                      />
                    </div>

                    <div className="relative flex items-center justify-center my-1.5">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-grey-200"></div>
                      </div>
                      <span className="relative bg-white px-2 text-[9px] text-grey-400 font-bold uppercase">OR</span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] text-grey-500 font-bold uppercase font-sora">Option B: Enter External Document Link</label>
                      <input
                        type="text"
                        value={docFileUrl}
                        onChange={(e) => setDocFileUrl(e.target.value)}
                        placeholder="e.g. https://example.com/downloads/guideline.pdf"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                      />
                    </div>

                    {docSize && (
                      <div className="bg-grey-50 rounded-lg p-2 flex items-center justify-between border border-grey-200 text-[10px] font-bold text-grey-600">
                        <span>Calculated Size:</span>
                        <span className="bg-navy/5 text-navy px-2 py-0.5 rounded font-mono">{docSize}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 mt-2">
                    {editingDocId && (
                      <button
                        type="button"
                        onClick={resetDocForm}
                        className="flex-1 py-2.5 bg-grey-200 hover:bg-grey-300 text-grey-700 text-xs font-bold font-sora rounded-lg transition-all cursor-pointer text-center"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isPending}
                      className="flex-2 py-2.5 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-sm cursor-pointer disabled:opacity-50 text-center"
                    >
                      {isPending ? "Saving..." : editingDocId ? "Save Document" : "Publish Document"}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* List Column */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Official Document Library</h3>
                  <p className="text-[10px] text-grey-600 font-medium">Currently active documents available in the public library.</p>
                </div>
              </div>

              {/* Search documents */}
              <div className="bg-white p-4 rounded-xl border border-grey-200 shadow-xs flex flex-col gap-1">
                <label className="text-[9px] text-grey-600 font-bold uppercase font-sora">Search Documents</label>
                <input
                  type="text"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder="Search by title, code, description, or type..."
                  className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-medium"
                />
              </div>

              {/* Table list */}
              <div className="bg-white rounded-xl border border-grey-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-grey-50 text-grey-600 font-bold border-b border-grey-200 uppercase text-[9px] tracking-wider">
                        <th className="p-4">Type</th>
                        <th className="p-4">Code</th>
                        <th className="p-4 w-1/3">Title</th>
                        <th className="p-4 text-center">Size</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-grey-150">
                      {officialDocuments
                        .filter((doc: any) => {
                          const query = docSearch.toLowerCase();
                          return doc.title.toLowerCase().includes(query) ||
                            doc.code.toLowerCase().includes(query) ||
                            doc.desc.toLowerCase().includes(query) ||
                            doc.type.toLowerCase().includes(query);
                        })
                        .map((doc: any) => (
                          <tr key={doc.id} className="hover:bg-grey-50/50">
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase font-sora ${
                                doc.type === "PDF Legislation" 
                                  ? "bg-green/10 text-green" 
                                  : doc.type === "PDF Code of Conduct" 
                                  ? "bg-gold/10 text-gold" 
                                  : doc.type === "PDF Academic Syllabus" 
                                  ? "bg-teal/10 text-teal" 
                                  : "bg-navy/10 text-navy"
                              }`}>
                                {doc.type.replace("PDF ", "")}
                              </span>
                            </td>
                            <td className="p-4 font-mono font-bold text-grey-500 text-[10px]">
                              {doc.code}
                            </td>
                            <td className="p-4 text-left">
                              <p className="font-bold text-grey-800 leading-snug">{doc.title}</p>
                              <p className="text-[10px] text-grey-500 leading-relaxed font-medium mt-0.5 line-clamp-1">{doc.desc}</p>
                            </td>
                            <td className="p-4 font-semibold text-grey-600 text-center font-mono text-[10px]">
                              {doc.size}
                            </td>
                            <td className="p-4">
                              <div className="flex gap-2 justify-center">
                                <button
                                  onClick={() => handleEditDoc(doc)}
                                  className="p-1 text-navy hover:bg-navy/5 rounded transition-colors cursor-pointer"
                                  title="Edit Document"
                                >
                                  ✏️
                                </button>
                                <button
                                  onClick={() => handleDeleteDoc(doc.id)}
                                  className="p-1 text-red hover:bg-red/5 rounded transition-colors cursor-pointer"
                                  title="Delete Document"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      {officialDocuments.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-grey-400 font-semibold">
                            No documents in library.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ===== PARTNERS TAB ===== */}
        {activeTab === "partners" && (
          <div className="flex flex-col gap-6">

            {/* Header row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Affiliate Partners Directory</h2>
                <p className="text-[10px] text-grey-500 font-medium mt-0.5">{partners.length} affiliated institutes / partners</p>
              </div>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                <button
                  onClick={() => setIsCreatePartnerOpen(!isCreatePartnerOpen)}
                  className="px-4 py-2 bg-teal text-white text-xs font-bold font-sora rounded-lg hover:bg-teal/90 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                >
                  {isCreatePartnerOpen ? "✕ Close Form" : "➕ Enroll New Partner"}
                </button>
                <input
                  type="text"
                  placeholder="Search by name, code or state..."
                  value={partnerSearch}
                  onChange={(e) => setPartnerSearch(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-teal text-grey-800 font-semibold w-full sm:w-72"
                />
              </div>
            </div>

            {/* Create Partner Form Card */}
            {isCreatePartnerOpen && (
              <div className="card-premium p-6 bg-white border border-teal/20 shadow-md flex flex-col gap-4">
                <div className="border-b border-grey-200 pb-2">
                  <h3 className="text-xs font-black font-sora text-teal uppercase tracking-wider">Enroll New Affiliate Partner / College</h3>
                  <p className="text-[9px] text-grey-500 font-medium mt-0.5">Creates a partner login account & affiliate desk profile</p>
                </div>
                
                <form onSubmit={handleCreatePartnerSubmit} className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Org Name */}
                    <div className="flex flex-col gap-1 text-left">
                      <label className="text-[9px] text-grey-600 font-bold uppercase">Organization/College Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Apollo College of Physiotherapy"
                        value={partnerOrgName}
                        onChange={(e) => setPartnerOrgName(e.target.value)}
                        className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-teal text-grey-800 font-semibold"
                        required
                      />
                    </div>

                    {/* Email */}
                    <div className="flex flex-col gap-1 text-left">
                      <label className="text-[9px] text-grey-600 font-bold uppercase">Login Email (Username)</label>
                      <input
                        type="email"
                        placeholder="e.g. partner@college.edu"
                        value={partnerEmail}
                        onChange={(e) => setPartnerEmail(e.target.value)}
                        className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-teal text-grey-800 font-semibold"
                        required
                      />
                    </div>

                    {/* Mobile */}
                    <div className="flex flex-col gap-1 text-left">
                      <label className="text-[9px] text-grey-600 font-bold uppercase">Mobile Number (Password)</label>
                      <input
                        type="tel"
                        placeholder="e.g. 9876543210"
                        value={partnerMobile}
                        onChange={(e) => setPartnerMobile(e.target.value)}
                        className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-teal text-grey-800 font-semibold"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Partner Type */}
                    <div className="flex flex-col gap-1 text-left">
                      <label className="text-[9px] text-grey-600 font-bold uppercase">Organization Type</label>
                      <select
                        value={partnerType}
                        onChange={(e) => setPartnerType(e.target.value)}
                        className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-teal text-grey-800 font-semibold cursor-pointer"
                        required
                      >
                        <option value="institute">Institute</option>
                        <option value="college">College</option>
                        <option value="university">University</option>
                        <option value="hospital">Hospital</option>
                      </select>
                    </div>

                    {/* State */}
                    <div className="flex flex-col gap-1 text-left">
                      <label className="text-[9px] text-grey-600 font-bold uppercase">State</label>
                      <select
                        value={partnerState}
                        onChange={(e) => setPartnerState(e.target.value)}
                        className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-teal text-grey-800 font-semibold cursor-pointer"
                        required
                      >
                        {[
                          "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", 
                          "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", 
                          "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", 
                          "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", 
                          "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi"
                        ].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    {/* Referral Code */}
                    <div className="flex flex-col gap-1 text-left">
                      <label className="text-[9px] text-grey-600 font-bold uppercase">Referral / Partner Code</label>
                      <input
                        type="text"
                        placeholder="e.g. APC2026"
                        value={partnerReferralCode}
                        onChange={(e) => setPartnerReferralCode(e.target.value.toUpperCase())}
                        className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-teal text-grey-800 font-semibold uppercase"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2.5 text-xs font-bold pt-4 border-t border-grey-100">
                    <button
                      type="button"
                      onClick={() => setIsCreatePartnerOpen(false)}
                      className="px-4 py-2 border border-grey-300 text-grey-600 rounded-lg hover:bg-grey-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isPending}
                      className="px-5 py-2 bg-teal text-white rounded-lg hover:bg-teal/90 cursor-pointer disabled:opacity-50"
                    >
                      {isPending ? "Creating..." : "Create Partner"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Partners list */}
            {(() => {
              const filtered = partners.filter(p =>
                !partnerSearch ||
                p.organizationName?.toLowerCase().includes(partnerSearch.toLowerCase()) ||
                p.referralCode?.toLowerCase().includes(partnerSearch.toLowerCase()) ||
                p.state?.toLowerCase().includes(partnerSearch.toLowerCase())
              );

              if (filtered.length === 0) {
                return (
                  <div className="bg-white rounded-xl border border-grey-200 p-10 text-center">
                    <p className="text-grey-400 font-bold text-xs uppercase">No partners found.</p>
                  </div>
                );
              }

              return (
                <div className="flex flex-col gap-4">
                  {filtered.map((partner: any) => {
                    const loginEmail = partner.user?.email || "—";
                    const loginMobile = partner.user?.mobile || "—";
                    const isExpanded = expandedPartnerId === partner.id;

                    return (
                      <div key={partner.id} className="bg-white rounded-xl border border-grey-200 shadow-sm overflow-hidden">
                        {/* Partner header row */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-grey-100">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black font-sora text-navy">{partner.organizationName}</span>
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                partner.isActive ? "bg-teal/10 text-teal" : "bg-grey-100 text-grey-400"
                              }`}>
                                {partner.isActive ? "Active" : "Inactive"}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1">
                              <span className="text-[10px] text-grey-500 font-semibold">📍 {partner.state}</span>
                              <span className="text-[10px] text-grey-500 font-semibold">🏷 Code: <span className="text-navy font-black">{partner.referralCode}</span></span>
                              <span className="text-[10px] text-grey-500 font-semibold">🏫 Type: {partner.type}</span>
                              <span className="text-[10px] text-grey-500 font-semibold">👥 {partner.students?.length || 0} students enrolled</span>
                            </div>
                          </div>

                          {/* Login Details */}
                          <div className="flex flex-col gap-1 bg-grey-50 rounded-lg px-4 py-2.5 border border-grey-200 min-w-[200px]">
                            <span className="text-[9px] font-bold text-grey-400 uppercase">Login Credentials</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-grey-500">📧</span>
                              <span className="text-[10px] font-bold text-grey-800 select-all">{loginEmail}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-grey-500">🔑</span>
                              <span className="text-[10px] font-bold text-grey-800 select-all">{loginMobile}</span>
                            </div>
                          </div>

                          {/* Expand/collapse students */}
                          <button
                            onClick={() => setExpandedPartnerId(isExpanded ? null : partner.id)}
                            className="text-[10px] font-bold text-teal border border-teal/30 bg-teal/5 hover:bg-teal/10 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {isExpanded ? "▲ Hide Students" : `▼ View ${partner.students?.length || 0} Students`}
                          </button>
                        </div>

                        {/* Students sub-table */}
                        {isExpanded && (
                          <div className="p-4">
                            {(!partner.students || partner.students.length === 0) ? (
                              <p className="text-xs text-grey-400 font-semibold text-center py-4">No students enrolled by this partner yet.</p>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-grey-50 text-grey-500 font-bold uppercase text-[9px] tracking-wider border-b border-grey-200">
                                      <th className="px-3 py-2">#</th>
                                      <th className="px-3 py-2">Student Name</th>
                                      <th className="px-3 py-2">Email</th>
                                      <th className="px-3 py-2">Mobile</th>
                                      <th className="px-3 py-2">Qualification</th>
                                      <th className="px-3 py-2">Anatomy</th>
                                      <th className="px-3 py-2">Physiology</th>
                                      <th className="px-3 py-2">Clinical</th>
                                      <th className="px-3 py-2">Application</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-grey-100">
                                    {partner.students.map((student: any, idx: number) => {
                                      const marks = student.marks || {};
                                      const appLinked = allApplications.find((a: any) => a.id === student.applicationId);
                                      return (
                                        <tr key={student.id} className="hover:bg-grey-50 transition-colors">
                                          <td className="px-3 py-2.5 text-grey-400 font-bold">{idx + 1}</td>
                                          <td className="px-3 py-2.5 font-bold text-navy">{student.studentName}</td>
                                          <td className="px-3 py-2.5 text-grey-600 font-medium">{student.email}</td>
                                          <td className="px-3 py-2.5 text-grey-600 font-medium">{student.mobile}</td>
                                          <td className="px-3 py-2.5 text-grey-700 font-semibold">{student.qualification || "—"}</td>
                                          <td className="px-3 py-2.5">
                                            <span className={`font-bold ${marks.Anatomy >= 75 ? "text-teal" : marks.Anatomy ? "text-gold" : "text-grey-400"}`}>
                                              {marks.Anatomy ?? "—"}
                                            </span>
                                          </td>
                                          <td className="px-3 py-2.5">
                                            <span className={`font-bold ${marks.Physiology >= 75 ? "text-teal" : marks.Physiology ? "text-gold" : "text-grey-400"}`}>
                                              {marks.Physiology ?? "—"}
                                            </span>
                                          </td>
                                          <td className="px-3 py-2.5">
                                            <span className={`font-bold ${marks.Clinical >= 75 ? "text-teal" : marks.Clinical ? "text-gold" : "text-grey-400"}`}>
                                              {marks.Clinical ?? "—"}
                                            </span>
                                          </td>
                                          <td className="px-3 py-2.5">
                                            {appLinked ? (
                                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                                appLinked.status === "APPROVED" ? "bg-teal/10 text-teal" :
                                                appLinked.status === "UNDER_REVIEW" ? "bg-gold/10 text-gold" :
                                                "bg-grey-100 text-grey-500"
                                              }`}>{appLinked.status}</span>
                                            ) : (
                                              <span className="text-[9px] text-grey-400 font-semibold">No App</span>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* ===== PARTNER INQUIRIES TAB ===== */}
        {activeTab === "partner-inquiries" && (
          <div className="flex flex-col gap-6">

            {/* Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-grey-200 pb-4">
              <div>
                <span className="text-[10px] bg-[#0F2B5C]/10 text-[#0F2B5C] font-bold px-2 py-0.5 rounded uppercase">
                  Institutional Inquiries
                </span>
                <h2 className="text-xl font-black font-sora text-[#0F2B5C] mt-0.5">Partner Applications & Inquiries</h2>
                <p className="text-xs text-grey-500 font-medium mt-0.5">
                  Review applications from Colleges, Universities, Paramedical Institutes, and Healthcare Organizations.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={inquiryStatusFilter}
                  onChange={(e: any) => setInquiryStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-[#0F2B5C] font-bold text-[#0F2B5C]"
                >
                  <option value="ALL">All Statuses ({partnerInquiries.length})</option>
                  <option value="PENDING">Pending Review ({partnerInquiries.filter(i => i.status === "PENDING").length})</option>
                  <option value="APPROVED">Approved Partners ({partnerInquiries.filter(i => i.status === "APPROVED").length})</option>
                </select>

                <input
                  type="text"
                  placeholder="Search organization, email, or person..."
                  value={inquirySearch}
                  onChange={(e) => setInquirySearch(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-[#0F2B5C] text-grey-800 font-semibold w-full sm:w-64"
                />
              </div>
            </div>

            {/* Inquiry Cards List */}
            {(() => {
              const filtered = partnerInquiries.filter((inq: any) => {
                const matchesStatus = inquiryStatusFilter === "ALL" || inq.status === inquiryStatusFilter;
                const matchesSearch = !inquirySearch || 
                  inq.organizationName?.toLowerCase().includes(inquirySearch.toLowerCase()) ||
                  inq.officialEmail?.toLowerCase().includes(inquirySearch.toLowerCase()) ||
                  inq.authorizedPersonName?.toLowerCase().includes(inquirySearch.toLowerCase()) ||
                  inq.institutionType?.toLowerCase().includes(inquirySearch.toLowerCase());
                return matchesStatus && matchesSearch;
              });

              if (filtered.length === 0) {
                return (
                  <div className="card-premium p-12 bg-white text-center flex flex-col items-center gap-3">
                    <span className="text-3xl">🏛️</span>
                    <h3 className="text-sm font-bold text-grey-700">No Partner Inquiries Found</h3>
                    <p className="text-xs text-grey-500 max-w-sm font-medium">
                      No applications match your selected status or search query. Institutional applications submitted online will appear here.
                    </p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 gap-6">
                  {filtered.map((inq: any) => {
                    const isPending = inq.status === "PENDING";
                    const isApproved = inq.status === "APPROVED";

                    return (
                      <div key={inq.id} className="card-premium p-6 bg-white border border-grey-200 shadow-sm flex flex-col gap-5 hover:border-grey-300 transition-all">
                        
                        {/* Top Info Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-grey-100 pb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#0F2B5C]/10 text-[#0F2B5C] flex items-center justify-center text-lg font-black font-sora shadow-sm">
                              🏛️
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-base font-black font-sora text-[#0F2B5C]">{inq.organizationName}</h3>
                                <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                                  isApproved ? "bg-emerald-100 text-emerald-800 border border-emerald-300" :
                                  isPending ? "bg-amber-100 text-amber-800 border border-amber-300" :
                                  "bg-grey-100 text-grey-600"
                                }`}>
                                  {isApproved ? "✓ APPROVED PARTNER" : "⏳ PENDING REVIEW"}
                                </span>
                              </div>
                              <p className="text-xs text-grey-500 font-semibold mt-0.5">
                                Type: <strong className="text-grey-800">{inq.institutionType}</strong> | Submitted: {new Date(inq.createdAt).toLocaleDateString("en-IN")}
                              </p>
                            </div>
                          </div>

                          {/* Quick Actions */}
                          <div className="flex items-center gap-2">
                            {isPending && (
                              <button
                                onClick={() => {
                                  setSelectedInquiryForApproval(inq);
                                  const stateCode = (inq.address || "DELHI").substring(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
                                  const randomSuffix = Math.floor(100 + Math.random() * 900);
                                  setCustomApprovalCode(`BPMA-${stateCode}-${randomSuffix}`);
                                }}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black font-sora rounded-lg transition-colors shadow-sm cursor-pointer flex items-center gap-1.5"
                              >
                                <span>✓ Approve & Register Partner</span>
                              </button>
                            )}

                            {isApproved && (
                              <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                                Credentials Sent via Resend Email
                              </span>
                            )}

                            <button
                              onClick={() => handleDeleteInquiry(inq.id, inq.organizationName)}
                              className="px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors cursor-pointer"
                              title="Delete Inquiry"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>

                        {/* Details Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          
                          {/* Org Details */}
                          <div className="bg-[#F8FAFC] rounded-xl p-4 border border-grey-200 flex flex-col gap-2">
                            <span className="text-[10px] font-black text-[#0F2B5C] uppercase tracking-wider">Official Organization Contact</span>
                            <div className="flex flex-col gap-1 text-grey-700 font-medium">
                              <div><strong>Website:</strong> {inq.website ? <a href={inq.website} target="_blank" className="text-blue-600 underline font-semibold">{inq.website}</a> : "N/A"}</div>
                              <div><strong>Official Email:</strong> <span className="font-semibold text-grey-900">{inq.officialEmail}</span></div>
                              <div><strong>Official Phone:</strong> <span className="font-semibold text-grey-900">{inq.officialPhone}</span></div>
                              <div><strong>Complete Address:</strong> <span className="text-grey-800">{inq.address}</span></div>
                            </div>
                          </div>

                          {/* Authorized Rep */}
                          <div className="bg-[#F8FAFC] rounded-xl p-4 border border-grey-200 flex flex-col gap-2">
                            <span className="text-[10px] font-black text-[#0F2B5C] uppercase tracking-wider">Authorized Representative</span>
                            <div className="flex flex-col gap-1 text-grey-700 font-medium">
                              <div><strong>Name:</strong> <span className="font-bold text-[#0F2B5C]">{inq.authorizedPersonName}</span></div>
                              <div><strong>Designation:</strong> <span className="font-semibold text-grey-900">{inq.designation}</span></div>
                              <div><strong>Mobile:</strong> <span className="font-semibold text-grey-900">{inq.authorizedMobile}</span></div>
                              <div><strong>Email:</strong> <span className="font-semibold text-grey-900">{inq.authorizedEmail}</span></div>
                            </div>
                          </div>

                        </div>

                        {/* Partnership / Collaboration Details */}
                        {inq.details && (
                          <div className="bg-amber-50/50 rounded-xl p-3.5 border border-amber-200/60 text-xs">
                            <span className="font-bold text-amber-900 block mb-1">Collaboration Proposal / Details:</span>
                            <p className="text-amber-950 font-medium leading-relaxed whitespace-pre-wrap">{inq.details}</p>
                          </div>
                        )}

                        {/* Uploaded Documents List */}
                        <div className="border-t border-grey-100 pt-3">
                          <span className="text-[11px] font-bold text-grey-600 block mb-2">Submitted Supporting Documents:</span>
                          <div className="flex flex-wrap gap-2">
                            
                            {inq.registrationDocUrl ? (
                              <a
                                href={inq.registrationDocUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg border border-blue-200 transition-colors"
                              >
                                📄 Registration Doc
                              </a>
                            ) : (
                              <span className="text-[11px] text-grey-400 bg-grey-50 px-2.5 py-1 rounded border border-grey-200">No Reg Doc</span>
                            )}

                            {inq.idProofUrl ? (
                              <a
                                href={inq.idProofUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg border border-blue-200 transition-colors"
                              >
                                🪪 Representative ID Proof
                              </a>
                            ) : (
                              <span className="text-[11px] text-grey-400 bg-grey-50 px-2.5 py-1 rounded border border-grey-200">No ID Proof</span>
                            )}

                            {inq.logoUrl ? (
                              <a
                                href={inq.logoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg border border-blue-200 transition-colors"
                              >
                                🖼️ Institution Logo
                              </a>
                            ) : (
                              <span className="text-[11px] text-grey-400 bg-grey-50 px-2.5 py-1 rounded border border-grey-200">No Logo</span>
                            )}

                            {inq.otherDocUrl ? (
                              <a
                                href={inq.otherDocUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg border border-blue-200 transition-colors"
                              >
                                📑 Supporting File
                              </a>
                            ) : null}

                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              );
            })()}

          </div>
        )}

        {/* Modal: Approve & Register Partner Confirmation */}
        {selectedInquiryForApproval && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-grey-200 flex flex-col gap-5">
              
              <div className="border-b border-grey-200 pb-3 flex justify-between items-center">
                <div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-0.5 rounded uppercase">
                    Partner Approval
                  </span>
                  <h3 className="text-lg font-black font-sora text-[#0F2B5C] mt-1">Approve BPMA Partner Application</h3>
                </div>
                <button
                  onClick={() => setSelectedInquiryForApproval(null)}
                  className="text-grey-400 hover:text-grey-600 font-bold text-lg p-1"
                >
                  ✕
                </button>
              </div>

              <div className="bg-[#F8FAFC] p-4 rounded-xl border border-grey-200 flex flex-col gap-2 text-xs">
                <div><strong>Organization:</strong> <span className="font-bold text-[#0F2B5C]">{selectedInquiryForApproval.organizationName}</span></div>
                <div><strong>Institution Type:</strong> <span className="font-semibold text-grey-800">{selectedInquiryForApproval.institutionType}</span></div>
                <div><strong>Authorized Person:</strong> <span className="font-semibold text-grey-800">{selectedInquiryForApproval.authorizedPersonName} ({selectedInquiryForApproval.designation})</span></div>
                <div><strong>Recipient Email:</strong> <span className="font-bold text-blue-700">{selectedInquiryForApproval.authorizedEmail || selectedInquiryForApproval.officialEmail}</span></div>
                <div><strong>Default Password:</strong> <span className="font-bold text-grey-900">{selectedInquiryForApproval.authorizedMobile || selectedInquiryForApproval.officialPhone}</span></div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="block text-xs font-bold text-grey-800">
                  Assign Partner Referral Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={customApprovalCode}
                  onChange={(e) => setCustomApprovalCode(e.target.value.toUpperCase())}
                  placeholder="e.g. BPMA-DEL-101"
                  className="w-full px-3.5 py-2.5 text-xs font-mono font-bold border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none uppercase"
                />
                <span className="text-[11px] text-grey-500 font-medium">This referral code will be assigned to the partner for student enrollments.</span>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-900 font-medium leading-relaxed">
                📢 Clicking <strong>Confirm Approval & Send Email</strong> will:
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-emerald-800">
                  <li>Create a Partner User Account (`role: partner`)</li>
                  <li>Assign Referral Code <strong>{customApprovalCode || "BPMA-..."}</strong></li>
                  <li>Mark Inquiry status as <strong>APPROVED</strong></li>
                  <li>Send selection email via Resend with portal login link and password</li>
                </ul>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-grey-200 pt-4">
                <button
                  onClick={() => setSelectedInquiryForApproval(null)}
                  disabled={isProcessingInquiry}
                  className="px-4 py-2 text-xs font-bold text-grey-600 hover:bg-grey-100 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  onClick={handleApproveInquiry}
                  disabled={isProcessingInquiry}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-sora font-black text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  {isProcessingInquiry ? (
                    <span>Approving & Sending Email...</span>
                  ) : (
                    <span>✓ Confirm Approval & Send Email</span>
                  )}
                </button>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* ========== COURSE PRICES TAB ========== */}
      {activeTab === "courseprices" && (
        <div className="flex flex-col gap-6 text-left">

          {/* Add Course Modal */}
          {isAddCourseOpen && (
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-xl max-w-lg w-full p-6 border border-grey-200 shadow-2xl flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-black font-sora text-navy uppercase">Add New Course</h3>
                  <button onClick={() => setIsAddCourseOpen(false)} className="text-grey-400 hover:text-grey-700 text-lg cursor-pointer">&times;</button>
                </div>
                <form onSubmit={handleAddCourse} className="flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Course Code *</label>
                      <input type="text" value={newCode} onChange={e => setNewCode(e.target.value)}
                        placeholder="e.g. BPT, MPT, DMLT" required
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold uppercase" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Full Name *</label>
                      <input type="text" value={newName} onChange={e => setNewName(e.target.value)}
                        placeholder="e.g. BPT (Bachelor of Physiotherapy)" required
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Specialization / Program *</label>
                    <input type="text" value={newSpec} onChange={e => setNewSpec(e.target.value)}
                      placeholder="e.g. Physiotherapist" required
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Category *</label>
                      <select value={newCategory} onChange={e => setNewCategory(e.target.value)}
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold">
                        {CATEGORIES_LIST.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Membership Fee (₹)</label>
                      <input type="number" min={0} step={50} value={newPrice} onChange={e => setNewPrice(Number(e.target.value))}
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-navy font-black" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-1">
                    <button type="button" onClick={() => setIsAddCourseOpen(false)}
                      className="px-4 py-2 border border-grey-300 text-grey-600 rounded-lg text-xs font-bold hover:bg-grey-50 cursor-pointer">Cancel</button>
                    <button type="submit"
                      className="px-5 py-2 bg-navy text-white rounded-lg text-xs font-bold hover:bg-navy/90 cursor-pointer">+ Add Course</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex justify-between items-start flex-wrap gap-4">
            <div>
              <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Course & Fee Management</h2>
              <p className="text-[10px] text-grey-600 font-medium mt-0.5">
                Add / remove courses and set membership fees. All changes sync instantly to the membership application form.
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={handleResetCoursePrices} disabled={isPending}
                className="px-4 py-2 border border-grey-300 text-grey-600 rounded-lg text-xs font-bold hover:bg-grey-50 cursor-pointer disabled:opacity-50">
                Reset to Defaults
              </button>
              <button onClick={() => setIsAddCourseOpen(true)}
                className="px-4 py-2 bg-teal/10 text-teal border border-teal/30 rounded-lg text-xs font-bold hover:bg-teal/20 cursor-pointer">
                + Add Course
              </button>
              <button onClick={handleSaveCoursePrices} disabled={isPending}
                className="px-5 py-2 bg-navy text-white rounded-lg text-xs font-bold hover:bg-navy/90 cursor-pointer disabled:opacity-50">
                {isPending ? "Saving..." : pricesSaved ? "✓ Saved!" : "💾 Save Changes"}
              </button>
            </div>
          </div>

          {pricesSaved && (
            <div className="p-3 border border-green-500 bg-green-50 text-green-700 rounded-lg text-xs font-semibold flex gap-2 items-center">
              <span>✅</span>
              <span>Courses &amp; prices saved! The membership form is now updated.</span>
            </div>
          )}

          {/* Legend */}
          <div className="flex gap-4 flex-wrap">
            {[
              { label: "Bachelor (B…)", color: "bg-blue-100 text-blue-700", default: "₹9,750" },
              { label: "Master / PhD (M…)", color: "bg-purple-100 text-purple-700", default: "₹12,500" },
              { label: "Diploma (D…)", color: "bg-amber-100 text-amber-700", default: "₹8,500" },
              { label: "Certificate (C… / PTA)", color: "bg-green-100 text-green-700", default: "₹6,500" },
            ].map(t => (
              <div key={t.label} className="flex items-center gap-1.5">
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${t.color}`}>{t.label}</span>
                <span className="text-[10px] text-grey-500 font-medium">default: {t.default}</span>
              </div>
            ))}
          </div>

          {/* Course cards grouped by category */}
          {CATEGORIES_LIST.map(catName => {
            const catCourses = dynamicCourses.filter(c => c.category === catName);
            return (
              <div key={catName} className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] bg-navy/10 text-navy font-bold px-2 py-0.5 rounded uppercase tracking-wide">{catName}</span>
                  <span className="text-[10px] text-grey-400 font-medium">{catCourses.length} courses</span>
                  <div className="flex-1 h-px bg-grey-200" />
                </div>

                {catCourses.length === 0 && (
                  <div className="text-xs text-grey-400 italic py-2">No courses in this category. Use "+ Add Course" to add one.</div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {catCourses.map(course => {
                    const code = course.code;
                    const price = coursePrices[code] ?? defaultPrice(code);
                    const q = code.toUpperCase();
                    let badge = "bg-blue-100 text-blue-700";
                    if (q.startsWith("M") || q === "PHD") badge = "bg-purple-100 text-purple-700";
                    else if (q.startsWith("D")) badge = "bg-amber-100 text-amber-700";
                    else if (q.startsWith("C") || q === "PTA") badge = "bg-green-100 text-green-700";

                    return (
                      <div key={`${code}-${course.specialization}`}
                        className="bg-white border border-grey-200 rounded-xl p-4 flex flex-col gap-3 shadow-xs hover:border-navy/30 transition-colors group relative">
                        {/* Delete button */}
                        <button
                          onClick={() => handleDeleteCourse(code, course.specialization)}
                          title="Remove this course"
                          className="absolute top-2.5 right-2.5 w-5 h-5 flex items-center justify-center rounded-full text-grey-300 hover:bg-red/10 hover:text-red text-xs font-black cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                        >&times;</button>

                        <div>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-black ${badge}`}>{code}</span>
                          <p className="text-xs font-bold text-grey-800 mt-1 leading-tight">{course.specialization}</p>
                          <p className="text-[10px] text-grey-400 mt-0.5 truncate">{course.name}</p>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] text-grey-500 font-bold uppercase">Membership Fee (₹)</label>
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-grey-500 font-semibold">₹</span>
                            <input
                              type="number" min={0} step={50} value={price}
                              onChange={e => setCoursePrices(prev => ({ ...prev, [code]: Number(e.target.value) }))}
                              className="flex-1 px-2.5 py-1.5 text-sm font-black text-navy bg-grey-50 border border-grey-300 rounded-lg focus:outline-none focus:border-navy"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Bottom sticky save bar */}
          <div className="sticky bottom-4 mt-2">
            <div className="bg-white border border-grey-200 rounded-xl shadow-xl p-4 flex justify-between items-center gap-4">
              <p className="text-xs text-grey-600 font-medium">
                <span className="font-bold text-navy">{dynamicCourses.length} courses</span> · Unsaved changes will sync to membership on Save.
              </p>
              <button onClick={handleSaveCoursePrices} disabled={isPending}
                className="px-6 py-2.5 bg-gold text-navy rounded-lg text-xs font-black hover:bg-gold/90 cursor-pointer disabled:opacity-50 whitespace-nowrap">
                {isPending ? "Saving..." : pricesSaved ? "✓ Saved!" : "💾 Save All Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "direct-membership" && (
        <div className="flex flex-col gap-6 text-left w-full">
          <div>
            <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Direct Membership Enrollment</h2>
            <p className="text-[10px] text-grey-600 font-medium mt-0.5">
              Create a member record directly without the online payment step. The system will auto-approve membership, generate certificates, and send portal/course credentials.
            </p>
          </div>

          <form onSubmit={handleDirectRegisterSubmit} className="flex flex-col gap-6 bg-white p-6 rounded-xl border border-grey-200 shadow-sm w-full">
            {directError && (
              <div className="p-4 bg-red-50 border border-red-200 text-red text-xs font-bold rounded-lg">
                ⚠️ {directError}
              </div>
            )}
            {directSuccess && (
              <div className="p-4 bg-green-50 border border-green-200 text-green-700 text-xs font-bold rounded-lg">
                ✅ {directSuccess}
              </div>
            )}

            {/* Section 1: Personal Details */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-black font-sora text-navy uppercase tracking-tight pb-1.5 border-b border-grey-150">
                1. Personal Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Full Name *</label>
                  <input
                    type="text"
                    value={directFullName}
                    onChange={(e) => setDirectFullName(e.target.value)}
                    placeholder="Enter full name"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Father's/Husband's Name *</label>
                  <input
                    type="text"
                    value={directFatherName}
                    onChange={(e) => setDirectFatherName(e.target.value)}
                    placeholder="Enter father's or husband's name"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Gender *</label>
                  <select
                    value={directGender}
                    onChange={(e) => setDirectGender(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Date of Birth *</label>
                  <input
                    type="date"
                    value={directDob}
                    onChange={(e) => setDirectDob(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Email Address *</label>
                  <input
                    type="email"
                    value={directEmail}
                    onChange={(e) => setDirectEmail(e.target.value)}
                    placeholder="member@domain.com"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Mobile Number * (Used as default password)</label>
                  <input
                    type="tel"
                    value={directMobile}
                    onChange={(e) => setDirectMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Contact Address */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-black font-sora text-navy uppercase tracking-tight pb-1.5 border-b border-grey-150">
                2. Contact Address
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2 flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Full Address *</label>
                  <input
                    type="text"
                    value={directAddress}
                    onChange={(e) => setDirectAddress(e.target.value)}
                    placeholder="House/Street details"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">City *</label>
                  <input
                    type="text"
                    value={directCity}
                    onChange={(e) => setDirectCity(e.target.value)}
                    placeholder="City name"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">State *</label>
                  <input
                    type="text"
                    value={directState}
                    onChange={(e) => setDirectState(e.target.value)}
                    placeholder="State name"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Pincode *</label>
                  <input
                    type="text"
                    value={directPincode}
                    onChange={(e) => setDirectPincode(e.target.value)}
                    placeholder="6-digit pincode"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Academic Qualifications */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-black font-sora text-navy uppercase tracking-tight pb-1.5 border-b border-grey-150">
                3. Qualification Details & Course
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Qualification *</label>
                  <select
                    value={directQualification}
                    onChange={(e) => setDirectQualification(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                    required
                  >
                    {categories.map((cat) => (
                      <optgroup key={cat.name} label={cat.name}>
                        {cat.specializations.flatMap((spec) =>
                          spec.options.map((opt) => (
                            <option key={`${opt.code}-${spec.name}`} value={opt.code}>
                              {opt.code} — {opt.name} ({spec.name})
                            </option>
                          ))
                        )}
                      </optgroup>
                    ))}
                    <option value="Other">Other Medical / Physiotherapy course</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">University / Board *</label>
                  <input
                    type="text"
                    value={directUniversity}
                    onChange={(e) => setDirectUniversity(e.target.value)}
                    placeholder="University/College name"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Year of Passing *</label>
                  <input
                    type="number"
                    value={directYearOfPassing}
                    onChange={(e) => setDirectYearOfPassing(Number(e.target.value))}
                    placeholder="e.g. 2023"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Roll No. / University Registration No.</label>
                  <input
                    type="text"
                    value={directRollNumber}
                    onChange={(e) => setDirectRollNumber(e.target.value)}
                    placeholder="e.g. Roll or Reg number"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Custom Registration No (Optional)</label>
                  <input
                    type="text"
                    value={directCustomMembershipNo}
                    onChange={(e) => setDirectCustomMembershipNo(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Payment Source Details */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-black font-sora text-navy uppercase tracking-tight pb-1.5 border-b border-grey-150">
                4. Payment Source Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Payment Method *</label>
                  <select
                    value={directPaymentMethod}
                    onChange={(e) => setDirectPaymentMethod(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  >
                    <option value="CASH">Cash Payment</option>
                    <option value="CHEQUE">Cheque Payment</option>
                    <option value="UPI">UPI Transfer (GPay / PhonePe / Paytm)</option>
                    <option value="BANK_TRANSFER">Direct Bank Transfer (NEFT / IMPS)</option>
                    <option value="OTHER">Other / Offline Payment</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Payment Reference / Details (e.g. Cheque No., UPI ID)</label>
                  <input
                    type="text"
                    value={directPaymentDetails}
                    onChange={(e) => setDirectPaymentDetails(e.target.value)}
                    placeholder="Reference number or transaction description"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  />
                </div>
              </div>
            </div>

            {/* Section 5: Document Uploads (8 Documents Total — 6 Required) */}
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center pb-1.5 border-b border-grey-150">
                <h3 className="text-xs font-black font-sora text-navy uppercase tracking-tight">
                  5. Member Documents Upload (8 Documents Total — 6 Required ✱)
                </h3>
                <span className="text-[10px] text-grey-500 font-bold uppercase">Max File Size: 5MB (JPG, PNG, PDF)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* 1. Student Photo * */}
                <div className="p-3 border border-grey-200 rounded-lg bg-grey-50/50 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-navy font-bold uppercase">1. Passport Photo *</label>
                    <span className="text-[9px] bg-navy/10 text-navy font-bold px-1.5 py-0.5 rounded uppercase">Required</span>
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => handleDirectFileChange(e, setDirectPhoto, setDirectPhotoName)} className="text-[11px] text-grey-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer" required />
                  {directPhotoName && <span className="text-[10px] text-emerald-600 font-semibold truncate">✓ {directPhotoName}</span>}
                </div>

                {/* 2. Degree / Provisional * */}
                <div className="p-3 border border-grey-200 rounded-lg bg-grey-50/50 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-navy font-bold uppercase">2. Degree / Provisional *</label>
                    <span className="text-[9px] bg-navy/10 text-navy font-bold px-1.5 py-0.5 rounded uppercase">Required</span>
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => handleDirectFileChange(e, setDirectDegree, setDirectDegreeName)} className="text-[11px] text-grey-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer" required />
                  {directDegreeName && <span className="text-[10px] text-emerald-600 font-semibold truncate">✓ {directDegreeName}</span>}
                </div>

                {/* 3. Final Year Marksheet * */}
                <div className="p-3 border border-grey-200 rounded-lg bg-grey-50/50 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-navy font-bold uppercase">3. Final Marksheet *</label>
                    <span className="text-[9px] bg-navy/10 text-navy font-bold px-1.5 py-0.5 rounded uppercase">Required</span>
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => handleDirectFileChange(e, setDirectMarksheet, setDirectMarksheetName)} className="text-[11px] text-grey-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer" required />
                  {directMarksheetName && <span className="text-[10px] text-emerald-600 font-semibold truncate">✓ {directMarksheetName}</span>}
                </div>

                {/* 4. 10th Class Marksheet * */}
                <div className="p-3 border border-grey-200 rounded-lg bg-grey-50/50 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-navy font-bold uppercase">4. 10th Marksheet *</label>
                    <span className="text-[9px] bg-navy/10 text-navy font-bold px-1.5 py-0.5 rounded uppercase">Required</span>
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => handleDirectFileChange(e, setDirectMarksheet10, setDirectMarksheet10Name)} className="text-[11px] text-grey-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer" required />
                  {directMarksheet10Name && <span className="text-[10px] text-emerald-600 font-semibold truncate">✓ {directMarksheet10Name}</span>}
                </div>

                {/* 5. 12th Class Marksheet * */}
                <div className="p-3 border border-grey-200 rounded-lg bg-grey-50/50 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-navy font-bold uppercase">5. 12th Marksheet *</label>
                    <span className="text-[9px] bg-navy/10 text-navy font-bold px-1.5 py-0.5 rounded uppercase">Required</span>
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => handleDirectFileChange(e, setDirectMarksheet12, setDirectMarksheet12Name)} className="text-[11px] text-grey-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer" required />
                  {directMarksheet12Name && <span className="text-[10px] text-emerald-600 font-semibold truncate">✓ {directMarksheet12Name}</span>}
                </div>

                {/* 6. Aadhaar Card Front * */}
                <div className="p-3 border border-grey-200 rounded-lg bg-grey-50/50 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-navy font-bold uppercase">6. Aadhaar Front *</label>
                    <span className="text-[9px] bg-navy/10 text-navy font-bold px-1.5 py-0.5 rounded uppercase">Required</span>
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => handleDirectFileChange(e, setDirectIdProof, setDirectIdProofName)} className="text-[11px] text-grey-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer" required />
                  {directIdProofName && <span className="text-[10px] text-emerald-600 font-semibold truncate">✓ {directIdProofName}</span>}
                </div>

                {/* 7. Aadhaar Card Back (Optional) */}
                <div className="p-3 border border-grey-200 rounded-lg bg-grey-50/50 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">7. Aadhaar Back</label>
                    <span className="text-[9px] bg-grey-200 text-grey-600 font-bold px-1.5 py-0.5 rounded uppercase">Optional</span>
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => handleDirectFileChange(e, setDirectAadhaarBack, setDirectAadhaarBackName)} className="text-[11px] text-grey-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer" />
                  {directAadhaarBackName && <span className="text-[10px] text-emerald-600 font-semibold truncate">✓ {directAadhaarBackName}</span>}
                </div>

                {/* 8. Other Document (Optional) */}
                <div className="p-3 border border-grey-200 rounded-lg bg-grey-50/50 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">8. Other Document</label>
                    <span className="text-[9px] bg-grey-200 text-grey-600 font-bold px-1.5 py-0.5 rounded uppercase">Optional</span>
                  </div>
                  <input type="file" accept="image/*,.pdf" onChange={(e) => handleDirectFileChange(e, setDirectOtherDoc1, setDirectOtherDoc1Name)} className="text-[11px] text-grey-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-navy file:text-white hover:file:bg-navy/90 cursor-pointer" />
                  {directOtherDoc1Name && <span className="text-[10px] text-emerald-600 font-semibold truncate">✓ {directOtherDoc1Name}</span>}
                </div>

              </div>
            </div>

            {/* Submission Section */}
            <div className="flex justify-end pt-4 border-t border-grey-200 mt-2">
              <button
                type="submit"
                disabled={directIsSubmitting}
                className="px-6 py-2.5 bg-navy text-white rounded-lg text-xs font-black hover:bg-navy/95 cursor-pointer disabled:opacity-50 transition-colors"
              >
                {directIsSubmitting ? "Enrolling Member..." : "💾 Enroll Member & Activate Membership"}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === "seo" && (
        <div className="flex flex-col gap-6 text-left font-dm-sans">
          
          {/* Header section */}
          <div className="flex justify-between items-start flex-wrap gap-4 pb-4 border-b border-grey-200">
            <div>
              <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">SEO & Metadata Management</h2>
              <p className="text-[10px] text-grey-600 font-medium mt-0.5">
                Customize titles, meta descriptions, keywords, canonical URLs, and structured JSON-LD schemas per page.
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6">
            
            {/* Left Column: Public Pages list */}
            <div className="w-full md:w-1/3 flex flex-col gap-3">
              <div className="bg-white border border-grey-200 rounded-xl p-4 shadow-xs flex flex-col gap-3">
                <h3 className="text-xs font-black font-sora text-navy uppercase tracking-tight pb-2 border-b border-grey-200">
                  Select Page
                </h3>
                <div className="flex flex-col gap-1.5 max-h-[500px] overflow-y-auto pr-1">
                  {PUBLIC_PAGES.map((page) => {
                    const existing = (seoMetas || []).find((s: any) => s.pageKey === page.key);
                    const isConfigured = !!existing;
                    
                    return (
                      <button
                        key={page.key}
                        onClick={() => selectSeoPage(page.key)}
                        type="button"
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors border cursor-pointer ${
                          selectedSeoPageKey === page.key
                            ? "bg-navy/5 border-navy/30 text-navy font-bold shadow-xs"
                            : "bg-white border-grey-200 text-grey-700 hover:bg-grey-50"
                        }`}
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold">{page.name}</span>
                          <span className="text-[10px] text-grey-400 font-mono font-medium">{page.path}</span>
                        </div>
                        {isConfigured ? (
                          <span className="text-[9px] bg-green-50 text-green-700 font-black px-1.5 py-0.5 rounded border border-green-200 shrink-0">
                            Custom
                          </span>
                        ) : (
                          <span className="text-[9px] bg-grey-50 text-grey-400 font-bold px-1.5 py-0.5 rounded border border-grey-200 shrink-0">
                            Default
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: SEO Configuration Form */}
            <div className="flex-1 flex flex-col gap-3">
              <div className="bg-white border border-grey-200 rounded-xl p-5 shadow-xs flex flex-col gap-4">
                <div className="flex justify-between items-center pb-3 border-b border-grey-200">
                  <div>
                    <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">
                      Page SEO Settings
                    </h3>
                    <p className="text-[10px] text-grey-500 font-semibold mt-0.5">
                      Editing: <span className="font-bold text-navy">{PUBLIC_PAGES.find(p => p.key === selectedSeoPageKey)?.name}</span>
                    </p>
                  </div>
                  <span className="text-[9px] bg-gold/20 text-[#C8992A] border border-gold/30 font-black px-2.5 py-1 rounded uppercase tracking-wider">
                    {PUBLIC_PAGES.find(p => p.key === selectedSeoPageKey)?.path}
                  </span>
                </div>

                <form onSubmit={handleSaveSeo} className="flex flex-col gap-4">
                  {/* Meta Title */}
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">SEO Title</label>
                      <span className={`text-[9px] font-bold uppercase ${seoTitle.length >= 50 && seoTitle.length <= 60 ? "text-green-600" : "text-grey-400"}`}>
                        {seoTitle.length} chars (Recommended: 50-60)
                      </span>
                    </div>
                    <input
                      type="text"
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      placeholder="e.g. About Us | Bhartiye Physiotherapy Medical Association"
                      className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                      required
                    />
                  </div>

                  {/* Meta Description */}
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Meta Description</label>
                      <span className={`text-[9px] font-bold uppercase ${seoDescription.length >= 150 && seoDescription.length <= 160 ? "text-green-600" : "text-grey-400"}`}>
                        {seoDescription.length} chars (Recommended: 150-160)
                      </span>
                    </div>
                    <textarea
                      value={seoDescription}
                      onChange={(e) => setSeoDescription(e.target.value)}
                      rows={3}
                      placeholder="e.g. Learn about the history, governing board, objectives, membership guidelines, and notary requirements of the Bhartiye Physiotherapy Medical Association."
                      className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium leading-relaxed"
                      required
                    ></textarea>
                  </div>

                  {/* Keywords */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Keywords (comma-separated)</label>
                    <input
                      type="text"
                      value={seoKeywords}
                      onChange={(e) => setSeoKeywords(e.target.value)}
                      placeholder="e.g. bpma, physiotherapy, membership, council, bpt"
                      className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    />
                  </div>

                  {/* Canonical URL */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Canonical URL</label>
                    <input
                      type="url"
                      value={seoCanonicalUrl}
                      onChange={(e) => setSeoCanonicalUrl(e.target.value)}
                      placeholder="e.g. https://bpma.org.in/about"
                      className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                    />
                  </div>

                  {/* JSON-LD Schema */}
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">JSON-LD Structured Schema</label>
                      <span className="text-[9px] text-grey-400 font-semibold uppercase">Will be wrapped in &lt;script&gt; automatically</span>
                    </div>
                    <textarea
                      value={seoStructuredData}
                      onChange={(e) => setSeoStructuredData(e.target.value)}
                      rows={6}
                      placeholder={`{\n  "@context": "https://schema.org",\n  "@type": "WebPage",\n  "name": "About Us",\n  "description": "Learn about Bhartiye Physiotherapy Medical Association"\n}`}
                      className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-mono leading-relaxed"
                    ></textarea>
                  </div>

                  {/* Submit button */}
                  <div className="flex justify-end pt-3 border-t border-grey-200 mt-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="px-6 py-2.5 bg-navy text-white rounded-lg text-xs font-black hover:bg-navy/90 cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      {isPending ? "Saving SEO Config..." : "💾 Save SEO Configuration"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== BLOGS TAB ===== */}
      {activeTab === "blogs" && (
        <div className="flex flex-col gap-6 text-left font-dm-sans">
          
          {/* Header section */}
          <div className="flex justify-between items-center flex-wrap gap-4 pb-4 border-b border-grey-200">
            <div>
              <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Blog Content Management</h2>
              <p className="text-[10px] text-grey-600 font-medium mt-0.5">
                Create, edit, and bulk-import blog posts with advanced SEO and structured JSON-LD schemas.
              </p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setBulkType("blogs");
                  setIsBulkOpen(true);
                }}
                className="px-4 py-2 border border-navy text-navy text-xs font-bold rounded-lg hover:bg-navy/5 cursor-pointer transition-colors"
              >
                📥 Bulk Import Blogs
              </button>
              <button
                onClick={handleCreateBlogOpen}
                className="px-4 py-2 bg-navy text-white text-xs font-bold rounded-lg hover:bg-navy/95 shadow-sm cursor-pointer transition-colors"
              >
                ➕ New Blog Post
              </button>
            </div>
          </div>

          {isBlogFormOpen ? (
            <div className="bg-white border border-grey-200 rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <div className="flex justify-between items-center pb-3 border-b border-grey-200">
                <div>
                  <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">
                    {editingBlog ? "Edit Blog Post" : "Create New Blog Post"}
                  </h3>
                  <p className="text-[10px] text-grey-500 font-semibold mt-0.5">
                    Fill in the details below. SEO fields are customized for maximum rank optimization.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBlogFormOpen(false)}
                  className="px-3 py-1.5 border border-grey-300 text-grey-600 rounded-lg text-xs font-bold hover:bg-grey-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={handleSaveBlogSubmit} className="flex flex-col gap-4">
                {/* Title */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Blog Title *</label>
                  <input
                    type="text"
                    value={blogFormState.title}
                    onChange={(e) => setBlogFormState({ ...blogFormState, title: e.target.value })}
                    placeholder="Enter blog title"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Category */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Category *</label>
                    <input
                      type="text"
                      value={blogFormState.category}
                      onChange={(e) => setBlogFormState({ ...blogFormState, category: e.target.value })}
                      placeholder="e.g. Health, Clinical, Research"
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                      required
                    />
                  </div>

                  {/* Tags */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Tags (comma-separated)</label>
                    <input
                      type="text"
                      value={blogFormState.tags}
                      onChange={(e) => setBlogFormState({ ...blogFormState, tags: e.target.value })}
                      placeholder="e.g. physiotherapy, wellness, rehab"
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Featured Image */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Featured Image URL</label>
                    <input
                      type="text"
                      value={blogFormState.featuredImageUrl}
                      onChange={(e) => setBlogFormState({ ...blogFormState, featuredImageUrl: e.target.value })}
                      placeholder="e.g. https://domain.com/image.jpg"
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                    />
                  </div>

                  {/* OG Image */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Social Share Image (OG Image) URL</label>
                    <input
                      type="text"
                      value={blogFormState.ogImage}
                      onChange={(e) => setBlogFormState({ ...blogFormState, ogImage: e.target.value })}
                      placeholder="Defaults to featured image if empty"
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                    />
                  </div>
                </div>

                {/* Excerpt */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Short Excerpt *</label>
                  <textarea
                    value={blogFormState.excerpt}
                    onChange={(e) => setBlogFormState({ ...blogFormState, excerpt: e.target.value })}
                    rows={2}
                    placeholder="Short summary of the blog post (shown in listings)"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium leading-relaxed"
                    required
                  ></textarea>
                </div>

                {/* Content */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Blog Content (Markdown / HTML Supported) *</label>
                  <textarea
                    value={blogFormState.content}
                    onChange={(e) => setBlogFormState({ ...blogFormState, content: e.target.value })}
                    rows={10}
                    placeholder="Write your article content here..."
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-mono leading-relaxed"
                    required
                  ></textarea>
                </div>

                {/* SEO section */}
                <div className="border-t border-grey-200 pt-4 flex flex-col gap-4">
                  <h4 className="text-xs font-black font-sora text-navy uppercase tracking-tight">SEO Metadata & Structured Data</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">SEO Title</label>
                      <input
                        type="text"
                        value={blogFormState.seoTitle}
                        onChange={(e) => setBlogFormState({ ...blogFormState, seoTitle: e.target.value })}
                        placeholder="Custom SEO Title (defaults to title if empty)"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Canonical URL</label>
                      <input
                        type="url"
                        value={blogFormState.canonicalUrl}
                        onChange={(e) => setBlogFormState({ ...blogFormState, canonicalUrl: e.target.value })}
                        placeholder="e.g. https://bpma.org.in/blog/my-post"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">SEO Description</label>
                      <textarea
                        value={blogFormState.seoDescription}
                        onChange={(e) => setBlogFormState({ ...blogFormState, seoDescription: e.target.value })}
                        rows={2}
                        placeholder="Custom meta description (defaults to excerpt if empty)"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium leading-relaxed"
                      ></textarea>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Robots Meta</label>
                      <input
                        type="text"
                        value={blogFormState.robots}
                        onChange={(e) => setBlogFormState({ ...blogFormState, robots: e.target.value })}
                        placeholder="index, follow"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">JSON-LD Structured Data Schema (JSON only)</label>
                    <textarea
                      value={blogFormState.structuredData}
                      onChange={(e) => setBlogFormState({ ...blogFormState, structuredData: e.target.value })}
                      rows={4}
                      placeholder={`{\n  "@context": "https://schema.org",\n  "@type": "BlogPosting",\n  "headline": "${blogFormState.title || "Blog Title"}"\n}`}
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-mono leading-relaxed"
                    ></textarea>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-grey-200 pt-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Status</label>
                    <select
                      value={blogFormState.status}
                      onChange={(e) => setBlogFormState({ ...blogFormState, status: e.target.value })}
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    >
                      <option value="DRAFT">📁 Draft</option>
                      <option value="PUBLISHED">🚀 Published</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-grey-200 mt-2">
                  <button
                    type="button"
                    onClick={() => setIsBlogFormOpen(false)}
                    className="px-4 py-2 border border-grey-300 text-grey-600 text-xs font-bold rounded-lg hover:bg-grey-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-navy text-white text-xs font-bold rounded-lg hover:bg-navy/95 shadow-sm cursor-pointer"
                  >
                    💾 {editingBlog ? "Update Post" : "Publish Post"}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Search and filters */}
              <div className="bg-white p-4 rounded-xl border border-grey-200 shadow-xs flex flex-col gap-1">
                <label className="text-[9px] text-grey-600 font-bold uppercase font-sora">Search Blogs</label>
                <input
                  type="text"
                  value={blogSearch}
                  onChange={(e) => setBlogSearch(e.target.value)}
                  placeholder="Search blogs by title, category, excerpt or content..."
                  className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-medium"
                />
              </div>

              {/* Table list */}
              <div className="bg-white rounded-xl border border-grey-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-grey-50 text-grey-600 font-bold border-b border-grey-200 uppercase text-[9px] tracking-wider">
                        <th className="p-4">Status</th>
                        <th className="p-4">Title</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Created At</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-grey-150">
                      {blogsList
                        .filter((blog: any) => {
                          const query = blogSearch.toLowerCase();
                          return blog.title.toLowerCase().includes(query) ||
                            (blog.category && blog.category.toLowerCase().includes(query)) ||
                            (blog.excerpt && blog.excerpt.toLowerCase().includes(query));
                        })
                        .map((blog: any) => (
                          <tr key={blog.id} className="hover:bg-grey-50/50">
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase font-sora ${
                                blog.status === "PUBLISHED" 
                                  ? "bg-green/10 text-green" 
                                  : "bg-grey-100 text-grey-500"
                              }`}>
                                {blog.status}
                              </span>
                            </td>
                            <td className="p-4 text-left">
                              <p className="font-bold text-grey-800 leading-snug">{blog.title}</p>
                              <p className="text-[10px] text-grey-500 leading-relaxed font-medium mt-0.5 line-clamp-1">{blog.excerpt}</p>
                            </td>
                            <td className="p-4 font-semibold text-grey-600">
                              {blog.category || "General"}
                            </td>
                            <td className="p-4 text-grey-500">
                              {new Date(blog.createdAt).toLocaleDateString("en-IN", {
                                year: "numeric",
                                month: "short",
                                day: "numeric"
                              })}
                            </td>
                            <td className="p-4">
                              <div className="flex gap-2 justify-center">
                                <button
                                  onClick={() => handleEditBlog(blog)}
                                  className="p-1 text-navy hover:bg-navy/5 rounded transition-colors cursor-pointer"
                                  title="Edit Blog"
                                >
                                  ✏️
                                </button>
                                <button
                                  onClick={() => handleDeleteBlogClick(blog.id)}
                                  className="p-1 text-red hover:bg-red/5 rounded transition-colors cursor-pointer"
                                  title="Delete Blog"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      {blogsList.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-grey-400 font-semibold">
                            No blogs created yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== PAGES TAB ===== */}
      {activeTab === "pages" && (
        <div className="flex flex-col gap-6 text-left font-dm-sans">
          
          {/* Header section */}
          <div className="flex justify-between items-center flex-wrap gap-4 pb-4 border-b border-grey-200">
            <div>
              <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Dynamic Page Content Management</h2>
              <p className="text-[10px] text-grey-600 font-medium mt-0.5">
                Create and manage standalone custom informational pages, complete with advanced SEO controls.
              </p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setBulkType("pages");
                  setIsBulkOpen(true);
                }}
                className="px-4 py-2 border border-navy text-navy text-xs font-bold rounded-lg hover:bg-navy/5 cursor-pointer transition-colors"
              >
                📥 Bulk Import Pages
              </button>
              <button
                onClick={handleCreatePageOpen}
                className="px-4 py-2 bg-navy text-white text-xs font-bold rounded-lg hover:bg-navy/95 shadow-sm cursor-pointer transition-colors"
              >
                ➕ New Dynamic Page
              </button>
            </div>
          </div>

          {isPageFormOpen ? (
            <div className="bg-white border border-grey-200 rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <div className="flex justify-between items-center pb-3 border-b border-grey-200">
                <div>
                  <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">
                    {editingPage ? "Edit Dynamic Page" : "Create New Dynamic Page"}
                  </h3>
                  <p className="text-[10px] text-grey-500 font-semibold mt-0.5">
                    Specify page content and SEO configuration. Slugs are automatically computed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPageFormOpen(false)}
                  className="px-3 py-1.5 border border-grey-300 text-grey-600 rounded-lg text-xs font-bold hover:bg-grey-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={handleSavePageSubmit} className="flex flex-col gap-4">
                {/* Title */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Page Title *</label>
                  <input
                    type="text"
                    value={pageFormState.title}
                    onChange={(e) => setPageFormState({ ...pageFormState, title: e.target.value })}
                    placeholder="e.g. Code of Conduct"
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Category */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Category *</label>
                    <input
                      type="text"
                      value={pageFormState.category}
                      onChange={(e) => setPageFormState({ ...pageFormState, category: e.target.value })}
                      placeholder="e.g. Legal, Guidelines, Know More"
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                      required
                    />
                  </div>

                  {/* Featured Image URL */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Banner Image URL</label>
                    <input
                      type="text"
                      value={pageFormState.featuredImageUrl}
                      onChange={(e) => setPageFormState({ ...pageFormState, featuredImageUrl: e.target.value })}
                      placeholder="e.g. https://domain.com/banner.jpg"
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                    />
                  </div>
                </div>

                {/* Content */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Page Content (HTML/Markdown Supported) *</label>
                  <textarea
                    value={pageFormState.content}
                    onChange={(e) => setPageFormState({ ...pageFormState, content: e.target.value })}
                    rows={12}
                    placeholder="Enter the full page body content..."
                    className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-mono leading-relaxed"
                    required
                  ></textarea>
                </div>

                {/* SEO section */}
                <div className="border-t border-grey-200 pt-4 flex flex-col gap-4">
                  <h4 className="text-xs font-black font-sora text-navy uppercase tracking-tight">SEO Metadata & Structured Data</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">SEO Title</label>
                      <input
                        type="text"
                        value={pageFormState.seoTitle}
                        onChange={(e) => setPageFormState({ ...pageFormState, seoTitle: e.target.value })}
                        placeholder="Custom SEO Title (defaults to title if empty)"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Canonical URL</label>
                      <input
                        type="url"
                        value={pageFormState.canonicalUrl}
                        onChange={(e) => setPageFormState({ ...pageFormState, canonicalUrl: e.target.value })}
                        placeholder="e.g. https://bpma.org.in/conduct"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">SEO Description</label>
                      <textarea
                        value={pageFormState.seoDescription}
                        onChange={(e) => setPageFormState({ ...pageFormState, seoDescription: e.target.value })}
                        rows={2}
                        placeholder="Provide a search snippet meta description"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium leading-relaxed"
                      ></textarea>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">Robots Meta</label>
                      <input
                        type="text"
                        value={pageFormState.robots}
                        onChange={(e) => setPageFormState({ ...pageFormState, robots: e.target.value })}
                        placeholder="index, follow"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">OG Share Image URL</label>
                      <input
                        type="text"
                        value={pageFormState.ogImage}
                        onChange={(e) => setPageFormState({ ...pageFormState, ogImage: e.target.value })}
                        placeholder="Defaults to banner image if empty"
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium font-mono"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-grey-600 font-bold uppercase">JSON-LD Structured Schema (JSON only)</label>
                      <textarea
                        value={pageFormState.structuredData}
                        onChange={(e) => setPageFormState({ ...pageFormState, structuredData: e.target.value })}
                        rows={3}
                        placeholder={`{\n  "@context": "https://schema.org",\n  "@type": "WebPage",\n  "name": "${pageFormState.title || "Page Title"}"\n}`}
                        className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-mono leading-relaxed"
                      ></textarea>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-grey-200 pt-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Status</label>
                    <select
                      value={pageFormState.status}
                      onChange={(e) => setPageFormState({ ...pageFormState, status: e.target.value })}
                      className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                    >
                      <option value="DRAFT">📁 Draft (Hidden)</option>
                      <option value="PUBLISHED">🚀 Published (Active)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-grey-200 mt-2">
                  <button
                    type="button"
                    onClick={() => setIsPageFormOpen(false)}
                    className="px-4 py-2 border border-grey-300 text-grey-600 text-xs font-bold rounded-lg hover:bg-grey-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-navy text-white text-xs font-bold rounded-lg hover:bg-navy/95 shadow-sm cursor-pointer"
                  >
                    💾 {editingPage ? "Update Page" : "Publish Page"}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Search and filters */}
              <div className="bg-white p-4 rounded-xl border border-grey-200 shadow-xs flex flex-col gap-1">
                <label className="text-[9px] text-grey-600 font-bold uppercase font-sora">Search Pages</label>
                <input
                  type="text"
                  value={pageSearch}
                  onChange={(e) => setPageSearch(e.target.value)}
                  placeholder="Search pages by title, category, or slug..."
                  className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-medium"
                />
              </div>

              {/* Table list */}
              <div className="bg-white rounded-xl border border-grey-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-grey-50 text-grey-600 font-bold border-b border-grey-200 uppercase text-[9px] tracking-wider">
                        <th className="p-4">Status</th>
                        <th className="p-4">Title / Slug</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Created At</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-grey-150">
                      {pagesList
                        .filter((page: any) => {
                          const query = pageSearch.toLowerCase();
                          return page.title.toLowerCase().includes(query) ||
                            (page.slug && page.slug.toLowerCase().includes(query)) ||
                            (page.category && page.category.toLowerCase().includes(query));
                        })
                        .map((page: any) => (
                          <tr key={page.id} className="hover:bg-grey-50/50">
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase font-sora ${
                                page.isActive
                                  ? "bg-green/10 text-green" 
                                  : "bg-grey-100 text-grey-500"
                              }`}>
                                {page.isActive ? "PUBLISHED" : "DRAFT"}
                              </span>
                            </td>
                            <td className="p-4 text-left">
                              <p className="font-bold text-grey-800 leading-snug">{page.title}</p>
                              <p className="text-[10px] text-grey-500 leading-relaxed font-mono mt-0.5">/{page.slug}</p>
                            </td>
                            <td className="p-4 font-semibold text-grey-600">
                              {page.category || "General"}
                            </td>
                            <td className="p-4 text-grey-500">
                              {new Date(page.createdAt).toLocaleDateString("en-IN", {
                                year: "numeric",
                                month: "short",
                                day: "numeric"
                              })}
                            </td>
                            <td className="p-4">
                              <div className="flex gap-2 justify-center">
                                <button
                                  onClick={() => handleEditPage(page)}
                                  className="p-1 text-navy hover:bg-navy/5 rounded transition-colors cursor-pointer"
                                  title="Edit Page"
                                >
                                  ✏️
                                </button>
                                <button
                                  onClick={() => handleDeletePageClick(page.id)}
                                  className="p-1 text-red hover:bg-red/5 rounded transition-colors cursor-pointer"
                                  title="Delete Page"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      {pagesList.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-grey-400 font-semibold">
                            No dynamic pages created yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== SEND EMAIL TAB ===== */}
      {activeTab === "send-email" && (
        <div className="flex flex-col gap-6 text-left font-dm-sans">
          {/* Header */}
          <div className="pb-4 border-b border-grey-200">
            <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Custom Email Broadcasts</h2>
            <p className="text-[10px] text-grey-600 font-medium mt-0.5">
              Send customized emails to registered members, affiliate partners, or select individuals. All emails are wrapped in the official BPMA template.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Form Column */}
            <form onSubmit={handleSendCustomEmailSubmit} className="lg:col-span-7 bg-white p-6 rounded-xl border border-grey-200 shadow-sm flex flex-col gap-5">
              
              {/* Recipient Group Selection */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase tracking-wider font-sora">Recipient Target Group</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-1">
                  {[
                    { id: "partners", label: "Affiliate Partners" },
                    { id: "members", label: "All Members" },
                    { id: "all", label: "Everyone" },
                    { id: "individual", label: "Specific People" }
                  ].map((grp) => (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => {
                        setEmailRecipientGroup(grp.id as any);
                        setEmailResult(null);
                      }}
                      className={`px-3 py-2 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                        emailRecipientGroup === grp.id
                          ? "bg-navy border-navy text-white shadow-xs"
                          : "bg-white border-grey-300 text-grey-700 hover:bg-grey-50"
                      }`}
                    >
                      {grp.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Individual Recipients Selection List if "individual" selected */}
              {emailRecipientGroup === "individual" && (
                <div className="flex flex-col gap-2 bg-grey-50 p-4 rounded-lg border border-grey-200">
                  <div className="flex justify-between items-center">
                    <label className="text-[9px] text-grey-600 font-bold uppercase font-sora">Select Specific Recipients *</label>
                    <span className="text-[9px] font-black text-navy">{selectedIndividualEmails.length} Selected</span>
                  </div>

                  {/* Search box to filter users/partners */}
                  <input
                    type="text"
                    value={emailSearchQuery}
                    onChange={(e) => setEmailSearchQuery(e.target.value)}
                    placeholder="Search by name, email or organization name..."
                    className="px-3 py-1.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  />

                  {/* Scrollable list */}
                  <div className="max-h-40 overflow-y-auto border border-grey-200 rounded-lg bg-white divide-y divide-grey-100 flex flex-col">
                    {(() => {
                      const allPossibleRecipients = [
                        ...users.filter(u => u.role !== "admin").map(u => ({ email: u.email, name: u.name, desc: "Member" })),
                        ...partners.map(p => ({ email: p.user?.email || p.email, name: p.organizationName, desc: "Partner" }))
                      ].filter((item, index, self) => 
                        item.email && item.email !== "—" && self.findIndex(t => t.email === item.email) === index
                      );

                      const filtered = allPossibleRecipients.filter(item => {
                        if (!emailSearchQuery) return true;
                        const q = emailSearchQuery.toLowerCase();
                        return (
                          item.name?.toLowerCase().includes(q) ||
                          item.email?.toLowerCase().includes(q) ||
                          item.desc?.toLowerCase().includes(q)
                        );
                      });

                      if (filtered.length === 0) {
                        return <span className="p-3 text-center text-[10px] text-grey-400 font-semibold uppercase">No match found</span>;
                      }

                      return filtered.map(item => {
                        const isChecked = selectedIndividualEmails.includes(item.email);
                        return (
                          <label key={item.email} className="flex items-center gap-3 px-3 py-2 hover:bg-grey-50 cursor-pointer text-xs select-none">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setSelectedIndividualEmails(prev => prev.filter(e => e !== item.email));
                                } else {
                                  setSelectedIndividualEmails(prev => [...prev, item.email]);
                                }
                              }}
                              className="rounded border-grey-300 text-navy focus:ring-navy"
                            />
                            <div className="flex flex-col text-left">
                              <span className="font-bold text-grey-800 leading-tight">{item.name}</span>
                              <span className="text-[9px] text-grey-500 font-medium">{item.email} • <span className="font-black uppercase text-navy">{item.desc}</span></span>
                            </div>
                          </label>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}

              {/* Quick Message Templates */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase tracking-wider font-sora">Quick Templates (Click to apply)</label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {[
                    {
                      name: "📢 General Circular Notice",
                      subject: "Official Notice: Important BPMA Regulatory Update",
                      body: "Dear Member / Partner,<br/><br/>Please review the official regulatory notice attached to this email or download it directly from the BPMA News portal.<br/><br/>This is an important update regarding direct registrations and DigiLocker credential synchronization guidelines.<br/><br/>Best Regards,<br/>Bhartiye Physiotherapy Medical Association"
                    },
                    {
                      name: "⚠️ Document Verification Call",
                      subject: "Urgent: Pending Document Verification Required",
                      body: "Dear Practitioner,<br/><br/>Your BPMA membership application status is currently flagged for pending verification.<br/><br/>Please log in to your dashboard and verify that all uploaded documents (specifically your notary affidavit and roll number credentials) are correct and legible.<br/><br/>Failure to resolve this within 5 working days may delay certificate issuance.<br/><br/>Best Regards,<br/>BPMA Verification Desk"
                    },
                    {
                      name: "🎉 Congratulations Announcement",
                      subject: "Congratulations: BPMA Membership Verified & Activated",
                      body: "Dear Doctor / Associate,<br/><br/>We are delighted to inform you that your official BPMA membership application has been approved and activated.<br/><br/>You can now log in to the portal to view your digital certificate, credentials ledger, and register for upcoming exams.<br/><br/>Thank you for joining the national movement.<br/><br/>Warm Regards,<br/>Bhartiye Physiotherapy Medical Association"
                    }
                  ].map((tmpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setEmailSubject(tmpl.subject);
                        setEmailBodyContent(tmpl.body);
                        setEmailHindiFooter("यह भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन द्वारा भेजा गया एक महत्वपूर्ण आधिकारिक ईमेल है।");
                        setEmailResult(null);
                      }}
                      className="px-2.5 py-1.5 text-[9px] font-bold rounded bg-grey-100 text-grey-700 hover:bg-grey-200 border border-grey-300 transition-colors cursor-pointer"
                    >
                      {tmpl.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase tracking-wider font-sora">Email Subject *</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Enter email subject line..."
                  className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  required
                />
              </div>

              {/* Body Content */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase tracking-wider font-sora">Email Message Body (HTML Supported) *</label>
                <textarea
                  value={emailBodyContent}
                  onChange={(e) => setEmailBodyContent(e.target.value)}
                  rows={8}
                  placeholder="Enter email message body text or HTML..."
                  className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-mono leading-relaxed"
                  required
                ></textarea>
              </div>

              {/* Hindi Translation/Footer */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase tracking-wider font-sora">Hindi Disclaimer / Footer Text (Optional)</label>
                <input
                  type="text"
                  value={emailHindiFooter}
                  onChange={(e) => setEmailHindiFooter(e.target.value)}
                  placeholder="e.g. यह भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन द्वारा भेजा गया एक आधिकारिक ईमेल है।"
                  className="px-3 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                />
              </div>

              {/* Sending status / result feedback banner */}
              {emailResult && (
                <div className={`p-4 rounded-lg border text-xs font-semibold ${
                  emailResult.success 
                    ? "bg-green/5 border-green/30 text-green" 
                    : "bg-red/5 border-red/30 text-red"
                }`}>
                  {emailResult.success ? (
                    <div>
                      <p className="font-bold text-sm">Broadcast Completed Successfully!</p>
                      <p className="mt-1 font-medium text-[11px]">
                        ✅ Sent successfully to {emailResult.successCount} recipient(s). 
                        {emailResult.failCount > 0 && ` ❌ Failed for ${emailResult.failCount} recipient(s).`}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-bold text-sm">Failed to Send Broadcast</p>
                      <p className="mt-1 font-medium text-[11px]">{emailResult.error}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSendingEmail}
                className="w-full py-3 bg-navy text-white text-xs font-black font-sora uppercase tracking-wider rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSendingEmail ? (
                  <span>Sending Custom Email...</span>
                ) : (
                  <>
                    <span>🚀 Send Custom Email Broadcast</span>
                  </>
                )}
              </button>
            </form>

            {/* Preview Column */}
            <div className="lg:col-span-5 bg-grey-50 p-6 rounded-xl border border-grey-200 shadow-xs flex flex-col gap-4 self-start sticky top-24">
              <h3 className="text-xs font-black font-sora text-navy uppercase tracking-wider">Live Broadcast Preview</h3>
              <p className="text-[9px] text-grey-500 font-semibold uppercase leading-snug">
                This preview shows how recipients will view your email wrapped in the official BPMA communication layout.
              </p>

              {/* Preview Box Container */}
              <div className="border border-grey-200 rounded-lg bg-white overflow-hidden shadow-xs text-left max-h-[480px] overflow-y-auto">
                
                {/* Mock Template Header */}
                <div className="bg-[#0F2B5C] py-4 px-5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0">
                    <span className="text-xs">🇮🇳</span>
                  </div>
                  <div>
                    <h4 className="text-[11px] font-black font-sora text-white uppercase leading-tight tracking-wider">BPMA</h4>
                    <p className="text-[7px] text-slate-300 font-bold uppercase tracking-widest mt-0.5">National Membership Portal</p>
                  </div>
                </div>

                {/* Email Subject line mock */}
                <div className="px-5 py-3 border-b border-grey-100 bg-grey-50">
                  <span className="text-[8px] font-bold text-grey-400 uppercase tracking-widest block">Subject</span>
                  <span className="text-xs font-bold text-grey-800 block mt-0.5 leading-snug break-words select-all">
                    {emailSubject || "(Subject Line Placeholder)"}
                  </span>
                </div>

                {/* Mock Template Body */}
                <div className="p-6">
                  {/* HTML Content Render */}
                  <div 
                    className="text-xs text-grey-800 font-medium leading-relaxed break-words"
                    dangerouslySetInnerHTML={{ 
                      __html: emailBodyContent 
                        ? emailBodyContent.replace(/\n/g, "<br/>") 
                        : "<i>Use the text editor on the left to write your custom email body content. You can write plain text or rich HTML formatting.</i>"
                    }}
                  />

                  {/* Hindi Disclaimer */}
                  <div className="mt-8 pt-4 border-t border-dashed border-grey-200">
                    <p className="text-[10px] text-grey-500 font-semibold leading-relaxed italic select-all">
                      {emailHindiFooter || "यह भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन (BPMA) की ओर से भेजा गया एक आधिकारिक संचार है।"}
                    </p>
                  </div>
                </div>

                {/* Mock Template Footer */}
                <div className="bg-grey-50 py-4 px-6 border-t border-grey-150 text-center flex flex-col gap-1">
                  <span className="text-[8px] font-black text-grey-400 uppercase tracking-widest">Official Support channels</span>
                  <span className="text-[9px] font-bold text-navy">info@bpma.org.in  •  +91 9990794361</span>
                  <span className="text-[8px] text-grey-400 font-medium mt-1">© 2026 Bhartiye Physiotherapy Medical Association. All rights reserved.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Upload Modal */}
      <BulkUploadModal
        isOpen={isBulkOpen}
        onClose={() => setIsBulkOpen(false)}
        entityType={bulkType}
        onImportSuccess={() => {
          setIsBulkOpen(false);
          if (bulkType === "blogs") {
            fetchBlogs();
          } else {
            fetchPages();
          }
          router.refresh();
        }}
      />

      </div>

      {/* Change Password Modal Overlay */}
      {passwordChangeUser && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 border border-grey-200 shadow-2xl flex flex-col gap-4">
            <h3 className="text-base font-black font-sora text-navy uppercase tracking-tight">
              Reset Password for {passwordChangeUser.name}
            </h3>
            <p className="text-xs text-grey-500 font-semibold uppercase tracking-wider">
              Updating account: <span className="font-bold text-navy select-all">{passwordChangeUser.email}</span>
            </p>
            <form onSubmit={handleUserPasswordResetSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase">New Password</label>
                <input
                  type="text"
                  value={newPasswordForUser}
                  onChange={(e) => setNewPasswordForUser(e.target.value)}
                  placeholder="Enter new password (min 6 chars)"
                  className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  required
                />
              </div>
              <div className="flex justify-end gap-2.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => { setPasswordChangeUser(null); setNewPasswordForUser(""); }}
                  className="px-4 py-2 border border-grey-300 text-grey-600 rounded-lg hover:bg-grey-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 bg-navy text-white rounded-lg hover:bg-navy/95 cursor-pointer disabled:opacity-50"
                >
                  {isPending ? "Updating..." : "Confirm Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. Delete Member Confirmation Modal */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border-t-4 border-t-red shadow-2xl flex flex-col gap-4 text-left font-dm-sans">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red/10 text-red flex items-center justify-center text-xl shrink-0 font-bold">
                ⚠️
              </div>
              <div>
                <h3 className="text-base font-black font-sora text-grey-900 uppercase tracking-tight">
                  Confirm Account Deletion
                </h3>
                <p className="text-[10px] text-grey-500 font-bold uppercase tracking-wider">
                  Permanent removal of member record
                </p>
              </div>
            </div>

            <div className="bg-red/5 border border-red/20 p-4 rounded-xl flex flex-col gap-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-grey-500 font-bold">Member Name:</span>
                <span className="font-bold text-grey-900">{deleteConfirmUser.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-grey-500 font-bold">Email:</span>
                <span className="font-mono text-grey-800">{deleteConfirmUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-grey-500 font-bold">Mobile:</span>
                <span className="font-mono text-grey-800">{deleteConfirmUser.mobile}</span>
              </div>
            </div>

            <p className="text-xs text-grey-600 font-medium leading-relaxed">
              Are you sure you want to completely delete member <strong>{deleteConfirmUser.name}</strong>? This action will permanently remove their profile, application, payments, and generated certificates from the database. <strong>This action CANNOT be undone.</strong>
            </p>

            <div className="flex justify-end gap-3 pt-2 text-xs font-bold font-sora">
              <button
                type="button"
                onClick={() => setDeleteConfirmUser(null)}
                disabled={isDeletingUser}
                className="px-4 py-2.5 border border-grey-300 text-grey-700 rounded-xl hover:bg-grey-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteMemberConfirm}
                disabled={isDeletingUser}
                className="px-5 py-2.5 bg-red text-white rounded-xl hover:bg-red/90 transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center gap-1.5"
              >
                {isDeletingUser ? "Deleting Account..." : "🗑️ Delete Account Completely"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Edit Member Details & Certificate Regeneration Modal */}
      {editingMemberUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 md:p-8 border border-grey-200 shadow-2xl flex flex-col gap-6 text-left font-dm-sans my-8 max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-start border-b border-grey-200 pb-4">
              <div>
                <span className="text-[10px] font-bold bg-teal/10 text-teal px-2.5 py-0.5 rounded uppercase tracking-wider">
                  Admin Member Editor
                </span>
                <h3 className="text-lg font-black font-sora text-navy uppercase tracking-tight mt-1">
                  Edit Details & Regenerate Certificates for {editingMemberUser.name}
                </h3>
                <p className="text-xs text-grey-500 font-medium mt-0.5">
                  Modifying member details automatically recalculates specialization and updates all certificates & QR codes.
                </p>
              </div>
              <button
                onClick={() => setEditingMemberUser(null)}
                className="text-grey-400 hover:text-grey-700 text-2xl font-bold p-1 leading-none"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveEditMember} className="flex flex-col gap-6">
              
              {/* Section 1: Personal Details */}
              <div className="flex flex-col gap-3">
                <h4 className="text-xs font-black font-sora text-navy uppercase tracking-wider border-b border-grey-100 pb-1">
                  1. Personal Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Full Name (As on Certificate) *</label>
                    <input
                      type="text"
                      value={editFormData.fullName}
                      onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-semibold text-grey-800"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Father / Husband Name</label>
                    <input
                      type="text"
                      value={editFormData.fatherName}
                      onChange={(e) => setEditFormData({ ...editFormData, fatherName: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-medium text-grey-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Date of Birth</label>
                    <input
                      type="date"
                      value={editFormData.dateOfBirth}
                      onChange={(e) => setEditFormData({ ...editFormData, dateOfBirth: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-medium text-grey-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Gender</label>
                    <select
                      value={editFormData.gender}
                      onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-medium text-grey-800"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Email Address (Login ID) *</label>
                    <input
                      type="email"
                      value={editFormData.email}
                      onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-semibold text-grey-800"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Mobile Number *</label>
                    <input
                      type="text"
                      value={editFormData.mobile}
                      onChange={(e) => setEditFormData({ ...editFormData, mobile: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-semibold text-grey-800 font-mono"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Address */}
              <div className="flex flex-col gap-3">
                <h4 className="text-xs font-black font-sora text-navy uppercase tracking-wider border-b border-grey-100 pb-1">
                  2. Residential Address
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2 flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Street Address</label>
                    <input
                      type="text"
                      value={editFormData.address}
                      onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-medium text-grey-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">City</label>
                    <input
                      type="text"
                      value={editFormData.city}
                      onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-medium text-grey-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">State & Pincode</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="State"
                        value={editFormData.state}
                        onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                        className="w-1/2 px-3 py-2 text-xs border border-grey-300 rounded-lg font-medium text-grey-800"
                      />
                      <input
                        type="text"
                        placeholder="Pincode"
                        value={editFormData.pincode}
                        onChange={(e) => setEditFormData({ ...editFormData, pincode: e.target.value })}
                        className="w-1/2 px-3 py-2 text-xs border border-grey-300 rounded-lg font-mono text-grey-800"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Academic & Membership */}
              <div className="flex flex-col gap-3">
                <h4 className="text-xs font-black font-sora text-navy uppercase tracking-wider border-b border-grey-100 pb-1">
                  3. Academic Degree & Membership Credentials
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Qualification / Course *</label>
                    <select
                      value={resolveCourseCode(editFormData.qualification)}
                      onChange={(e) => setEditFormData({ ...editFormData, qualification: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-semibold text-grey-800 bg-white"
                      required
                    >
                      {categories.map((cat) => (
                        <optgroup key={cat.name} label={cat.name}>
                          {cat.specializations.map((spec) => (
                            <Fragment key={spec.name}>
                              {spec.options.map((opt) => (
                                <option key={`${opt.code}-${spec.name}-${opt.name}`} value={opt.code}>
                                  {opt.code} — {opt.name} ({spec.name})
                                </option>
                              ))}
                            </Fragment>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">University / Board</label>
                    <input
                      type="text"
                      value={editFormData.university}
                      onChange={(e) => setEditFormData({ ...editFormData, university: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-medium text-grey-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Year of Passing</label>
                    <input
                      type="number"
                      value={editFormData.yearOfPassing}
                      onChange={(e) => setEditFormData({ ...editFormData, yearOfPassing: Number(e.target.value) })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-mono text-grey-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Roll Number / Reg No</label>
                    <input
                      type="text"
                      value={editFormData.rollNumber}
                      onChange={(e) => setEditFormData({ ...editFormData, rollNumber: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-mono text-grey-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] text-grey-600 font-bold uppercase">Membership Reg Number</label>
                    <input
                      type="text"
                      value={editFormData.membershipNumber}
                      onChange={(e) => setEditFormData({ ...editFormData, membershipNumber: e.target.value })}
                      className="px-3 py-2 text-xs border border-grey-300 rounded-lg font-mono font-bold text-navy"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Document Updates (Optional) */}
              <div className="flex flex-col gap-3">
                <h4 className="text-xs font-black font-sora text-navy uppercase tracking-wider border-b border-grey-100 pb-1">
                  4. Member Document Files (Optional Re-upload)
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: "1. Passport Photo", key: "photoUrl" },
                    { label: "2. Qualification Degree", key: "degreeUrl" },
                    { label: "3. Final Marksheet", key: "marksheetUrl" },
                    { label: "4. 10th Marksheet", key: "marksheet10Url" },
                    { label: "5. 12th Marksheet", key: "marksheet12Url" },
                    { label: "6. Aadhaar Front", key: "idProofUrl" },
                    { label: "7. Aadhaar Back", key: "aadhaarBackUrl" },
                    { label: "8. Additional Cert", key: "otherDoc1Url" }
                  ].map((doc) => {
                    const currentVal = (editFormData as any)[doc.key];
                    return (
                      <div key={doc.key} className="bg-grey-50 border border-grey-200 rounded-lg p-2.5 flex flex-col gap-1.5">
                        <label className="text-[9px] text-grey-700 font-bold uppercase">{doc.label}</label>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => handleEditFileChange(e, doc.key)}
                          className="text-[9px] text-grey-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[9px] file:font-bold file:bg-navy/10 file:text-navy cursor-pointer"
                        />
                        {currentVal && (
                          <span className="text-[8px] text-green font-bold flex items-center gap-1 mt-0.5">
                            ✓ Document Attached
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Feedback messages */}
              {editMemberError && (
                <div className="p-3 bg-red/10 border border-red/20 text-red text-xs font-bold rounded-lg">
                  ❌ {editMemberError}
                </div>
              )}
              {editMemberSuccess && (
                <div className="p-3 bg-green/10 border border-green/20 text-green text-xs font-bold rounded-lg">
                  {editMemberSuccess}
                </div>
              )}

              {/* Form Buttons */}
              <div className="flex justify-end gap-3 border-t border-grey-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingMemberUser(null)}
                  className="px-5 py-2.5 border border-grey-300 text-grey-700 rounded-xl text-xs font-bold font-sora hover:bg-grey-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingMember}
                  className="px-6 py-2.5 bg-navy text-white rounded-xl text-xs font-black font-sora uppercase tracking-wider hover:bg-navy/95 transition-all shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isUpdatingMember ? "Updating & Regenerating..." : "💾 Save & Regenerate Certificates"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 3. Show Member Certificates & Credentials Modal */}
      {viewingCertificatesUser && (() => {
        const app = allApplications.find((a) => a.userId === viewingCertificatesUser.id);
        const memberName = app?.fullName || viewingCertificatesUser.name;
        const regNo = app?.membershipNumber || app?.refId || viewingCertificatesUser.refId;
        const refId = app?.refId || viewingCertificatesUser.refId;
        const qual = app?.qualification || "BPT";
        const spec = app?.specialization || "Physiotherapist";
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`https://bpma.org.in/verify/${regNo}`)}`;
        const issueDateStr = app?.issueDate ? new Date(app.issueDate).toLocaleDateString("en-IN") : new Date().toLocaleDateString("en-IN");
        const expiryDateStr = app?.expiryDate ? new Date(app.expiryDate).toLocaleDateString("en-IN") : "2031-12-31";

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-4xl w-full p-6 md:p-8 border border-grey-200 shadow-2xl flex flex-col gap-6 text-left font-dm-sans my-8 max-h-[90vh] overflow-y-auto">
              
              {/* Modal Header */}
              <div className="flex justify-between items-start border-b border-grey-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-navy text-gold font-black text-base flex items-center justify-center border-2 border-gold shrink-0">
                    {memberName.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold bg-navy/10 text-navy px-2.5 py-0.5 rounded uppercase tracking-wider">
                      Member Certificates & Credentials Ledger
                    </span>
                    <h3 className="text-lg font-black font-sora text-navy uppercase tracking-tight mt-0.5">
                      {memberName}
                    </h3>
                    <p className="text-xs text-grey-500 font-semibold uppercase tracking-wider">
                      Reg No: <span className="text-navy font-bold">{regNo}</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setViewingCertificatesUser(null)}
                  className="text-grey-400 hover:text-grey-700 text-2xl font-bold p-1 leading-none"
                >
                  ×
                </button>
              </div>

              {/* Overview & Live QR Code Box */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-grey-50 p-5 rounded-2xl border border-grey-200">
                <div className="md:col-span-2 flex flex-col gap-2 text-xs">
                  <h4 className="text-[11px] font-black font-sora text-navy uppercase tracking-wider">Member Details Overview</h4>
                  <div className="grid grid-cols-2 gap-y-1.5 font-semibold text-grey-700">
                    <div><span className="text-grey-400">Course / Degree:</span> {qual}</div>
                    <div><span className="text-grey-400">Specialization:</span> {spec}</div>
                    <div><span className="text-grey-400">University:</span> {app?.university || "—"}</div>
                    <div><span className="text-grey-400">Year of Passing:</span> {app?.yearOfPassing || "—"}</div>
                    <div><span className="text-grey-400">Validity Period:</span> {issueDateStr} - {expiryDateStr}</div>
                    <div><span className="text-grey-400">Status:</span> <span className="text-green font-bold">{app?.status || "APPROVED"}</span></div>
                  </div>
                </div>

                {/* Live QR Code Box */}
                <div className="bg-white p-4 rounded-xl border border-grey-200 shadow-xs flex flex-col items-center justify-center text-center gap-2">
                  <img
                    src={qrCodeUrl}
                    alt="Member Verification QR Code"
                    className="w-24 h-24 border border-grey-200 p-1 rounded-lg bg-white"
                  />
                  <span className="text-[9px] font-black text-navy uppercase tracking-wider">Official Verification QR</span>
                  <span className="text-[8px] text-grey-400 font-bold uppercase">Scannable Verification Badge</span>
                </div>
              </div>

              {/* Certificates Section */}
              <div className="flex flex-col gap-4">
                <h4 className="text-xs font-black font-sora text-navy uppercase tracking-wider border-b border-grey-200 pb-2">
                  📜 Generated Certificates & Credentials
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Certificate 1: Official Membership Certificate */}
                  <div className="border border-gold/40 rounded-xl p-5 bg-gradient-to-b from-amber-50/50 to-white shadow-xs flex flex-col gap-4 relative">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-gold-800 bg-gold/20 px-2.5 py-0.5 rounded uppercase">
                        Certificate 1
                      </span>
                      <span className="text-[10px] text-grey-500 font-mono font-bold">Reg: #{regNo}</span>
                    </div>

                    {/* Certificate Mini Preview Box */}
                    <div className="border-2 border-gold p-4 rounded-lg bg-white text-center flex flex-col items-center gap-2 shadow-inner">
                      <span className="text-xs font-black font-sora text-navy tracking-widest uppercase">
                        BHARTIYE PHYSIOTHERAPY MEDICAL ASSOCIATION
                      </span>
                      <div className="w-8 h-8 rounded-full border border-gold bg-gold/10 flex items-center justify-center text-xs">
                        📜
                      </div>
                      <span className="text-[10px] font-bold text-grey-600 uppercase">National Membership Certificate</span>
                      <span className="text-xs font-black font-sora text-navy border-b border-gold/50 pb-1">
                        {formatNameWithDegreeRules(memberName, qual)}
                      </span>
                      <p className="text-[9px] text-grey-600 leading-tight">
                        Has been registered as a certified practitioner in <strong>{qual}</strong> ({spec}) under BPMA.
                      </p>
                      <div className="flex justify-between w-full text-[8px] font-bold text-grey-500 mt-1">
                        <span>Issued: {issueDateStr}</span>
                        <span>Valid Until: {expiryDateStr}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => window.open(`/dashboard/certificate?userId=${viewingCertificatesUser.id}`, '_blank')}
                        className="w-full py-2 bg-navy text-white text-[10px] font-bold rounded-lg hover:bg-navy/90 text-center cursor-pointer transition-all shadow-xs"
                      >
                        🖨️ View Full Certificate
                      </button>
                    </div>
                  </div>

                  {/* Certificate 2: Practitioner Identity Card */}
                  <div className="border border-grey-200 rounded-xl p-5 bg-grey-50 shadow-xs flex flex-col gap-4">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-navy bg-navy/10 px-2.5 py-0.5 rounded uppercase">
                        Credential 2
                      </span>
                      <span className="text-[10px] text-grey-500 font-mono font-bold">Member ID Card</span>
                    </div>

                    {/* ID Card Mini Preview Box */}
                    <div className="border border-navy/30 rounded-lg bg-white overflow-hidden shadow-xs">
                      <div className="bg-navy py-2 px-3 text-white text-[9px] font-black font-sora uppercase flex justify-between items-center">
                        <span>BPMA MEMBER ID</span>
                        <span className="text-[7px] text-gold">VERIFIED</span>
                      </div>
                      <div className="p-3 flex items-center gap-3">
                        <div className="w-12 h-14 bg-grey-100 border border-grey-300 rounded flex items-center justify-center text-xl shrink-0 overflow-hidden">
                          {app?.photoUrl ? (
                            <img src={app.photoUrl} alt="Photo" className="w-full h-full object-cover" />
                          ) : (
                            "👤"
                          )}
                        </div>
                        <div className="flex flex-col gap-0.5 text-[9px]">
                          <span className="font-black font-sora text-navy uppercase">{formatNameWithDegreeRules(memberName, qual)}</span>
                          <span className="font-bold text-grey-700">{qual}</span>
                          <span className="font-mono text-grey-500 text-[8px]">Reg: #{regNo}</span>
                          <span className="text-[8px] text-green font-bold">Active Member</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => window.open(`/dashboard/id-card?userId=${viewingCertificatesUser.id}`, '_blank')}
                      className="w-full py-2 bg-navy text-white text-[10px] font-bold rounded-lg hover:bg-navy/90 text-center cursor-pointer transition-all shadow-xs"
                    >
                      💳 View Practitioner ID Card
                    </button>
                  </div>

                </div>
              </div>

              {/* Uploaded Document Vault */}
              <div className="flex flex-col gap-3 border-t border-grey-200 pt-4">
                <h4 className="text-xs font-black font-sora text-navy uppercase tracking-wider">
                  📂 Verification Documents Vault
                </h4>
                {!app ? (
                  <div className="p-3 bg-red/10 border-l-4 border-red text-xs text-red font-semibold rounded-r-lg flex items-center gap-2">
                    <span>⚠️</span>
                    <div>
                      <span className="font-bold">No application record found:</span> This user has not initialized their application draft yet.
                    </div>
                  </div>
                ) : app.status === "DRAFT" ? (
                  <div className="p-3 bg-amber-50 border-l-4 border-amber-500 text-xs text-amber-800 font-semibold rounded-r-lg flex items-center gap-2">
                    <span>ℹ️</span>
                    <div>
                      <span className="font-bold">Expected Draft State:</span> This application is currently in <span className="underline font-black">DRAFT</span> status. Documents are only submitted and stored when the user completes the final step of the form.
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-teal-50/50 border-l-4 border-teal text-xs text-teal-800 font-semibold rounded-r-lg flex items-center gap-2">
                    <span>✅</span>
                    <div>
                      <span className="font-bold">Application Submitted:</span> User is in <span className="underline font-black">{app.status}</span> status. Uploaded files are listed below.
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: "Passport Photo", url: app?.photoUrl, icon: "📸" },
                    { label: "Degree Certificate", url: app?.degreeUrl, icon: "🎓" },
                    { label: "Degree Marksheet", url: app?.marksheetUrl, icon: "📊" },
                    { label: "10th Marksheet", url: app?.marksheet10Url, icon: "📄" },
                    { label: "12th Marksheet", url: app?.marksheet12Url, icon: "📄" },
                    { label: "Aadhaar Front", url: app?.idProofUrl, icon: "🆔" },
                    { label: "Aadhaar Back", url: app?.aadhaarBackUrl, icon: "🆔" },
                    { label: "Signed Notary", url: app?.uploadedNotaryUrl, icon: "⚖️" }
                  ].map((doc, idx) => (
                    <div key={idx} className="bg-grey-50 border border-grey-200 rounded-xl p-3 flex flex-col items-center justify-between text-center gap-2">
                      <span className="text-xl">{doc.icon}</span>
                      <span className="text-[10px] font-bold text-grey-800 leading-snug">{doc.label}</span>
                      {doc.url ? (
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-1 bg-teal/10 text-teal hover:bg-teal/20 text-[9px] font-bold rounded transition-colors text-center"
                        >
                          👁️ View File
                        </a>
                      ) : (
                        <span className="text-[8px] text-grey-400 font-bold uppercase">Not Uploaded</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end border-t border-grey-200 pt-4">
                <button
                  onClick={() => setViewingCertificatesUser(null)}
                  className="px-6 py-2 bg-navy text-white text-xs font-bold font-sora rounded-xl hover:bg-navy/90 cursor-pointer"
                >
                  Close Viewer
                </button>
              </div>

            </div>
          </div>
        );
      })()}

    </div>
  );
}
