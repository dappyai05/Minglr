"use client";

import React, { useState } from "react";
import {
  Camera,
  Upload,
  Clipboard,
  X,
  Check,
  Search,
  Loader2,
  ExternalLink,
} from "lucide-react";

interface PhotoPickerButtonProps {
  personName: string;
  company?: string;
  onPhotoSaved: (photoDataUrl: string) => void;
  compact?: boolean;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const size = 320;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Canvas unavailable"));
        return;
      }

      const minDim = Math.min(img.width, img.height);
      const sx = (img.width - minDim) / 2;
      const sy = Math.max(0, (img.height - minDim) * 0.25);

      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image"));
    };
    img.src = objectUrl;
  });
}

export function PhotoPickerButton({
  personName,
  company = "",
  onPhotoSaved,
  compact = false,
}: PhotoPickerButtonProps) {
  const [open, setOpen] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [searchingGoogle, setSearchingGoogle] = useState(false);
  const [candidates, setCandidates] = useState<string[]>([]);

  const handleFile = async (file: File) => {
    setError(null);
    try {
      const dataUrl = await compressImageFile(file);
      onPhotoSaved(dataUrl);
      setOpen(false);
    } catch {
      setError("Couldn't read that image file — try PNG or JPG.");
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) await handleFile(file);
        return;
      }
    }
  };

  const searchGoogleCandidates = async () => {
    setSearchingGoogle(true);
    setError(null);
    try {
      const res = await fetch("/api/find-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendees: [{ id: "single", name: personName, company }],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Google Images lookup failed.");
      }
      const list = data.results?.single?.candidates || [];
      if (list.length === 0) {
        setError("No Google Images matches found — try manual paste below!");
      } else {
        setCandidates(list);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setSearchingGoogle(false);
    }
  };

  const googleImagesUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
    `${personName} ${company} LinkedIn`.trim()
  )}`;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        title={`Add or change face photo for ${personName}`}
        className={
          compact
            ? "w-7 h-7 rounded-full bg-white/95 hover:bg-[#FFF3C4] text-[#1B4332] border border-[#DDE5D7] flex items-center justify-center shadow-xs cursor-pointer transition-all"
            : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#EAF2EC] border border-[#DDE5D7] text-[11px] font-extrabold text-[#406253] cursor-pointer transition-all"
        }
      >
        <Camera className="w-3.5 h-3.5" />
        {!compact && <span>Photo</span>}
      </button>

      {open && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget) setOpen(false);
          }}
          onPaste={handlePaste}
          className="fixed inset-0 z-50 bg-[#1B4332]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[#FAFBF7] w-full max-w-sm rounded-[2rem] border border-[#DDE5D7] shadow-2xl p-6 space-y-4 text-left max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-black text-base text-[#1B4332]">
                  Photo for {personName}
                </h3>
                <p className="text-xs font-semibold text-[#52796F]">
                  Pick from Google Images or paste from LinkedIn
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#E8EFE5] text-[#52796F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Google Images Auto-Search Picker */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={searchingGoogle}
                  onClick={searchGoogleCandidates}
                  className="flex-1 py-2.5 px-3.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {searchingGoogle ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Searching Google Images...
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" />
                      Find on Google Images
                    </>
                  )}
                </button>
                <a
                  href={googleImagesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2.5 rounded-full bg-white hover:bg-[#EAF2EC] border border-[#DDE5D7] text-[11px] font-extrabold text-[#1B4332] inline-flex items-center gap-1 shrink-0"
                  title="Open Google Images in a new tab"
                >
                  Open
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {candidates.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-extrabold text-[#52796F]">
                    Tap the right face:
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {candidates.map((src, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          onPhotoSaved(src);
                          setOpen(false);
                        }}
                        className="aspect-square rounded-xl overflow-hidden border-2 border-[#DDE5D7] hover:border-[#F47C2C] cursor-pointer transition-all"
                      >
                        <img
                          src={src}
                          alt={`${personName} option ${i + 1}`}
                          className="w-full h-full object-cover object-top"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Paste from LinkedIn clipboard */}
            <div
              tabIndex={0}
              onPaste={handlePaste}
              className="rounded-2xl bg-[#FFFBF0] border-2 border-dashed border-[#F4E3A3] p-3.5 text-center space-y-1 focus:outline-none focus:ring-2 focus:ring-[#F47C2C]"
            >
              <Clipboard className="w-4 h-4 text-[#F47C2C] mx-auto" />
              <div className="text-xs font-black text-[#1B4332]">
                Or copy from LinkedIn &amp; press Cmd + V here
              </div>
            </div>

            {/* 3. Upload / Drag file */}
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              className="block rounded-2xl bg-white hover:bg-[#EAF2EC] border border-[#DDE5D7] p-3 text-center cursor-pointer transition-all"
            >
              <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#1B4332]">
                <Upload className="w-4 h-4 text-[#2D6A4F]" />
                Drag or upload headshot image
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
            </label>

            {/* 4. Paste image URL */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!urlInput.trim().startsWith("http")) {
                  setError("Please paste a valid https:// image URL.");
                  return;
                }
                onPhotoSaved(urlInput.trim());
                setOpen(false);
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Or paste image URL (https://...)"
                className="flex-1 rounded-full bg-white border border-[#D4E0CE] px-3.5 py-2 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-xs font-extrabold cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                Use
              </button>
            </form>

            {error && (
              <div className="text-xs font-bold text-[#9C4221]">{error}</div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
