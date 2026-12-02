"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerStep1Action, registerStep2Action, registerStep3Action, getCoursePricesAction, getCoursesAction, type CourseEntry } from "@/app/actions";
import { categories as staticCategories } from "@/lib/courses";

// Helper: build Category > Specialization > Course hierarchy from a flat list
function buildCategories(courses: CourseEntry[]) {
  const catMap = new Map<string, Map<string, { code: string; name: string }[]>>();
  courses.forEach(c => {
    if (!catMap.has(c.category)) catMap.set(c.category, new Map());
    const specMap = catMap.get(c.category)!;
    if (!specMap.has(c.specialization)) specMap.set(c.specialization, []);
    specMap.get(c.specialization)!.push({ code: c.code, name: c.name });
  });
  return Array.from(catMap.entries()).map(([catName, specs]) => ({
    name: catName,
    specializations: Array.from(specs.entries()).map(([specName, opts]) => ({
      name: specName,
      options: opts
    }))
  }));
}

interface UploadedFiles {
  photo: string;
  marksheetLast: string;
  marksheet10: string;
  marksheet12: string;
  aadhaarFront: string;
  aadhaarBack: string;
  otherDoc1?: string;
  otherDoc2?: string;
}

interface UploadNames {
  photo: string;
  marksheetLast: string;
  marksheet10: string;
  marksheet12: string;
  aadhaarFront: string;
  aadhaarBack: string;
  otherDoc1: string;
  otherDoc2: string;
}

