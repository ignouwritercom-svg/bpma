"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { saveApplicationStepAction, saveAllDetailsAction, type CourseEntry } from "@/app/actions";

interface ApplicationData {
  id: string;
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
  rollNumber: string;
  previousRegNo: string;
  membershipType: string;
  isLifetime: boolean;
  photoUrl?: string | null;
  degreeUrl?: string | null;
  marksheetUrl?: string | null;
  idProofUrl?: string | null;
  marksheet10Url?: string | null;
  marksheet12Url?: string | null;
  aadhaarBackUrl?: string | null;
}

export default function ApplicationForm({
  initialData,
  courses = [],
  prices = {},
  lifetimeAddon = 5000,
}: {
  initialData: ApplicationData;
  courses?: CourseEntry[];
  prices?: Record<string, number>;
  lifetimeAddon?: number;
}) {
  const router = useRouter();
  const [step, setStep] = useState(initialData.fatherName ? 2 : 1);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState("");

  // ── Step 1: Details ──────────────────────────────────────────────────────
  const [fullName, setFullName] = useState(initialData.fullName || "");
  const [fatherName, setFatherName] = useState(initialData.fatherName || "");
  const [mobile, setMobile] = useState(
    initialData.mobile && initialData.mobile.startsWith("99") && initialData.mobile.length === 10
      ? ""
      : initialData.mobile || ""
  );
  const [dateOfBirth, setDateOfBirth] = useState(
    initialData.dateOfBirth ? new Date(initialData.dateOfBirth).toISOString().split("T")[0] : ""
  );
  const [gender, setGender] = useState(initialData.gender || "Male");
  const [address, setAddress] = useState(initialData.address || "");
  const [city, setCity] = useState(initialData.city || "");
  const [state, setState] = useState(initialData.state || "");
  const [pincode, setPincode] = useState(initialData.pincode || "");

  const [qualification, setQualification] = useState(
    initialData.qualification || (courses.length > 0 ? courses[0].code : "BPT")
  );
  const [university, setUniversity] = useState(initialData.university || "");
  const [yearOfPassing, setYearOfPassing] = useState(
    initialData.yearOfPassing ? initialData.yearOfPassing.toString() : ""
  );
  const [rollNumber, setRollNumber] = useState(initialData.rollNumber || "");
  const [previousRegNo, setPreviousRegNo] = useState(initialData.previousRegNo || "");
  const [isLifetime, setIsLifetime] = useState(initialData.isLifetime || false);

  // Searchable course dropdown
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [courseSearchTerm, setCourseSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedCourse = courses.find((c) => c.code === qualification);
  const displayLabel = selectedCourse ? `${selectedCourse.name} (${selectedCourse.code})` : "Select a Qualification";
  const filteredCourses = courses.filter(
    (c) =>
      c.name.toLowerCase().includes(courseSearchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(courseSearchTerm.toLowerCase()) ||
      (c.specialization || "").toLowerCase().includes(courseSearchTerm.toLowerCase())
  );

  const getPrice = (q: string) => {
    const qn = (q || "").toUpperCase().trim();
    if (prices && prices[qn] !== undefined) return Number(prices[qn]);
    if (qn.startsWith("M") || qn === "PHD") return 12500;
    if (qn.startsWith("C")) return 6500;
    if (qn.startsWith("D")) return 8500;
    return 9750;
  };
  const total = getPrice(qualification) + (isLifetime ? lifetimeAddon : 0);

  // ── Step 2: Documents ────────────────────────────────────────────────────
  const [photo, setPhoto] = useState<string | null>(null);
  const [degree, setDegree] = useState<string | null>(null);
  const [marksheet, setMarksheet] = useState<string | null>(null);
  const [marksheet10, setMarksheet10] = useState<string | null>(null);
  const [marksheet12, setMarksheet12] = useState<string | null>(null);
  const [aadhaarFront, setAadhaarFront] = useState<string | null>(null);
  const [aadhaarBack, setAadhaarBack] = useState<string | null>(null);
  const [idProof, setIdProof] = useState<string | null>(null);

  const [photoName, setPhotoName] = useState("");
  const [degreeName, setDegreeName] = useState("");
  const [marksheetName, setMarksheetName] = useState("");
  const [marksheet10Name, setMarksheet10Name] = useState("");
  const [marksheet12Name, setMarksheet12Name] = useState("");
  const [aadhaarFrontName, setAadhaarFrontName] = useState("");
  const [aadhaarBackName, setAadhaarBackName] = useState("");
  const [idProofName, setIdProofName] = useState("");

  const handleFileChange = (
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

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleStep1Next = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!fullName || !fatherName || !mobile || !dateOfBirth || !address || !city || !state || !pincode || !university || !yearOfPassing || !rollNumber) {
      setErrorMsg("Please fill in all required fields (marked with *).");
      return;
    }
    if (mobile.replace(/\D/g, "").length < 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    startTransition(async () => {
      try {
        // Use API route (fetch POST) instead of server action — reliable on all platforms
        const res = await fetch("/api/save-details", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName, fatherName, mobile, dateOfBirth, gender, address, city, state, pincode,
            qualification, university, yearOfPassing, rollNumber, previousRegNo,
            isLifetime,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `Server error ${res.status}`);
        setStep(2);
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to save details. Please try again.");
      }
    });
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const missing = [];
    if (!photo && !initialData.photoUrl) missing.push("Student Photo");
    if (!degree && !initialData.degreeUrl) missing.push("Degree Certificate");
    if (!marksheet && !initialData.marksheetUrl) missing.push("Final Year Marksheet");
    if (!marksheet10 && !initialData.marksheet10Url) missing.push("10th Marksheet");
    if (!marksheet12 && !initialData.marksheet12Url) missing.push("12th Marksheet");
    if (!aadhaarFront && !initialData.idProofUrl) missing.push("Aadhaar Front");
    if (!aadhaarBack && !initialData.aadhaarBackUrl) missing.push("Aadhaar Back");
    if (missing.length > 0) {
      setErrorMsg(`Please upload: ${missing.join(", ")}`);
      return;
    }
    startTransition(async () => {
      try {
        const res = await fetch("/api/upload-docs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photo, degree, marksheet, idProof, marksheet10, marksheet12, aadhaarFront, aadhaarBack }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `Upload error ${res.status}`);
        router.push("/dashboard");
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to submit application.");
      }
    });
  };

  // ── UI Helpers ────────────────────────────────────────────────────────────
  const DocBox = ({
    label, emoji, file, existingUrl, name, onChange, required = true,
  }: {
    label: string; emoji: string; file: string | null; existingUrl?: string | null;
    name: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; required?: boolean;
  }) => {
    const done = !!file || !!existingUrl;
    return (
      <div className="flex flex-col gap-1">
        <label className="text-[10px] text-grey-600 font-bold uppercase">
          {label} {required && <span className="text-red">✱</span>}
        </label>
        <div className={`border border-dashed p-4 rounded-lg flex flex-col items-center justify-center bg-grey-50/50 hover:bg-grey-50 transition-colors relative h-24 ${done ? "border-teal-500" : "border-grey-300"}`}>
          <input type="file" accept="image/*,application/pdf" onChange={onChange}
            className="absolute inset-0 opacity-0 cursor-pointer" />
          <span className="text-lg">{done ? "✅" : emoji}</span>
          <span className="text-[10px] text-grey-600 font-bold mt-1 text-center truncate w-full px-2">
            {name || (existingUrl ? "✓ Already Uploaded" : "Drag or select file...")}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col gap-6 text-left">

      {/* Step tracker */}
      <div className="grid grid-cols-2 gap-2 bg-grey-50 p-4 rounded-xl border border-grey-200 text-center text-[10px] font-bold uppercase tracking-wider">
        <div className={`flex items-center justify-center gap-2 ${step === 1 ? "text-navy" : "text-grey-400"}`}>
          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${step === 1 ? "bg-navy text-white" : "bg-grey-200 text-grey-600"}`}>1</span>
          Details
        </div>
        <div className={`flex items-center justify-center gap-2 ${step === 2 ? "text-navy" : "text-grey-400"}`}>
          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${step === 2 ? "bg-navy text-white" : "bg-grey-200 text-grey-600"}`}>2</span>
          Documents
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 border border-red bg-red/5 text-red rounded-lg text-xs font-semibold flex gap-2">
          <span>⚠️</span><span>{errorMsg}</span>
        </div>
      )}

      {/* ── STEP 1: ALL DETAILS ─────────────────────────────────────────── */}
      {step === 1 && (
        <form onSubmit={handleStep1Next} className="card-premium p-6 md:p-8 bg-white flex flex-col gap-5">
          <div>
            <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Step 1: Personal &amp; Academic Details</h2>
            <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">Fill all required fields before proceeding to document upload</p>
          </div>

          {/* Personal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Full Name *</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Father / Spouse Name *</label>
              <input type="text" value={fatherName} onChange={(e) => setFatherName(e.target.value)}
                placeholder="Father's full name"
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Contact Mobile Number *</label>
              <input type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Date of Birth *</label>
              <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)}
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Gender *</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)}
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-grey-600 font-bold uppercase">Full Residential Address *</label>
            <input type="text" value={address} onChange={(e) => setAddress(e.target.value)}
              placeholder="Full address for certificate dispatch"
              className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium" required />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">City *</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)}
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">State *</label>
              <input type="text" value={state} onChange={(e) => setState(e.target.value)}
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Pincode *</label>
              <input type="text" value={pincode} onChange={(e) => setPincode(e.target.value)}
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
          </div>

          {/* Academic */}
          <div className="h-px bg-grey-100 my-1" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Searchable course dropdown */}
            <div className="flex flex-col gap-1 relative" ref={dropdownRef}>
              <label className="text-[10px] text-grey-600 font-bold uppercase">Qualification / Course *</label>
              <button type="button"
                onClick={() => { setIsDropdownOpen(!isDropdownOpen); setCourseSearchTerm(""); }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold text-left cursor-pointer min-h-[38px]">
                <span className="truncate pr-2">{displayLabel}</span>
                <span className="text-grey-400 shrink-0 text-[10px]">▼</span>
              </button>
              {isDropdownOpen && (
                <div className="absolute left-0 right-0 top-[100%] mt-1.5 bg-white border border-grey-200 rounded-lg shadow-xl z-50 p-2 flex flex-col gap-2 max-h-72">
                  <input type="text" value={courseSearchTerm} onChange={(e) => setCourseSearchTerm(e.target.value)}
                    placeholder="🔍 Search course name or code..."
                    className="w-full px-3 py-2 text-xs bg-grey-50 border border-grey-200 rounded-md focus:outline-none focus:border-navy text-grey-800 font-medium" autoFocus />
                  <div className="overflow-y-auto flex flex-col max-h-48 border-t border-grey-100 pt-1.5 gap-0.5">
                    {filteredCourses.length === 0 ? (
                      <div className="px-3 py-4 text-center text-xs text-grey-400 font-medium">No results</div>
                    ) : filteredCourses.map((course) => (
                      <button key={`${course.code}-${course.specialization || "none"}`} type="button"
                        onClick={() => { setQualification(course.code); setIsDropdownOpen(false); }}
                        className={`w-full text-left px-3 py-2 text-xs rounded transition-colors flex flex-col gap-0.5 cursor-pointer ${course.code === qualification ? "bg-navy text-white font-bold" : "hover:bg-grey-50 text-grey-700 font-semibold"}`}>
                        <span>{course.name}</span>
                        <span className={`text-[10px] uppercase ${course.code === qualification ? "text-grey-200" : "text-grey-400"}`}>
                          {course.code} {course.specialization ? `• ${course.specialization}` : ""}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Year of Graduation *</label>
              <input type="number" value={yearOfPassing} onChange={(e) => setYearOfPassing(e.target.value)}
                placeholder="e.g. 2024"
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-grey-600 font-bold uppercase">College / University Name *</label>
            <input type="text" value={university} onChange={(e) => setUniversity(e.target.value)}
              className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-medium" required />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">University Roll Number *</label>
              <input type="text" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)}
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-grey-600 font-bold uppercase">Previous Reg No (Optional)</label>
              <input type="text" value={previousRegNo} onChange={(e) => setPreviousRegNo(e.target.value)}
                placeholder="e.g. State-12345"
                className="px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy text-grey-800 font-semibold" />
            </div>
          </div>

          {/* Lifetime add-on */}
          <div className="h-px bg-grey-100 my-1" />
          <div className="p-4 bg-grey-50 rounded-xl border border-grey-200 flex items-center justify-between">
            <div className="flex flex-col gap-1 text-left">
              <span className="text-xs font-bold text-navy">🔒 Lifetime Membership Add-on</span>
              <span className="text-[10px] text-grey-600 font-medium leading-relaxed">
                Add ₹{lifetimeAddon.toLocaleString("en-IN")} to bypass the 5-year renewal cycle permanently.
              </span>
            </div>
            <input type="checkbox" checked={isLifetime} onChange={(e) => setIsLifetime(e.target.checked)}
              className="w-5 h-5 accent-navy cursor-pointer" />
          </div>

          {/* Fee summary */}
          <div className="flex justify-between items-center text-xs font-bold text-grey-800 border-t border-grey-200 pt-3">
            <span>Estimated Membership Fee:</span>
            <span className="text-navy text-base font-black font-sora">₹{total.toLocaleString("en-IN")}</span>
          </div>

          <button type="submit" disabled={isPending}
            className="w-full py-3 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer mt-2 text-center">
            {isPending ? "Saving..." : "Proceed to Upload Documents →"}
          </button>
        </form>
      )}

      {/* ── STEP 2: DOCUMENTS ───────────────────────────────────────────── */}
      {step === 2 && (
        <form onSubmit={handleFinalSubmit} className="card-premium p-6 md:p-8 bg-white flex flex-col gap-6">
          <div>
            <h2 className="text-base font-black font-sora text-navy uppercase tracking-tight">Step 2: Upload Verification Documents</h2>
            <p className="text-xs text-grey-600 font-semibold uppercase tracking-wider mt-1">
              Upload all 6 required files under 5MB (JPG, PNG or PDF) — marked with ✱
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <DocBox label="Student Photo" emoji="📷" file={photo} existingUrl={initialData.photoUrl} name={photoName}
              onChange={(e) => handleFileChange(e, setPhoto, setPhotoName)} />
            <DocBox label="Degree / Provisional Certificate" emoji="📄" file={degree} existingUrl={initialData.degreeUrl} name={degreeName}
              onChange={(e) => handleFileChange(e, setDegree, setDegreeName)} />
            <DocBox label="Final Year / Last Course Marksheet" emoji="📊" file={marksheet} existingUrl={initialData.marksheetUrl} name={marksheetName}
              onChange={(e) => handleFileChange(e, setMarksheet, setMarksheetName)} />
            <DocBox label="10th Marksheet" emoji="📄" file={marksheet10} existingUrl={initialData.marksheet10Url} name={marksheet10Name}
              onChange={(e) => handleFileChange(e, setMarksheet10, setMarksheet10Name)} />
            <DocBox label="12th Marksheet" emoji="📄" file={marksheet12} existingUrl={initialData.marksheet12Url} name={marksheet12Name}
              onChange={(e) => handleFileChange(e, setMarksheet12, setMarksheet12Name)} />
            <DocBox label="Aadhaar Card (Front)" emoji="🛡️" file={aadhaarFront} existingUrl={initialData.idProofUrl} name={aadhaarFrontName}
              onChange={(e) => handleFileChange(e, setAadhaarFront, setAadhaarFrontName)} />
            <DocBox label="Aadhaar Card (Back)" emoji="🛡️" file={aadhaarBack} existingUrl={initialData.aadhaarBackUrl} name={aadhaarBackName}
              onChange={(e) => handleFileChange(e, setAadhaarBack, setAadhaarBackName)} />
            <DocBox label="Additional Gov ID / Voter ID (Optional)" emoji="🪪" file={idProof} existingUrl={initialData.idProofUrl} name={idProofName}
              onChange={(e) => handleFileChange(e, setIdProof, setIdProofName)} required={false} />
          </div>

          <div className="flex justify-between items-center mt-2">
            <button type="button" onClick={() => setStep(1)} disabled={isPending}
              className="px-5 py-2.5 border border-grey-300 text-grey-600 text-xs font-bold rounded-lg hover:bg-grey-50 cursor-pointer">
              ← Back to Details
            </button>
            <button type="submit" disabled={isPending}
              className="py-2.5 px-6 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-md cursor-pointer">
              {isPending ? "Uploading Docs..." : "Submit Application ✅"}
            </button>
          </div>
        </form>
      )}

    </div>
  );
}
