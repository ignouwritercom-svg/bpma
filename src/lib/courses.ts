export interface CourseAbbreviation {
  code: string;
  name: string;
}

export interface Specialization {
  name: string;
  options: CourseAbbreviation[];
}

export interface Category {
  name: string;
  specializations: Specialization[];
}

export const categories: Category[] = [
  {
    name: "Physiotherapy & Rehabilitation",
    specializations: [
      { name: "Physiotherapist", options: [{ code: "BPT", name: "BPT (Bachelor of Physiotherapy)" }, { code: "B.Voc (PT)", name: "B.Voc (Bachelor of Vocational Studies in Physiotherapy)" }, { code: "BPT (AM)", name: "BPT (AM) (Bachelor of Physiotherapy (AM))" }, { code: "Bachelor of Vocational Studies in Physiotherapy", name: "Bachelor of Vocational Studies in Physiotherapy" }, { code: "BACHELOR OF PHYSIOTHERAPY (AM)", name: "BACHELOR OF PHYSIOTHERAPY (AM)" }, { code: "MPT", name: "MPT (Master of Physiotherapy)" }, { code: "PhD", name: "PhD (Doctor of Philosophy)" }] },
      { name: "Physiotherapy Assistant", options: [{ code: "BPTA", name: "BPTA (Bachelor of Physiotherapy Assistant)" }, { code: "DPTA", name: "DPTA (Diploma in Physiotherapy Assistant)" }, { code: "PTA", name: "PTA (Physiotherapy Assistant Certificate)" }] },
      { name: "Occupational Therapy", options: [{ code: "BOT", name: "BOT (Bachelor of Occupational Therapy)" }, { code: "MOT", name: "MOT (Master of Occupational Therapy)" }, { code: "DOT", name: "DOT (Diploma in Occupational Therapy)" }] },
      { name: "Rehabilitation Therapy", options: [{ code: "BRT", name: "BRT (Bachelor of Rehabilitation Therapy)" }, { code: "DRT", name: "DRT (Diploma in Rehabilitation Therapy)" }] },
      { name: "Neuro Rehabilitation", options: [{ code: "BNRT", name: "BNRT (Bachelor of Neuro Rehabilitation)" }, { code: "DNRT", name: "DNRT (Diploma in Neuro Rehabilitation)" }] },
      { name: "Geriatric Rehabilitation", options: [{ code: "BGRT", name: "BGRT (Bachelor of Geriatric Rehabilitation)" }, { code: "DGRT", name: "DGRT (Diploma in Geriatric Rehabilitation)" }] },
      { name: "Sports Injury Rehabilitation", options: [{ code: "BSIR", name: "BSIR (Bachelor of Sports Injury Rehabilitation)" }, { code: "DSIR", name: "DSIR (Diploma in Sports Injury Rehabilitation)" }] },
      { name: "Pain Management Therapy", options: [{ code: "BPMT", name: "BPMT (Bachelor of Pain Management Therapy)" }, { code: "DPMT", name: "DPMT (Diploma in Pain Management Therapy)" }] },
      { name: "Postural Therapy", options: [{ code: "BPT", name: "BPT (Bachelor of Postural Therapy)" }, { code: "DPT", name: "DPT (Diploma in Postural Therapy)" }] },
      { name: "Prosthetics & Orthotics", options: [{ code: "BP&O", name: "BP&O (Bachelor in Prosthetics & Orthotics)" }, { code: "DP&O", name: "DP&O (Diploma in Prosthetics & Orthotics)" }] }
    ]
  },
  {
    name: "Wellness & Complementary Therapies",
    specializations: [
      { name: "Yoga Therapy", options: [{ code: "BYT", name: "BYT (Bachelor of Yoga Therapy)" }, { code: "DYT", name: "DYT (Diploma in Yoga Therapy)" }] },
      { name: "Acupuncture Therapy", options: [{ code: "BAT", name: "BAT (Bachelor of Acupuncture Therapy)" }, { code: "DAT", name: "DAT (Diploma in Acupuncture Therapy)" }] },
      { name: "Acupressure Therapy", options: [{ code: "BAT", name: "BAT (Bachelor of Acupressure Therapy)" }, { code: "DAT", name: "DAT (Diploma in Acupressure Therapy)" }] },
      { name: "Massage Therapy", options: [{ code: "BMT", name: "BMT (Bachelor of Massage Therapy)" }, { code: "DMT", name: "DMT (Diploma in Massage Therapy)" }] },
      { name: "Reflexology Therapy", options: [{ code: "BRT", name: "BRT (Bachelor of Reflexology Therapy)" }, { code: "DRT", name: "DRT (Diploma in Reflexology Therapy)" }] },
      { name: "Hydrotherapy", options: [{ code: "BHT", name: "BHT (Bachelor of Hydrotherapy)" }, { code: "DHT", name: "DHT (Diploma in Hydrotherapy)" }] },
      { name: "Naturopathy & Wellness", options: [{ code: "BNWT", name: "BNWT (Bachelor of Naturopathy & Wellness)" }, { code: "DNWT", name: "DNWT (Diploma in Naturopathy & Wellness)" }] },
      { name: "Wellness & Lifestyle", options: [{ code: "BWL", name: "BWL (Bachelor of Wellness & Lifestyle)" }, { code: "DWL", name: "DWL (Diploma in Wellness & Lifestyle)" }] }
    ]
  },
  {
    name: "Allied Health Professionals",
    specializations: [
      { name: "Medical Laboratory Technology", options: [{ code: "BMLT", name: "BMLT (Bachelor of Medical Laboratory Technology)" }, { code: "DMLT", name: "DMLT (Diploma in Medical Laboratory Technology)" }] },
      { name: "Radiology & Imaging Technology", options: [{ code: "BRIT", name: "BRIT (Bachelor of Radiology & Imaging Technology)" }, { code: "DRIT", name: "DRIT (Diploma in Radiology & Imaging Technology)" }] },
      { name: "Operation Theatre Technology", options: [{ code: "BOTT", name: "BOTT (Bachelor of Operation Theatre Technology)" }, { code: "DOTT", name: "DOTT (Diploma in Operation Theatre Technology)" }] },
      { name: "Emergency & Trauma Care", options: [{ code: "BETC", name: "BETC (Bachelor of Emergency & Trauma Care)" }, { code: "DETC", name: "DETC (Diploma in Emergency & Trauma Care)" }] },
      { name: "Dialysis Technology", options: [{ code: "BDT", name: "BDT (Bachelor of Dialysis Technology)" }, { code: "DDT", name: "DDT (Diploma in Dialysis Technology)" }] },
      { name: "Optometry & Vision Care", options: [{ code: "B.Optom", name: "B.Optom (Bachelor of Optometry)" }, { code: "D.Optom", name: "D.Optom (Diploma in Optometry)" }] },
      { name: "Community Health Professional", options: [{ code: "BCHP", name: "BCHP (Bachelor of Community Health Professional)" }, { code: "DCHP", name: "DCHP (Diploma in Community Health Professional)" }] },
      { name: "Public Health Professional", options: [{ code: "BPH", name: "BPH (Bachelor of Public Health)" }, { code: "DPH", name: "DPH (Diploma in Public Health)" }] },
      { name: "Nutrition & Dietetics", options: [{ code: "BND", name: "BND (Bachelor of Nutrition & Dietetics)" }, { code: "DND", name: "DND (Diploma in Nutrition & Dietetics)" }] },
      { name: "Healthcare Educator / Trainer", options: [{ code: "BHEd", name: "BHEd (Bachelor of Healthcare Education)" }, { code: "DHed", name: "DHed (Diploma in Healthcare Education)" }] }
    ]
  }
];

