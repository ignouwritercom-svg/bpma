"use client";

import { useState, useTransition } from "react";
import { uploadSignedNotaryAction } from "@/app/actions";
import { useRouter } from "next/navigation";

interface NotaryUploadClientProps {
  applicationId: string;
  initialUploadedNotaryUrl: string | null;
  initialNotaryUrl: string | null;
}

export default function NotaryUploadClient({
  applicationId,
  initialUploadedNotaryUrl,
  initialNotaryUrl
}: NotaryUploadClientProps) {
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(initialUploadedNotaryUrl);
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be less than 5MB");
      e.target.value = "";
      return;
    }

    setFileName(file.name);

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
            setFileBase64(compressedBase64);
          } else {
            setFileBase64(event.target?.result as string);
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileBase64) {
      alert("Please choose a file to upload.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await uploadSignedNotaryAction(applicationId, fileBase64);
        if (result.success && result.url) {
          setUploadedUrl(result.url);
          setFileBase64(null);
          setFileName(null);
          alert("Signed Notary Affidavit uploaded successfully! It is now visible in the admin panel.");
          router.refresh();
        } else {
          alert("Failed to upload. Please try again.");
        }
      } catch (err: any) {
        alert(err.message || "An error occurred during upload.");
      }
    });
  };

  return (
    <div className="card-premium p-6 bg-white border border-grey-200 shadow-sm flex flex-col gap-4 text-left">
      <div className="flex justify-between items-start flex-wrap gap-2">
        <div>
          <h3 className="text-xs font-black font-sora text-navy uppercase tracking-wider">
            ⚖️ Notary Affidavit Submission
          </h3>
          <p className="text-[10px] text-grey-500 font-semibold uppercase tracking-tight mt-1">
            Upload the scanned copy of your signed & stamped Notary Affidavit
          </p>
        </div>
        {initialNotaryUrl && (
          <a
            href="/Notary.docx"
            download
            className="text-[10px] bg-navy/5 text-navy hover:bg-navy/10 px-3 py-1.5 rounded font-bold transition-all flex items-center gap-1 border border-navy/10"
          >
            📥 Download Pre-Filled Form
          </a>
        )}
      </div>

      <div className="border-t border-grey-150 pt-4">
        {uploadedUrl ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-green">
              <span>✅</span>
              <span>Notarized Affidavit Document Uploaded Successfully</span>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={uploadedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] bg-teal/10 text-teal hover:bg-teal/20 px-4 py-2 rounded-lg font-bold border border-teal/20 transition-all flex items-center gap-1.5"
              >
                👁️ View Uploaded Document
              </a>
              <button
                onClick={() => setUploadedUrl(null)}
                className="text-[10px] bg-red/5 text-red hover:bg-red/10 px-4 py-2 rounded-lg font-bold border border-red/10 transition-all cursor-pointer"
              >
                🔄 Replace / Re-upload
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUploadSubmit} className="flex flex-col sm:flex-row items-end gap-4">
            <div className="flex-grow flex flex-col gap-1 w-full">
              <label className="text-[9px] text-grey-600 font-bold uppercase">
                Select Scanned Affidavit File (PDF or Image, max 5MB)
              </label>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={handleFileChange}
                className="px-3 py-2 text-xs bg-white border border-grey-300 rounded-lg focus:outline-none text-grey-800 font-medium w-full"
                required
              />
              {fileName && (
                <span className="text-[9px] text-grey-500 font-mono italic mt-1">
                  Selected: {fileName}
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={isPending || !fileBase64}
              className="px-5 py-2.5 bg-navy text-white text-xs font-bold font-sora rounded-lg hover:bg-navy/95 transition-all shadow-sm shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer w-full sm:w-auto text-center font-semibold"
            >
              {isPending ? "Uploading..." : "Upload Document ⚖️"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
