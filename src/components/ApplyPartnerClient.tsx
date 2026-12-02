"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { submitPartnerInquiryAction } from "@/app/actions";

export default function ApplyPartnerClient() {
  const formRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    organizationName: "",
    institutionType: "Paramedical Institute",
    website: "",
    officialEmail: "",
    officialPhone: "",
    address: "",
    authorizedPersonName: "",
    designation: "",
    authorizedMobile: "",
    authorizedEmail: "",
    details: ""
  });

  const [files, setFiles] = useState<{
    registrationDoc?: { name: string; base64: string };
    idProof?: { name: string; base64: string };
    logo?: { name: string; base64: string };
    otherDoc?: { name: string; base64: string };
  }>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedInquiryId, setSubmittedInquiryId] = useState<string | null>(null);

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, key: keyof typeof files) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("File size exceeds 10MB limit. Please select a smaller file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFiles(prev => ({
        ...prev,
        [key]: {
          name: file.name,
          base64: reader.result as string
        }
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await submitPartnerInquiryAction({
        organizationName: formData.organizationName,
        institutionType: formData.institutionType,
        website: formData.website,
        officialEmail: formData.officialEmail,
        officialPhone: formData.officialPhone,
        address: formData.address,
        authorizedPersonName: formData.authorizedPersonName,
        designation: formData.designation,
        authorizedMobile: formData.authorizedMobile,
        authorizedEmail: formData.authorizedEmail,
        details: formData.details,
        registrationDoc: files.registrationDoc?.base64,
        idProof: files.idProof?.base64,
        logo: files.logo?.base64,
        otherDoc: files.otherDoc?.base64
      });

      if (res.success && res.inquiryId) {
        setSubmittedInquiryId(res.inquiryId);
      }
    } catch (err: any) {
      setError(err.message || "Failed to submit partner application. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-[#F8FAFC] font-dm-sans min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-10">
        
        {/* Top Header Card */}
        <div className="bg-gradient-to-r from-[#0F2B5C] via-[#1A3A8F] to-[#0F2B5C] text-white rounded-2xl p-8 sm:p-12 shadow-xl relative overflow-hidden text-center border-b-4 border-[#D4AF37]">
          <div className="absolute top-0 right-0 transform translate-x-10 -translate-y-10 w-60 h-60 bg-[#D4AF37]/10 rounded-full blur-3xl pointer-events-none"></div>
          
          <span className="inline-block bg-[#D4AF37] text-black font-sora font-black text-xs px-3.5 py-1 rounded-full uppercase tracking-wider mb-4 shadow-sm">
            Bhartiye Physiotherapy Medical Association (BPMA)
          </span>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black font-sora tracking-tight uppercase text-white mb-4">
            APPLY FOR BPMA PARTNERSHIP
          </h1>

          <p className="text-sm sm:text-base text-white/90 max-w-3xl mx-auto leading-relaxed font-medium">
            If your <strong>College, University, Paramedical Institute, Institution, Board, Hospital, Healthcare Organization, or other eligible organization</strong> is interested in collaborating with BPMA for educational, professional, academic, networking, and approved collaborative activities, you are welcome to apply for <strong>BPMA Partnership</strong>.
          </p>

          {/* Quick Action CTAs */}
          <div className="flex flex-wrap justify-center gap-4 mt-8">
            <button
              onClick={scrollToForm}
              className="bg-[#D4AF37] hover:bg-[#c29e2e] text-black font-sora font-extrabold text-sm px-6 py-3.5 rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer uppercase tracking-wider flex items-center gap-2"
            >
              <span>[ APPLY FOR PARTNERSHIP ]</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </button>
            
            <button
              onClick={scrollToForm}
              className="bg-white/15 hover:bg-white/25 text-white border border-white/30 font-sora font-bold text-sm px-6 py-3.5 rounded-xl transition-all shadow-sm cursor-pointer uppercase tracking-wider"
            >
              [ SUBMIT PARTNER APPLICATION ]
            </button>
          </div>
        </div>

        {/* Application Process Timeline */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-grey-200">
          <h2 className="text-xs font-black font-sora text-[#0F2B5C] uppercase tracking-widest text-center mb-6">
            Application Process Workflow
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
            <div className="flex flex-col items-center text-center p-4 bg-[#F8FAFC] rounded-xl border border-grey-100 relative">
              <span className="w-8 h-8 rounded-full bg-[#0F2B5C] text-white font-sora font-bold text-sm flex items-center justify-center mb-2 shadow">
                1
              </span>
              <span className="font-sora font-bold text-sm text-[#0F2B5C]">Apply Online</span>
              <span className="text-[11px] text-grey-600 mt-1 font-medium">Fill official inquiry form</span>
            </div>

            <div className="flex flex-col items-center text-center p-4 bg-[#F8FAFC] rounded-xl border border-grey-100 relative">
              <span className="w-8 h-8 rounded-full bg-[#0F2B5C] text-white font-sora font-bold text-sm flex items-center justify-center mb-2 shadow">
                2
              </span>
              <span className="font-sora font-bold text-sm text-[#0F2B5C]">Submit Details & Docs</span>
              <span className="text-[11px] text-grey-600 mt-1 font-medium">Upload mandatory documents</span>
            </div>

            <div className="flex flex-col items-center text-center p-4 bg-[#F8FAFC] rounded-xl border border-grey-100 relative">
              <span className="w-8 h-8 rounded-full bg-[#0F2B5C] text-white font-sora font-bold text-sm flex items-center justify-center mb-2 shadow">
                3
              </span>
              <span className="font-sora font-bold text-sm text-[#0F2B5C]">BPMA Review</span>
              <span className="text-[11px] text-grey-600 mt-1 font-medium">Verification by executive board</span>
            </div>

            <div className="flex flex-col items-center text-center p-4 bg-emerald-50 rounded-xl border border-emerald-200 relative">
              <span className="w-8 h-8 rounded-full bg-emerald-600 text-white font-sora font-bold text-sm flex items-center justify-center mb-2 shadow">
                4
              </span>
              <span className="font-sora font-bold text-sm text-emerald-900">Partnership Confirmation</span>
              <span className="text-[11px] text-emerald-700 mt-1 font-medium">Login credentials & certificate</span>
            </div>
          </div>

          <div className="mt-4 text-center">
            <span className="text-xs font-semibold text-grey-500">
              Process Flow: <strong>1. Apply Online → 2. Submit Details & Documents → 3. BPMA Review → 4. Partnership Confirmation</strong>
            </span>
          </div>
        </div>

        {/* Info Grid: Application Details & Required Docs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Partner Application Details */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-grey-200 flex flex-col gap-4">
            <div className="flex items-center gap-3 border-b border-grey-100 pb-3">
              <span className="text-2xl">📋</span>
              <div>
                <h3 className="font-sora font-black text-base text-[#0F2B5C]">Partner Application Details</h3>
                <p className="text-xs text-grey-500 font-medium">Required information for verification</p>
              </div>
            </div>

            <ul className="text-xs text-grey-700 font-medium space-y-2.5">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
                <strong>Institution / Organization Name</strong>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] mt-1.5"></span>
                <div>
                  <strong>Institution Type:</strong>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {["Paramedical Institute", "College", "Institution", "University", "Board", "Other"].map(t => (
                      <span key={t} className="text-[10px] bg-grey-100 text-[#0F2B5C] font-bold px-2 py-0.5 rounded border border-grey-200">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
                <strong>Official Website</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
                <strong>Official Email & Contact Number</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
                <strong>Complete Address</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
                <strong>Authorized Person Name & Designation</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
                <strong>Mobile Number & Email (Authorized Person)</strong>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
                <strong>Partnership / Collaboration Details</strong>
              </li>
            </ul>
          </div>

          {/* Required Documents */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-grey-200 flex flex-col gap-4">
            <div className="flex items-center gap-3 border-b border-grey-100 pb-3">
              <span className="text-2xl">📁</span>
              <div>
                <h3 className="font-sora font-black text-base text-[#0F2B5C]">Required Documents</h3>
                <p className="text-xs text-grey-500 font-medium">Clear scanned PDF or image copies</p>
              </div>
            </div>

            <ul className="text-xs text-grey-700 font-medium space-y-3">
              <li className="flex items-start gap-2.5 p-2.5 bg-[#F8FAFC] rounded-lg border border-grey-100">
                <span className="text-base">📄</span>
                <div>
                  <strong className="text-[#0F2B5C] block">Institution Registration / Authorization Document</strong>
                  <span className="text-[11px] text-grey-500">Government registration certificate, NOC, or affiliation letter</span>
                </div>
              </li>
              <li className="flex items-start gap-2.5 p-2.5 bg-[#F8FAFC] rounded-lg border border-grey-100">
                <span className="text-base">🪪</span>
                <div>
                  <strong className="text-[#0F2B5C] block">Authorized Person ID Card / Identity Proof</strong>
                  <span className="text-[11px] text-grey-500">Aadhaar card, Voter ID, Passport, or Official Institutional ID</span>
                </div>
              </li>
              <li className="flex items-start gap-2.5 p-2.5 bg-[#F8FAFC] rounded-lg border border-grey-100">
                <span className="text-base">🖼️</span>
                <div>
                  <strong className="text-[#0F2B5C] block">Institution Logo</strong>
                  <span className="text-[11px] text-grey-500">High-resolution PNG/JPG logo for affiliation records</span>
                </div>
              </li>
              <li className="flex items-start gap-2.5 p-2.5 bg-[#F8FAFC] rounded-lg border border-grey-100">
                <span className="text-base">📑</span>
                <div>
                  <strong className="text-[#0F2B5C] block">Other Supporting Documents</strong>
                  <span className="text-[11px] text-grey-500">Infrastructure details, clinical posting tie-ups, or additional credentials</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Main Application Form Container */}
        <div ref={formRef} className="bg-white rounded-2xl shadow-xl border border-grey-200 overflow-hidden">
          
          <div className="bg-[#0F2B5C] text-white p-6 sm:p-8 flex justify-between items-center border-b-2 border-[#D4AF37]">
            <div>
              <span className="text-[10px] bg-[#D4AF37] text-black font-black px-2.5 py-0.5 rounded uppercase tracking-wider">
                Official Form
              </span>
              <h2 className="text-xl sm:text-2xl font-black font-sora mt-1">Partner Application & Inquiry Form</h2>
              <p className="text-xs text-white/80 mt-0.5">Please complete all fields to submit your partnership application for review</p>
            </div>
            <span className="text-3xl hidden sm:block">🏛️</span>
          </div>

          {submittedInquiryId ? (
            <div className="p-8 sm:p-12 text-center flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-3xl shadow-inner">
                ✓
              </div>
              <h3 className="text-2xl font-black font-sora text-[#0F2B5C]">Application Submitted Successfully!</h3>
              <p className="text-xs sm:text-sm text-grey-600 max-w-lg leading-relaxed font-medium">
                Thank you for applying for BPMA Partnership. Your application has been logged with Reference ID:
                <br />
                <span className="inline-block mt-2 font-mono font-bold text-base text-[#0F2B5C] bg-grey-100 px-4 py-1.5 rounded-lg border border-grey-300">
                  {submittedInquiryId}
                </span>
              </p>
              
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900 max-w-md text-left mt-2">
                <p className="font-bold mb-1">What Happens Next?</p>
                <ol className="list-decimal list-inside space-y-1 text-blue-800">
                  <li>BPMA Executive Board will review your submitted organization details and uploaded documents.</li>
                  <li>Upon approval, your authorized email will receive automated confirmation with your <strong>BPMA Partner Login Credentials</strong> and <strong>Referral Code</strong>.</li>
                </ol>
              </div>

              <button
                onClick={() => {
                  setSubmittedInquiryId(null);
                  setFormData({
                    organizationName: "",
                    institutionType: "Paramedical Institute",
                    website: "",
                    officialEmail: "",
                    officialPhone: "",
                    address: "",
                    authorizedPersonName: "",
                    designation: "",
                    authorizedMobile: "",
                    authorizedEmail: "",
                    details: ""
                  });
                  setFiles({});
                }}
                className="mt-4 text-xs bg-[#0F2B5C] text-white font-sora font-bold px-6 py-2.5 rounded-xl hover:bg-[#1A3A8F] transition-colors"
              >
                Submit Another Application
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 sm:p-10 flex flex-col gap-8">
              
              {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl text-xs text-red-700 font-semibold">
                  ⚠️ {error}
                </div>
              )}

              {/* Section 1: Institution Details */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 text-sm font-black font-sora text-[#0F2B5C] border-b border-grey-200 pb-2">
                  <span className="w-5 h-5 bg-[#0F2B5C] text-white rounded-full text-xs flex items-center justify-center">1</span>
                  <span>Institution / Organization Information</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Institution / Organization Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="organizationName"
                      required
                      placeholder="e.g. Apex Institute of Health Sciences & Rehabilitation"
                      value={formData.organizationName}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Institution Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="institutionType"
                      required
                      value={formData.institutionType}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all bg-white"
                    >
                      <option value="Paramedical Institute">Paramedical Institute</option>
                      <option value="College">College</option>
                      <option value="Institution">Institution</option>
                      <option value="University">University</option>
                      <option value="Board">Board</option>
                      <option value="Hospital / Healthcare Organization">Hospital / Healthcare Organization</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Official Website
                    </label>
                    <input
                      type="url"
                      name="website"
                      placeholder="https://www.yourinstitution.edu.in"
                      value={formData.website}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Official Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="officialEmail"
                      required
                      placeholder="info@institution.edu.in"
                      value={formData.officialEmail}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Official Contact Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="officialPhone"
                      required
                      placeholder="+91 9876543210 / 011-2345678"
                      value={formData.officialPhone}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Complete Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      name="address"
                      required
                      rows={2}
                      placeholder="Full institutional address with district, state, and pin code"
                      value={formData.address}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    ></textarea>
                  </div>
                </div>
              </div>

              {/* Section 2: Authorized Person Details */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 text-sm font-black font-sora text-[#0F2B5C] border-b border-grey-200 pb-2">
                  <span className="w-5 h-5 bg-[#0F2B5C] text-white rounded-full text-xs flex items-center justify-center">2</span>
                  <span>Authorized Representative Details</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Authorized Person Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="authorizedPersonName"
                      required
                      placeholder="e.g. Dr. Rajesh Sharma"
                      value={formData.authorizedPersonName}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Designation <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="designation"
                      required
                      placeholder="e.g. Director / Principal / Dean / Secretary"
                      value={formData.designation}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      name="authorizedMobile"
                      required
                      placeholder="10-digit mobile number"
                      value={formData.authorizedMobile}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="authorizedEmail"
                      required
                      placeholder="authorized.person@institution.edu.in"
                      value={formData.authorizedEmail}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-grey-800 mb-1">
                      Partnership / Collaboration Details
                    </label>
                    <textarea
                      name="details"
                      rows={3}
                      placeholder="Briefly describe your institution's profile, student capacity, or proposed collaborative activities with BPMA"
                      value={formData.details}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs border border-grey-300 rounded-lg focus:ring-2 focus:ring-[#0F2B5C] focus:border-transparent outline-none transition-all"
                    ></textarea>
                  </div>
                </div>
              </div>

              {/* Section 3: Required Documents Upload */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-2 text-sm font-black font-sora text-[#0F2B5C] border-b border-grey-200 pb-2">
                  <span className="w-5 h-5 bg-[#0F2B5C] text-white rounded-full text-xs flex items-center justify-center">3</span>
                  <span>Required Documents Upload</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Registration Doc */}
                  <div className="border border-dashed border-grey-300 rounded-xl p-4 bg-[#F8FAFC]">
                    <label className="block text-xs font-bold text-[#0F2B5C] mb-1">
                      Institution Registration / Authorization Document
                    </label>
                    <p className="text-[11px] text-grey-500 mb-2">Govt Registration, Affiliation, or Society Certificate (PDF/Image)</p>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      onChange={(e) => handleFileChange(e, "registrationDoc")}
                      className="text-xs text-grey-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-[#0F2B5C] file:text-white hover:file:bg-[#1A3A8F] cursor-pointer"
                    />
                    {files.registrationDoc && (
                      <span className="block text-[11px] font-semibold text-emerald-600 mt-1">✓ Attached: {files.registrationDoc.name}</span>
                    )}
                  </div>

                  {/* ID Proof */}
                  <div className="border border-dashed border-grey-300 rounded-xl p-4 bg-[#F8FAFC]">
                    <label className="block text-xs font-bold text-[#0F2B5C] mb-1">
                      Authorized Person ID Card / Identity Proof
                    </label>
                    <p className="text-[11px] text-grey-500 mb-2">Aadhaar, Voter ID, Passport, or College ID (PDF/Image)</p>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileChange(e, "idProof")}
                      className="text-xs text-grey-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-[#0F2B5C] file:text-white hover:file:bg-[#1A3A8F] cursor-pointer"
                    />
                    {files.idProof && (
                      <span className="block text-[11px] font-semibold text-emerald-600 mt-1">✓ Attached: {files.idProof.name}</span>
                    )}
                  </div>

                  {/* Logo */}
                  <div className="border border-dashed border-grey-300 rounded-xl p-4 bg-[#F8FAFC]">
                    <label className="block text-xs font-bold text-[#0F2B5C] mb-1">
                      Institution Logo
                    </label>
                    <p className="text-[11px] text-grey-500 mb-2">High Quality PNG or JPG Logo File</p>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.svg"
                      onChange={(e) => handleFileChange(e, "logo")}
                      className="text-xs text-grey-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-[#0F2B5C] file:text-white hover:file:bg-[#1A3A8F] cursor-pointer"
                    />
                    {files.logo && (
                      <span className="block text-[11px] font-semibold text-emerald-600 mt-1">✓ Attached: {files.logo.name}</span>
                    )}
                  </div>

                  {/* Other Supporting Doc */}
                  <div className="border border-dashed border-grey-300 rounded-xl p-4 bg-[#F8FAFC]">
                    <label className="block text-xs font-bold text-[#0F2B5C] mb-1">
                      Other Supporting Documents (Optional)
                    </label>
                    <p className="text-[11px] text-grey-500 mb-2">Additional certificates, photos, or brochures</p>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.zip"
                      onChange={(e) => handleFileChange(e, "otherDoc")}
                      className="text-xs text-grey-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-[#0F2B5C] file:text-white hover:file:bg-[#1A3A8F] cursor-pointer"
                    />
                    {files.otherDoc && (
                      <span className="block text-[11px] font-semibold text-emerald-600 mt-1">✓ Attached: {files.otherDoc.name}</span>
                    )}
                  </div>

                </div>
              </div>

              {/* Submit CTA Button */}
              <div className="border-t border-grey-200 pt-6 flex flex-col items-center gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto bg-[#0F2B5C] hover:bg-[#1A3A8F] text-[#D4AF37] font-sora font-black text-sm px-10 py-4 rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-[#D4AF37]" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <span>[ SUBMIT PARTNER APPLICATION ]</span>
                  )}
                </button>

                <p className="text-[11px] text-grey-500 font-medium text-center">
                  By submitting this form, you confirm that the details provided are accurate and authorized by your institution.
                </p>
              </div>

            </form>
          )}

        </div>

        {/* Important Note Card */}
        <div className="bg-amber-50 border-l-4 border-[#D4AF37] rounded-xl p-6 shadow-sm flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">💡</span>
            <h3 className="font-sora font-black text-sm text-[#0F2B5C] uppercase tracking-wider">Important Note</h3>
          </div>
          <p className="text-xs text-amber-900 leading-relaxed font-medium">
            BPMA Partnership is intended for <strong>educational, professional, academic, networking, and approved collaborative activities</strong>.
          </p>
        </div>

        {/* Footer Association Banner */}
        <div className="bg-[#0F2B5C] text-white rounded-2xl p-6 sm:p-8 text-center border-t-2 border-[#D4AF37] shadow-md flex flex-col gap-2">
          <h3 className="text-sm sm:text-base font-black font-sora tracking-wider uppercase text-[#D4AF37]">
            BHARTIYE PHYSIOTHERAPY MEDICAL ASSOCIATION (BPMA)
          </h3>
          <p className="text-xs sm:text-sm font-bold text-white/90 font-sora">
            Connecting Institutions • Supporting Education • Building Professional Networks
          </p>
        </div>

      </div>
    </div>
  );
}