export function getAllUniqueCourses() {
  const list: { code: string; name: string; specialization: string; category: string }[] = [];
  const seen = new Set<string>();

  categories.forEach(cat => {
    cat.specializations.forEach(spec => {
      spec.options.forEach(opt => {
        // Unique course is code + name + specialization to keep track, but prices are code-based.
        // Wait, since some course codes are BPT for different specializations, 
        // using code as key is standard, but BPT (Physiotherapy) and BPT (Postural Therapy) are same code.
        // To be safe, we can display it clearly. Let's make sure we list them all!
        const key = `${opt.code}-${spec.name}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({
            code: opt.code,
            name: opt.name,
            specialization: spec.name,
            category: cat.name
          });
        }
      });
    });
  });

  return list;
}

export function findSpecializationByQualification(qual: string): string {
  const q = (qual || "").toUpperCase().trim();
  
  // 1. Try exact match on code
  for (const cat of categories) {
    for (const spec of cat.specializations) {
      if (spec.options.some(opt => opt.code.toUpperCase() === q)) {
        return spec.name;
      }
    }
  }

  // 2. Try exact match on option name (in case the name itself is passed instead of code)
  for (const cat of categories) {
    for (const spec of cat.specializations) {
      if (spec.options.some(opt => opt.name.toUpperCase() === q)) {
        return spec.name;
      }
    }
  }

  // 3. Try exact match on specialization name
  for (const cat of categories) {
    for (const spec of cat.specializations) {
      if (spec.name.toUpperCase() === q) {
        return spec.name;
      }
    }
  }

  // 4. Keyword / Substring fallback based on the qualification text
  if (q.includes("YOGA")) return "Yoga Therapy";
  if (q.includes("ACUPUNCTURE") || q.includes("ACU")) return "Acupuncture Therapy";
  if (q.includes("MASSAGE")) return "Massage Therapy";
  if (q.includes("REFLEXOLOGY")) return "Reflexology Therapy";
  if (q.includes("HYDRO")) return "Hydrotherapy";
  if (q.includes("NATURO")) return "Naturopathy & Wellness";
  if (q.includes("WELLNESS")) return "Wellness & Lifestyle";
  
  if (q.includes("LAB") || q.includes("MLT")) return "Medical Laboratory Technology";
  if (q.includes("RAD") || q.includes("IMAGE") || q.includes("XRAY")) return "Radiology & Imaging Technology";
  if (q.includes("THEATRE") || q.includes("OTT")) return "Operation Theatre Technology";
  if (q.includes("TRAUMA") || q.includes("EMERGENCY")) return "Emergency & Trauma Care";
  if (q.includes("DIALYSIS")) return "Dialysis Technology";
  if (q.includes("OPTO") || q.includes("VISION")) return "Optometry & Vision Care";
  if (q.includes("NUTRITION") || q.includes("DIET")) return "Nutrition & Dietetics";
  if (q.includes("EDUCATOR") || q.includes("TRAINER")) return "Healthcare Educator / Trainer";
  
  if (q.includes("OCCUPATIONAL") || q.includes("BOT") || q.includes("MOT")) return "Occupational Therapy";
  if (q.includes("SPORTS")) return "Sports Injury Rehabilitation";
  if (q.includes("PAIN")) return "Pain Management Therapy";
  if (q.includes("POSTURAL")) return "Postural Therapy";
  if (q.includes("PROSTHETICS") || q.includes("ORTHOTICS")) return "Prosthetics & Orthotics";
  if (q.includes("GERIATRIC")) return "Geriatric Rehabilitation";
  if (q.includes("NEURO")) return "Neuro Rehabilitation";
  if (q.includes("REHABILITATION") || q.includes("REHAB")) return "Rehabilitation Therapy";
  
  // Ultimate default
  return "Physiotherapist";
}

export function isDiploma(qualification: string | undefined | null): boolean {
  if (!qualification) return false;
  const q = qualification.trim().toUpperCase();
  // Starts with 'D' (like DPT, DMLT, DRIT, etc.) or 'C' (like CPT, Certificate)
  if (q.startsWith("D") || q.startsWith("C")) {
    return true;
  }
  // Check keywords for diploma, assistant, or certificate
  if (q.includes("DIPLOMA")) return true;
  if (q.includes("ASSISTANT")) return true;
  if (q.includes("PTA")) return true;
  if (q.includes("CERTIFICATE") || q.includes("CERT")) return true;
  
  return false;
}

export function formatNameWithDegreeRules(fullName: string, qualification: string): string {
  if (!fullName) return "";
  let nameVal = fullName.trim();
  
  // 1. Clean up any existing prefix (DR, DR., PT, PT.) repeatedly to avoid duplicates like DR. PT
  while (true) {
    const before = nameVal;
    nameVal = nameVal.replace(/^(DR|PT)[\.\s]+/i, "").trim();
    if (nameVal === before) break;
  }
  
  // 2. Clean up any existing suffix ((PT), PT, etc.) repeatedly
  while (true) {
    const before = nameVal;
    nameVal = nameVal.replace(/[\s\(]+PT[\)]*$/i, "").trim();
    if (nameVal === before) break;
  }

  const qual = (qualification || "").trim().toUpperCase();
  
  // For Diploma, Certificate, or Assistant courses: DOCTOR (DR.) MUST NOT BE USED!
  if (isDiploma(qual)) {
    return `PT. ${nameVal}`;
  }

  // Check if it is a bachelor's, master's, or PhD
  const isBachelorsOrMasters = qual.startsWith("B") || qual.startsWith("M") || qual.startsWith("PHD") || qual.startsWith("PH.D") || qual.includes("BACHELOR") || qual.includes("MASTER") || qual.includes("B.VOC") || qual.includes("VOCATIONAL");

  if (isBachelorsOrMasters) {
    return `DR. ${nameVal} (PT)`;
  } else {
    return `PT. ${nameVal}`;
  }
}

