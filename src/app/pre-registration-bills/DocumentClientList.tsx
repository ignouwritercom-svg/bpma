"use client";

import { FileDown, FileText, Download } from "lucide-react";

interface OfficialDoc {
  id: string;
  title: string;
  code: string;
  desc: string;
  size: string;
  type: string;
  fileUrl: string;
}

export default function DocumentClientList({ documents }: { documents: OfficialDoc[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {documents.map((doc) => (
        <div key={doc.id} className="card-premium p-6 bg-white flex flex-col justify-between hover:shadow-lg hover:border-slate-300 transition-all duration-300">
          
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center text-[9px] font-black uppercase text-[#1A3A8F] tracking-wider font-sora">
              <span className="bg-blue-50 px-2 py-0.5 rounded border border-blue-100/50">{doc.type}</span>
              <span className="font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200">{doc.code}</span>
            </div>
            
            <h3 className="text-base font-extrabold font-sora text-slate-800 leading-snug mt-3 flex items-start gap-2">
              <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              {doc.title}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold mt-1">
              {doc.desc}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-black uppercase font-sora">Size: {doc.size}</span>
            <a 
              href={doc.fileUrl || "#"} 
              target={doc.fileUrl && doc.fileUrl !== "#" ? "_blank" : undefined}
              rel="noopener noreferrer"
              onClick={(e) => {
                if (!doc.fileUrl || doc.fileUrl === "#") {
                  e.preventDefault();
                  alert(`Downloading Document: ${doc.title}\n(This is a simulated document download for demo purposes)`);
                }
              }}
              className="text-xs font-bold text-[#1A3A8F] hover:text-[#0F2B5C] hover:underline flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Download Document
            </a>
          </div>

        </div>
      ))}
    </div>
  );
}
