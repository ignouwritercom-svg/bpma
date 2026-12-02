"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { partnerAddStudentAction, partnerUpdateStudentMarksAction } from "@/app/actions";

interface Student {
  id: string;
  studentName: string;
  email: string;
  mobile: string;
  qualification: string;
  marks: any; // { Anatomy: number, Physiology: number, Clinical: number }
  createdAt: Date;
}

import { type CourseEntry } from "@/app/actions";

export default function PartnerClient({
  students,
  partnerId,
  partnerCode,
  instituteName,
  courses = []
}: {
  students: Student[];
  partnerId: string;
  partnerCode: string;
  instituteName: string;
  courses?: CourseEntry[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("enroll");
  const [isPending, startTransition] = useTransition();

  // Enroll form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [qualification, setQualification] = useState(
    courses.length > 0 ? courses[0].code : "BPT"
  );

  // Marks inputs state (we separate Anatomy, Physiology, Clinical)
  const [anatomyMarks, setAnatomyMarks] = useState<Record<string, string>>({});
  const [physiologyMarks, setPhysiologyMarks] = useState<Record<string, string>>({});
  const [clinicalMarks, setClinicalMarks] = useState<Record<string, string>>({});

  const handleEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !mobile || !qualification) return;

    startTransition(async () => {
      try {
        const res = await partnerAddStudentAction({
          studentName: fullName,
          email,
          mobile,
          qualification,
          referralCode: partnerCode
        });
        if (res.success) {
          alert("Student enrolled successfully! An automated invitation has been emailed to them.");
          setFullName("");
          setEmail("");
          setMobile("");
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to enroll student.");
      }
    });
  };

  const handleMarkChange = (studentId: string, subject: "anatomy" | "physiology" | "clinical", val: string) => {
    if (subject === "anatomy") {
      setAnatomyMarks(prev => ({ ...prev, [studentId]: val }));
    } else if (subject === "physiology") {
      setPhysiologyMarks(prev => ({ ...prev, [studentId]: val }));
    } else {
      setClinicalMarks(prev => ({ ...prev, [studentId]: val }));
    }
  };

  const handleSubmitMarks = (studentId: string, name: string) => {
    const aVal = anatomyMarks[studentId];
    const pVal = physiologyMarks[studentId];
    const cVal = clinicalMarks[studentId];

    if (!aVal || !pVal || !cVal) {
      alert("Please enter marks for all three subjects (Anatomy, Physiology, Clinical).");
      return;
    }

    const anatomy = parseInt(aVal, 10);
    const physiology = parseInt(pVal, 10);
    const clinical = parseInt(cVal, 10);

    if (
      isNaN(anatomy) || anatomy < 0 || anatomy > 100 ||
      isNaN(physiology) || physiology < 0 || physiology > 100 ||
      isNaN(clinical) || clinical < 0 || clinical > 100
    ) {
      alert("Please enter valid scores between 0 and 100.");
      return;
    }

    const confirmMarks = window.confirm(`Confirm submitting scores for ${name}?`);
    if (!confirmMarks) return;

    startTransition(async () => {
      try {
        const res = await partnerUpdateStudentMarksAction(studentId, {
          Anatomy: anatomy,
          Physiology: physiology,
          Clinical: clinical
        });
        if (res.success) {
          alert(`Marks submitted successfully for ${name}!`);
          router.refresh();
        }
      } catch (err: any) {
        alert(err.message || "Failed to submit marks.");
      }
    });
  };

  // Metrics
  const totalEnrolled = students.length;
  // If marks is empty or has Anatomy = 0, we count as pending
  const pendingMarks = students.filter(s => !s.marks || (s.marks.Anatomy === 0 && s.marks.Physiology === 0)).length;
  const gradedCount = totalEnrolled - pendingMarks;

  return (
    <div className="w-full flex flex-col gap-8 text-left font-dm-sans">
      
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="card-premium p-6 bg-white flex flex-col gap-1">
          <span className="text-[10px] text-grey-400 font-bold uppercase font-sora">Students Enrolled</span>
          <span className="text-2xl font-black text-navy">{totalEnrolled}</span>
        </div>
        <div className="card-premium p-6 bg-white flex flex-col gap-1">
          <span className="text-[10px] text-grey-400 font-bold uppercase font-sora">Pending Marks Submission</span>
          <span className="text-2xl font-black text-gold">{pendingMarks}</span>
        </div>
        <div className="card-premium p-6 bg-white flex flex-col gap-1">
          <span className="text-[10px] text-grey-400 font-bold uppercase font-sora">Graded Candidates</span>
          <span className="text-2xl font-black text-teal">{gradedCount}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-grey-200 flex gap-4 text-xs font-bold uppercase tracking-wider">
        <button 
          onClick={() => setActiveTab("enroll")}
          className={`pb-2.5 px-1 cursor-pointer transition-colors ${
            activeTab === "enroll" ? "text-navy border-b-2 border-navy" : "text-grey-400 hover:text-navy"
          }`}
        >
          Enroll Student List
        </button>
        <button 
          onClick={() => setActiveTab("marks")}
          className={`pb-2.5 px-1 cursor-pointer transition-colors ${
            activeTab === "marks" ? "text-navy border-b-2 border-navy" : "text-grey-400 hover:text-navy"
          }`}
        >
          Enter Exam Marks
        </button>
      </div>

      {/* Tab Panels */}
      <div>
        
        {/* Enroll panel */}
        {activeTab === "enroll" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Enrollment Form */}
            <div className="lg:col-span-5 card-premium p-6 bg-white flex flex-col gap-4 h-fit">
              <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Add Student to Roster</h3>
              
              <form onSubmit={handleEnroll} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Dr. Ramesh Kumar"
                    className="px-3.5 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy font-semibold text-grey-800"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. student@domain.com"
                    className="px-3.5 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy font-semibold text-grey-800"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Mobile Number</label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="e.g. 9990794361"
                    className="px-3.5 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy font-semibold text-grey-800"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-grey-600 font-bold uppercase">Qualification Program</label>
                  <select
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none focus:border-navy font-semibold text-grey-800"
                    required
                  >
                    {courses.map((course) => (
                      <option key={`${course.code}-${course.specialization}`} value={course.code}>
                        {course.name} ({course.code})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full py-2.5 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-sm cursor-pointer disabled:opacity-50 mt-2"
                >
                  {isPending ? "Enrolling..." : "Enroll Student Membership"}
                </button>
              </form>
            </div>

            {/* Roster Listing */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Active Roster List</h3>
              
              {students.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-grey-200 rounded-xl">
                  <span className="text-2xl">🎓</span>
                  <p className="text-xs text-grey-600 font-bold mt-2">No students enrolled yet.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4 max-h-[550px] overflow-y-auto pr-1">
                  {students.map((student) => {
                    const isGraded = student.marks && (student.marks.Anatomy > 0 || student.marks.Physiology > 0);
                    return (
                      <div key={student.id} className="card-premium p-4 bg-white flex justify-between items-start">
                        <div className="text-left flex flex-col gap-0.5">
                          <h4 className="text-xs font-extrabold text-grey-800 uppercase">{student.studentName}</h4>
                          <span className="text-[10px] text-grey-600 font-medium">Program: {student.qualification}</span>
                          <span className="text-[9px] text-grey-400 font-semibold uppercase font-mono">{student.email}</span>
                        </div>
                        <span className={`text-[8px] font-black border px-2 py-0.5 rounded uppercase tracking-wider ${
                          isGraded 
                            ? "bg-green/10 text-green border-green/20" 
                            : "bg-gold/10 text-gold border-gold/20"
                        }`}>
                          {isGraded ? "Graded" : "Pending Marks"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        )}

        {/* Marks Panel */}
        {activeTab === "marks" && (
          <div className="flex flex-col gap-6">
            <h3 className="text-sm font-black font-sora text-navy uppercase tracking-tight">Post Examination Marks</h3>
            
            {students.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-grey-200 rounded-xl">
                <span className="text-2xl">📝</span>
                <p className="text-xs text-grey-600 font-bold mt-2">No students registered in roster.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {students.map((student) => {
                  const isGraded = student.marks && (student.marks.Anatomy > 0 || student.marks.Physiology > 0 || student.marks.Clinical > 0);
                  return (
                    <div key={student.id} className="card-premium p-5 bg-white flex flex-col gap-4 text-left">
                      
                      <div className="flex justify-between items-center border-b border-grey-200 pb-2">
                        <div className="flex flex-col gap-0.5">
                          <h4 className="text-xs font-extrabold text-grey-800 uppercase">{student.studentName}</h4>
                          <span className="text-[10px] text-grey-600 font-medium">Program: {student.qualification} ({student.mobile})</span>
                        </div>
                        <span className={`text-[8px] font-black border px-2 py-0.5 rounded uppercase ${
                          isGraded ? "bg-green/10 text-green border-green/20" : "bg-gold/10 text-gold border-gold/20"
                        }`}>
                          {isGraded ? "Graded" : "Marks Pending"}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                        
                        <div className="flex-1 grid grid-cols-3 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="text-[9px] text-grey-600 font-bold uppercase">Anatomy</label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="0-100"
                              disabled={isGraded}
                              value={isGraded ? student.marks.Anatomy : (anatomyMarks[student.id] || "")}
                              onChange={(e) => handleMarkChange(student.id, "anatomy", e.target.value)}
                              className="px-2 py-1.5 text-xs border border-grey-300 rounded text-grey-800 font-bold text-center bg-white"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[9px] text-grey-600 font-bold uppercase">Physiology</label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="0-100"
                              disabled={isGraded}
                              value={isGraded ? student.marks.Physiology : (physiologyMarks[student.id] || "")}
                              onChange={(e) => handleMarkChange(student.id, "physiology", e.target.value)}
                              className="px-2 py-1.5 text-xs border border-grey-300 rounded text-grey-800 font-bold text-center bg-white"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[9px] text-grey-600 font-bold uppercase">Clinical Practice</label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="0-100"
                              disabled={isGraded}
                              value={isGraded ? student.marks.Clinical : (clinicalMarks[student.id] || "")}
                              onChange={(e) => handleMarkChange(student.id, "clinical", e.target.value)}
                              className="px-2 py-1.5 text-xs border border-grey-300 rounded text-grey-800 font-bold text-center bg-white"
                            />
                          </div>
                        </div>

                        {!isGraded && (
                          <button
                            onClick={() => handleSubmitMarks(student.id, student.studentName)}
                            disabled={isPending}
                            className="bg-navy text-white text-[10px] font-bold px-4 py-2 rounded-lg hover:bg-navy/95 cursor-pointer disabled:opacity-50 h-fit"
                          >
                            Submit Scores
                          </button>
                        )}

                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
}