export default function RegisterClient() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState("");

  // Step 1 States
  const [name, setName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [nameRefCode, setNameRefCode] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(staticCategories[0].name);
  const [selectedSpecName, setSelectedSpecName] = useState(staticCategories[0].specializations[0].name);
  const [qualification, setQualification] = useState("BPT");
  const [university, setUniversity] = useState("");
  const [isDev, setIsDev] = useState(false);
  const [dbPrices, setDbPrices] = useState<Record<string, number>>({});
  const [categories, setCategories] = useState(() => staticCategories);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsDev(window.location.search.includes("dev=true"));
    }
    // Load live prices from DB
    getCoursePricesAction().then(p => { if (p) setDbPrices(p); }).catch(() => {});
    // Load dynamic course list from DB (falls back to static if not set)
    getCoursesAction().then(list => {
      if (list && list.length > 0) {
        const built = buildCategories(list);
        setCategories(built);
        // Sync dropdown defaults to first course in new list
        if (built.length > 0) {
          const firstCat = built[0];
          setSelectedCategory(firstCat.name);
          if (firstCat.specializations.length > 0) {
            const firstSpec = firstCat.specializations[0];
            setSelectedSpecName(firstSpec.name);
            if (firstSpec.options.length > 0) {
              setQualification(firstSpec.options[0].code);
            }
          }
        }
      }
    }).catch(() => {});
  }, []);

  // Step 2 States (Base64)
  const [files, setFiles] = useState<Partial<UploadedFiles>>({});
  const [fileNames, setFileNames] = useState<Partial<UploadNames>>({});

  // Determine course price — uses DB-saved price first, falls back to prefix rule
  const getCoursePrice = (qual: string): number => {
    const q = (qual || "").toUpperCase().trim();
    if (dbPrices[q] !== undefined) return Number(dbPrices[q]);
    if (dbPrices[qual] !== undefined) return Number(dbPrices[qual]);
    if (q === "MPT" || q === "MOT" || q === "PHD" || q.startsWith("M")) return 12500;
    if (q === "CPT" || q === "PTA" || q.startsWith("C")) return 6500;
    if (q.startsWith("D")) return 8500;
    if (q.startsWith("B") || q.includes("BACHELOR") || q.includes("VOCATIONAL") || q.includes("B.VOC")) return 9750;
    return 9750;
  };

  const handleCategoryChange = (categoryName: string) => {
    setSelectedCategory(categoryName);
    const cat = categories.find(c => c.name === categoryName);
    if (cat && cat.specializations.length > 0) {
      const spec = cat.specializations[0];
      setSelectedSpecName(spec.name);
      if (spec.options.length > 0) {
        setQualification(spec.options[0].code);
      }
    }
  };

  const handleSpecChange = (specName: string) => {
    setSelectedSpecName(specName);
    const cat = categories.find(c => c.name === selectedCategory);
    if (cat) {
      const spec = cat.specializations.find(s => s.name === specName);
      if (spec && spec.options.length > 0) {
        setQualification(spec.options[0].code);
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, key: keyof UploadedFiles) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be less than 5MB");
      return;
    }

    setFileNames((prev) => ({ ...prev, [key]: file.name }));

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
            setFiles((prev) => ({ ...prev, [key]: compressedBase64 }));
          } else {
            setFiles((prev) => ({ ...prev, [key]: event.target?.result as string }));
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFiles((prev) => ({ ...prev, [key]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name || !fatherName || !dateOfBirth || !mobile || !email || !address || !qualification || !university) {
      setErrorMsg("Please fill in all required fields.");
      return;
    }

    if (mobile.length < 10) {
      setErrorMsg("Please enter a valid mobile number.");
      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          name,
          fatherName,
          dateOfBirth,
          mobile,
          email,
          address,
          nameRefCode,
          qualification,
          specialization: selectedSpecName,
          university,
        };

        const result = await registerStep1Action(payload);
        if (result.success) {
          setStep(2);
        }
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to save membership details. Please try again.");
      }
    });
  };

  const handleStep2Next = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const requiredDocs: (keyof UploadedFiles)[] = [
      "photo",
      "marksheetLast",
      "marksheet10",
      "marksheet12",
      "aadhaarFront",
      "aadhaarBack",
    ];

    const isDevMode = typeof window !== "undefined" && window.location.search.includes("dev=true");
    if (isDevMode) {
      const dummyBase64 = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
      const updatedFiles = { ...files };
      requiredDocs.forEach((doc) => {
        if (!updatedFiles[doc]) {
          updatedFiles[doc] = dummyBase64;
        }
      });
      setFiles(updatedFiles);

      startTransition(async () => {
        try {
          const payload = {
            photo: updatedFiles.photo!,
            marksheetLast: updatedFiles.marksheetLast!,
            marksheet10: updatedFiles.marksheet10!,
            marksheet12: updatedFiles.marksheet12!,
            aadhaarFront: updatedFiles.aadhaarFront!,
            aadhaarBack: updatedFiles.aadhaarBack!,
            otherDoc1: updatedFiles.otherDoc1,
            otherDoc2: updatedFiles.otherDoc2,
          };
          const result = await registerStep2Action(payload);
          if (result.success) {
            setStep(3);
          }
        } catch (err: any) {
          setErrorMsg(err.message || "Failed to upload documents. Please try again.");
        }
      });
      return;
    }

    const missing = requiredDocs.filter((doc) => !files[doc]);
    if (missing.length > 0) {
      setErrorMsg("Please upload all six required documents before continuing.");
      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          photo: files.photo!,
          marksheetLast: files.marksheetLast!,
          marksheet10: files.marksheet10!,
          marksheet12: files.marksheet12!,
          aadhaarFront: files.aadhaarFront!,
          aadhaarBack: files.aadhaarBack!,
          otherDoc1: files.otherDoc1,
          otherDoc2: files.otherDoc2,
        };
        const result = await registerStep2Action(payload);
        if (result.success) {
          setStep(3);
        }
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to upload documents. Please try again.");
      }
    });
  };

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const submitMembership = (paymentId: string) => {
    setErrorMsg("");
    startTransition(async () => {
      try {
        const payload = {
          paymentId,
          amount: getCoursePrice(qualification),
        };

        const result = await registerStep3Action(payload);
        if (result.success) {
          router.push("/dashboard");
        }
      } catch (err: any) {
        setErrorMsg(err.message || "Something went wrong during membership finalization.");
      }
    });
  };

  const handleRazorpayPayment = async () => {
    setErrorMsg("");
    const amount = getCoursePrice(qualification);

    const scriptLoaded = await loadRazorpay();
    if (!scriptLoaded) {
      setErrorMsg("Failed to load Razorpay checkout SDK. Please check your internet connection.");
      return;
    }

    // Default target live key as fallback
    const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_live_RIcWf7xKmmqO7R";

    const options = {
      key,
      amount: amount * 100, // paise
      currency: "INR",
      name: "BPMA",
      description: `Physiotherapy Membership Fee (${qualification})`,
      image: "https://bpma.org.in/wp-content/uploads/2024/02/cropped-bpma-logo.png",
      handler: function (response: any) {
        if (response.razorpay_payment_id) {
          submitMembership(response.razorpay_payment_id);
        } else {
          setErrorMsg("Payment validation failed. Please try again.");
        }
      },
      prefill: {
        name,
        email,
        contact: mobile,
      },
      theme: {
        color: "#1A3A8F",
      },
    };

    try {
      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        setErrorMsg(response.error.description || "Payment failed.");
      });
      rzp.open();
    } catch (e) {
      setErrorMsg("Could not initiate Razorpay. Please check your internet connection.");
    }
  };

  const amount = getCoursePrice(qualification);

  return (
    <div className="w-full bg-grey-50 min-h-[90vh] flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8 font-dm-sans">
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-grey-200 shadow-xl overflow-hidden flex flex-col">
        
        {/* Header Ribbon */}
        <div className="bg-navy p-6 md:p-8 text-center text-white relative">
          <span className="text-[10px] bg-gold text-navy font-black px-3 py-1 rounded-full uppercase tracking-wider">
            Student Membership Portal
          </span>
          <h1 className="text-xl md:text-2xl font-black font-sora mt-3 tracking-tight">BPMA Practitioner Enrollment</h1>
          <p className="text-[10px] text-white/70 font-semibold uppercase tracking-wider mt-1">भारतीय फिजियोथेरेपी मेडिकल एसोसिएशन</p>
        </div>

        {/* Steps Tracker */}
        <div className="grid grid-cols-3 bg-grey-50 p-4 border-b border-grey-200 text-center text-[10px] md:text-xs font-bold uppercase tracking-wider text-grey-600">
          <div className={`flex items-center justify-center gap-2 ${step === 1 ? "text-navy" : "text-grey-400"}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${step === 1 ? "bg-navy text-white" : "bg-grey-200 text-grey-600"}`}>1</span>
            Details
          </div>
          <div className={`flex items-center justify-center gap-2 ${step === 2 ? "text-navy" : "text-grey-400"}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${step === 2 ? "bg-navy text-white" : "bg-grey-200 text-grey-600"}`}>2</span>
            Documents
          </div>
          <div className={`flex items-center justify-center gap-2 ${step === 3 ? "text-navy" : "text-grey-400"}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${step === 3 ? "bg-navy text-white" : "bg-grey-200 text-grey-600"}`}>3</span>
            Payment
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 md:p-10 flex flex-col gap-6 text-left">
          
          {errorMsg && (
            <div className="p-3 border border-red bg-red/5 text-red rounded-lg text-xs font-semibold leading-relaxed flex gap-2">
              <span>⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: PERSONAL & COURSE DETAILS */}
          {step === 1 && (
            <form onSubmit={handleStep1Next} className="flex flex-col gap-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Full Name (As in Degree / Certificate) *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Dr. Full Name"
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Father / Spouse Name *</label>
                  <input
                    type="text"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="Father's Name"
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Date of Birth *</label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Phone (Acts as Password) *</label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Email Address *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Name & Referral Code (Optional)</label>
                  <input
                    type="text"
                    value={nameRefCode}
                    onChange={(e) => setNameRefCode(e.target.value)}
                    placeholder="Referral details"
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Course Category *</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold cursor-pointer text-left"
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Specialization Program *</label>
                  <select
                    value={selectedSpecName}
                    onChange={(e) => handleSpecChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold cursor-pointer text-left"
                    required
                  >
                    {categories
                      .find((c) => c.name === selectedCategory)
                      ?.specializations.map((s) => (
                        <option key={s.name} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Course / Code *</label>
                  <select
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold cursor-pointer text-left"
                    required
                  >
                    {categories
                      .find((c) => c.name === selectedCategory)
                      ?.specializations.find((s) => s.name === selectedSpecName)
                      ?.options.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">University / Board Name *</label>
                  <input
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="Graduation University / Board"
                    className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-grey-600 font-bold uppercase">Postal Address *</label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Full Residential Address for Certificate dispatch"
                  rows={3}
                  className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer mt-2 text-center"
              >
                Proceed to Upload Documents →
              </button>
            </form>
          )}

          {/* STEP 2: DOCUMENT UPLOADS */}
          {step === 2 && (
            <form onSubmit={handleStep2Next} className="flex flex-col gap-5">
              <div className="text-xs font-semibold text-grey-600 uppercase tracking-wider mb-2">
                Upload scans under 5MB in size (JPG, PNG or PDF formats)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Photo */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Student Photo *</label>
                  <div className="border border-dashed border-grey-300 p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileChange(e, "photo")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      required={!isDev && !files.photo}
                    />
                    <span className="text-lg">📷</span>
                    <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
                      {fileNames.photo || "Drag or select image..."}
                    </span>
                  </div>
                </div>

                {/* Last Course Marksheet */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Last Course Marksheet *</label>
                  <div className="border border-dashed border-grey-300 p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24">
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileChange(e, "marksheetLast")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      required={!isDev && !files.marksheetLast}
                    />
                    <span className="text-lg">📊</span>
                    <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
                      {fileNames.marksheetLast || "Drag or select file..."}
                    </span>
                  </div>
                </div>

                {/* 10th Marksheet */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">10th Marksheet *</label>
                  <div className="border border-dashed border-grey-300 p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24">
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileChange(e, "marksheet10")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      required={!isDev && !files.marksheet10}
                    />
                    <span className="text-lg">📄</span>
                    <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
                      {fileNames.marksheet10 || "Drag or select file..."}
                    </span>
                  </div>
                </div>

                {/* 12th Marksheet */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">12th Marksheet *</label>
                  <div className="border border-dashed border-grey-300 p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24">
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileChange(e, "marksheet12")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      required={!isDev && !files.marksheet12}
                    />
                    <span className="text-lg">📄</span>
                    <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
                      {fileNames.marksheet12 || "Drag or select file..."}
                    </span>
                  </div>
                </div>

                {/* Aadhaar Front */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Aadhaar Card Front *</label>
                  <div className="border border-dashed border-grey-300 p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24">
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileChange(e, "aadhaarFront")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      required={!isDev && !files.aadhaarFront}
                    />
                    <span className="text-lg">🛡️</span>
                    <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
                      {fileNames.aadhaarFront || "Drag or select file..."}
                    </span>
                  </div>
                </div>

                {/* Aadhaar Back */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Aadhaar Card Back *</label>
                  <div className="border border-dashed border-grey-300 p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24">
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileChange(e, "aadhaarBack")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      required={!isDev && !files.aadhaarBack}
                    />
                    <span className="text-lg">🛡️</span>
                    <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
                      {fileNames.aadhaarBack || "Drag or select file..."}
                    </span>
                  </div>
                </div>

                {/* Other Doc 1 */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Other Document (Optional)</label>
                  <div className="border border-dashed border-grey-300 p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24">
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileChange(e, "otherDoc1")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <span className="text-lg">📎</span>
                    <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
                      {fileNames.otherDoc1 || "Drag or select file..."}
                    </span>
                  </div>
                </div>

                {/* Other Doc 2 */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Other Document 2 (Optional)</label>
                  <div className="border border-dashed border-grey-300 p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24">
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => handleFileChange(e, "otherDoc2")}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <span className="text-lg">📎</span>
                    <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
                      {fileNames.otherDoc2 || "Drag or select file..."}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 py-3 border border-grey-300 text-grey-600 text-xs font-bold rounded-lg hover:bg-grey-50 cursor-pointer text-center"
                >
                  ← Back to Details
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer text-center"
                >
                  Proceed to Payment →
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: MEMBERSHIP COURSE & PAYMENT */}
          {step === 3 && (
            <div className="flex flex-col gap-6">
              
              <div>
                <h3 className="text-sm font-black font-sora text-grey-800 uppercase tracking-tight mb-2">Enrollment Program & Fee Summary</h3>
                <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider">Please review your membership details and complete the fee payment</p>
              </div>

              {/* Receipt Summary Card */}
              <div className="p-6 bg-grey-50 border border-grey-200 rounded-xl flex flex-col gap-4 text-left">
                <h4 className="text-xs font-black font-sora text-grey-800 uppercase tracking-wider">Fee Summary</h4>
                <div className="grid grid-cols-2 gap-y-2.5 text-xs text-grey-600 font-semibold">
                  <div>Course Category:</div>
                  <div className="text-grey-800 text-right">{selectedCategory}</div>
                  <div>Specialization:</div>
                  <div className="text-grey-800 text-right">{selectedSpecName}</div>
                  <div>Degree / Code:</div>
                  <div className="text-grey-800 text-right font-mono font-bold text-navy bg-navy/5 px-2 py-0.5 rounded w-fit ml-auto">{qualification}</div>
                </div>
                <div className="h-px bg-grey-200 my-1"></div>
                <div className="flex justify-between items-center text-xs font-bold text-grey-800">
                  <span>Enrollment Course Fee:</span>
                  <span className="text-navy text-lg font-black font-sora">₹{amount.toLocaleString("en-IN")}.00</span>
                </div>
              </div>

              <div className="flex flex-col gap-3 mt-4">
                
                {/* Razorpay Gateway */}
                <button
                  onClick={handleRazorpayPayment}
                  disabled={isPending}
                  className="w-full py-3.5 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer disabled:opacity-50 text-center flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Enrolling and Uploading Documents...
                    </>
                  ) : (
                    `Pay Securely via Razorpay — ₹${amount.toLocaleString("en-IN")}`
                  )}
                </button>

              </div>

              {/* Security Badge */}
              <div className="text-center flex flex-col gap-1 mt-2 bg-grey-50 p-4 rounded-xl border border-grey-200">
                <span className="text-[10px] font-bold text-green">🔒 Secure 256-Bit SSL Checkout</span>
                <span className="text-[9px] text-grey-600 font-medium leading-relaxed">
                  Credentials and files are stored securely in certified networks. Payment receipts and welcome details are sent automatically to your email.
                </span>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={isPending}
                className="w-fit mx-auto text-xs text-grey-600 font-bold hover:underline cursor-pointer"
              >
                ← Back to Uploads
              </button>

            </div>
          )}

          <div className="h-px bg-grey-200 my-2"></div>

          <div className="text-center text-xs text-grey-600 font-medium">
            Already have an enrollment account?{" "}
            <Link href="/login" className="text-navy font-bold hover:underline">
              Portal login
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
}
