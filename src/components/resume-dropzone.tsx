"use client";

import React, { useRef, useState } from "react";
import {
  FileText,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { StudentProfile } from "@/types";
import { cn } from "@/lib/utils";

interface ResumeDropzoneProps {
  currentLinkedinUrl?: string;
  onProfileParsed: (patch: Partial<StudentProfile>, sourceName: string) => void;
  compact?: boolean;
}

export function ResumeDropzone({
  currentLinkedinUrl = "",
  onProfileParsed,
  compact = false,
}: ResumeDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepth = useRef(0);

  const [parsing, setParsing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [linkedinUrl, setLinkedinUrl] = useState(currentLinkedinUrl);
  const [pastedText, setPastedText] = useState("");

  const submitProfile = async (opts: {
    file?: File;
    text?: string;
    linkedinUrl?: string;
  }) => {
    setParsing(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const formData = new FormData();
      if (opts.file) formData.append("file", opts.file);
      if (opts.text) formData.append("text", opts.text);
      if (opts.linkedinUrl) formData.append("linkedinUrl", opts.linkedinUrl);

      const res = await fetch("/api/parse-profile", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Could not read your resume or LinkedIn profile."
        );
      }

      const sourceName = opts.file
        ? opts.file.name
        : opts.linkedinUrl
        ? "LinkedIn URL"
        : "pasted LinkedIn text";

      onProfileParsed(data.profilePatch || {}, sourceName);
      setPastedText("");
      setStatusMsg(`Profile auto-filled from ${sourceName}!`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not read file."
      );
    } finally {
      setParsing(false);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      submitProfile({ file });
    }
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "relative rounded-[1.75rem] border-2 border-dashed transition-all space-y-3.5",
        compact ? "p-4" : "p-6",
        isDragging
          ? "bg-[#EAF2EC] border-[#1B4332] ring-4 ring-[#DCEFE4]"
          : "bg-[#F7F9F4] border-[#B8CEBC]"
      )}
    >
      {/* Full-card Drop Overlay */}
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-10 rounded-[1.75rem] bg-[#1B4332]/92 text-white flex flex-col items-center justify-center gap-2 p-6 text-center">
          <Upload className="w-9 h-9 text-[#F6D55C] animate-bounce" />
          <div className="text-lg font-black">
            Drop your Resume or LinkedIn PDF here!
          </div>
          <div className="text-xs font-semibold text-[#B7E4C7]">
            Supports PDF, Word (.docx), TXT, or Screenshot
          </div>
        </div>
      )}

      {/* Main Clickable Drop Area */}
      <label className="block rounded-[1.25rem] bg-white hover:bg-[#FAFBF7] border border-[#DDE5D7] hover:border-[#2D6A4F] p-5 text-center cursor-pointer transition-all">
        {parsing ? (
          <div className="py-2 flex flex-col items-center gap-2">
            <Loader2 className="w-7 h-7 text-[#1B4332] animate-spin" />
            <div className="text-sm font-black text-[#1B4332]">
              Reading your Resume / LinkedIn with Gemini...
            </div>
            <div className="text-xs font-semibold text-[#52796F]">
              Extracting background, skills &amp; industries
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-11 h-11 rounded-full bg-[#FFF4EC] text-[#F47C2C] flex items-center justify-center mb-1">
              <FileText className="w-5 h-5" />
            </div>
            <div className="text-sm font-black text-[#1B4332]">
              Drag &amp; drop your Resume or LinkedIn PDF here
            </div>
            <div className="text-xs font-semibold text-[#52796F]">
              or <span className="underline text-[#1B4332]">click to browse</span>{" "}
              · PDF, Word (.docx), TXT, or Screenshot
            </div>
            <div className="text-[11px] font-semibold text-[#52796F]/80 mt-0.5">
              LinkedIn tip: on your profile, tap{" "}
              <strong>Resources → Save to PDF</strong>
            </div>
          </div>
        )}
        <input
          type="file"
          className="hidden"
          accept=".pdf,.docx,.txt,image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) submitProfile({ file: f });
            e.target.value = "";
          }}
        />
      </label>

      {/* Secondary Quick Options: LinkedIn URL or Paste Text */}
      <div className="grid sm:grid-cols-2 gap-2.5">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="Or paste https://linkedin.com/in/..."
            className="flex-1 rounded-full bg-white border border-[#D4E0CE] px-3.5 py-2 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          />
          <button
            type="button"
            disabled={parsing || !linkedinUrl.trim()}
            onClick={() => submitProfile({ linkedinUrl: linkedinUrl.trim() })}
            className="px-3.5 py-2 rounded-full bg-[#EAF2EC] hover:bg-[#DCEFE4] disabled:opacity-50 text-[#1B4332] text-xs font-extrabold cursor-pointer shrink-0"
          >
            Import URL
          </button>
        </div>

        <div className="flex gap-1.5">
          <input
            type="text"
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Or paste LinkedIn About / Experience..."
            className="flex-1 rounded-full bg-white border border-[#D4E0CE] px-3.5 py-2 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          />
          <button
            type="button"
            disabled={parsing || !pastedText.trim()}
            onClick={() => submitProfile({ text: pastedText.trim() })}
            className="px-3.5 py-2 rounded-full bg-[#EAF2EC] hover:bg-[#DCEFE4] disabled:opacity-50 text-[#1B4332] text-xs font-extrabold cursor-pointer shrink-0"
          >
            Extract
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-[#EAF2EC] border border-[#B7D6C1] px-3.5 py-2 text-xs font-extrabold text-[#1B4332] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-[#FFF4EC] border border-[#F5CBA7] px-3.5 py-2 text-xs font-bold text-[#9C4221] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
