"use client";

import React, { useEffect, useState } from "react";
import {
  ImagePlus,
  Loader2,
  X,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { useApp } from "@/lib/app-store";

export function AutoFindFacesButton() {
  const { attendees, updateAttendee } = useApp();

  const [serperReady, setSerperReady] = useState<boolean | null>(null);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [serperKeyInput, setSerperKeyInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [searching, setSearching] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ai-status")
      .then((r) => r.json())
      .then((d) => setSerperReady(Boolean(d.serperConfigured)))
      .catch(() => setSerperReady(false));
  }, []);

  const missingPhotos = attendees.filter((a) => !a.photoUrl);

  const runBatchPhotoLookup = async () => {
    const targets = missingPhotos.length > 0 ? missingPhotos : attendees;
    if (targets.length === 0) return;

    setSearching(true);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch("/api/find-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendees: targets.slice(0, 20).map((a) => ({
            id: a.id,
            name: a.name,
            company: a.company,
            role: a.role,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "MISSING_SERPER_KEY") {
          setSerperReady(false);
          setShowKeyModal(true);
          return;
        }
        throw new Error(data.error || "Could not fetch Google Images photos.");
      }

      const results = data.results as Record<
        string,
        { bestUrl: string | null; candidates: string[] }
      >;

      let applied = 0;
      for (const [id, info] of Object.entries(results)) {
        if (info?.bestUrl) {
          updateAttendee(id, { photoUrl: info.bestUrl });
          applied += 1;
        }
      }

      setFeedback(
        applied > 0
          ? `Found ${applied} face ${applied === 1 ? "photo" : "photos"} from Google Images!`
          : "No matching photos found on Google Images for these names."
      );
      setTimeout(() => setFeedback(null), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setSearching(false);
    }
  };

  const handleSaveKeyAndRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKey(true);
    setError(null);
    try {
      const res = await fetch("/api/save-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyName: "SERPER_API_KEY",
          apiKey: serperKeyInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save Serper key.");
      setSerperReady(true);
      setSerperKeyInput("");
      setShowKeyModal(false);
      await runBatchPhotoLookup();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save key.");
    } finally {
      setSavingKey(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={searching}
        onClick={() => {
          if (serperReady === false) {
            setShowKeyModal(true);
          } else {
            runBatchPhotoLookup();
          }
        }}
        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FFF4EC] hover:bg-[#FCE8D8] border border-[#F5CBA7] text-[#9C4221] text-xs font-extrabold cursor-pointer transition-all disabled:opacity-60 shrink-0"
      >
        {searching ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F47C2C]" />
            Finding faces on Google Images...
          </>
        ) : (
          <>
            <ImagePlus className="w-3.5 h-3.5 text-[#F47C2C]" />
            {missingPhotos.length > 0
              ? `Auto-Find ${missingPhotos.length} Faces`
              : "Refresh Faces (Google Images)"}
          </>
        )}
      </button>

      {feedback && (
        <span className="text-[11px] font-extrabold text-[#2D6A4F] inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {feedback}
        </span>
      )}
      {error && !showKeyModal && (
        <span className="text-[11px] font-bold text-[#9C4221] inline-flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" />
          {error}
        </span>
      )}

      {/* Friendly Serper Setup Modal */}
      {showKeyModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowKeyModal(false);
          }}
          className="fixed inset-0 z-50 bg-[#1B4332]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveKeyAndRun}
            className="bg-[#FAFBF7] w-full max-w-md rounded-[2rem] border border-[#DDE5D7] shadow-2xl p-6 space-y-4 text-left"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF3C4] text-[#8D5B00] text-[11px] font-extrabold mb-1.5">
                  <KeyRound className="w-3 h-3" />
                  2,500 Free Google Images Lookups
                </div>
                <h3 className="font-black text-lg text-[#1B4332] leading-tight">
                  Connect Serper.dev to Auto-Find Faces
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="p-1.5 rounded-full hover:bg-[#E8EFE5] text-[#52796F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="text-xs font-semibold text-[#406253] space-y-1.5 list-decimal list-inside bg-white rounded-2xl border border-[#DDE5D7] p-4">
              <li>
                Open{" "}
                <a
                  href="https://serper.dev"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#1B4332] underline inline-flex items-center gap-0.5 font-extrabold"
                >
                  serper.dev
                  <ExternalLink className="w-3 h-3" />
                </a>{" "}
                and sign in with Google (no credit card).
              </li>
              <li>Copy your free API key from the dashboard.</li>
              <li>Paste it below — minglr saves it locally and finds faces!</li>
            </ol>

            <input
              type="password"
              value={serperKeyInput}
              onChange={(e) => setSerperKeyInput(e.target.value)}
              placeholder="Paste your Serper API key here..."
              className="w-full rounded-full bg-white border border-[#D4E0CE] px-4 py-2.5 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#F47C2C]"
            />

            {error && (
              <div className="text-xs font-bold text-[#9C4221]">{error}</div>
            )}

            <button
              type="submit"
              disabled={savingKey || !serperKeyInput.trim()}
              className="w-full py-3 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer transition-all"
            >
              {savingKey ? "Connecting..." : "Connect Key & Auto-Find Faces"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
