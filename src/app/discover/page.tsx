"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  Upload,
  Link2,
  Search,
  Sparkles,
  Users,
  GitBranch,
  CheckCircle2,
  Star,
  PhoneCall,
  ArrowRight,
  Image as ImageIcon,
  FileSpreadsheet,
  Wand2,
  Loader2,
  AlertCircle,
  RotateCcw,
  KeyRound,
  UserCircle2,
  FileText,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import { useApp } from "@/lib/app-store";
import { AttendeeAvatar } from "@/components/attendee-avatar";
import { ResumeDropzone } from "@/components/resume-dropzone";
import { AutoFindFacesButton } from "@/components/auto-find-faces-button";
import { Attendee, AttendeeTier } from "@/types";
import { cn } from "@/lib/utils";

export default function DiscoverPage() {
  const {
    profile,
    updateProfile,
    attendees,
    addAttendees,
    replaceAttendees,
    resetToSampleEvent,
    toggleMet,
    toggleShortlist,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AttendeeTier | "all">("direct");
  const [search, setSearch] = useState("");
  const [showImporter, setShowImporter] = useState(false);
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [pasteInput, setPasteInput] = useState("");
  const [linkedinUrlsInput, setLinkedinUrlsInput] = useState("");
  const [replaceMode, setReplaceMode] = useState(true);

  // Inline Matching Profile / LinkedIn upload state
  const [aspirationsInput, setAspirationsInput] = useState(profile.aspirations);
  const [eventGoalInput, setEventGoalInput] = useState(profile.eventGoal);
  const [industriesInput, setIndustriesInput] = useState(
    profile.industries.join(", ")
  );
  const [profileStatusMsg, setProfileStatusMsg] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ai-status")
      .then((r) => r.json())
      .then((d) => setAiConfigured(Boolean(d.configured)))
      .catch(() => setAiConfigured(false));
  }, []);

  const directList = attendees.filter((a) => a.tier === "direct");
  const connectorList = attendees.filter((a) => a.tier === "connector");
  const directoryList = attendees.filter((a) => a.tier === "directory");

  const filtered = attendees.filter((a) => {
    const matchesTab = activeTab === "all" ? true : a.tier === activeTab;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.company.toLowerCase().includes(q) ||
      a.role.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q));
    return matchesTab && matchesSearch;
  });

  const runLiveImport = async (opts: {
    file?: File;
    text?: string;
    url?: string;
    linkedinUrls?: string;
    forceAppend?: boolean;
  }) => {
    setImporting(true);
    setImportError(null);
    setImportMessage(null);

    try {
      const formData = new FormData();
      formData.append("profile", JSON.stringify(profile));
      if (opts.file) formData.append("file", opts.file);
      if (opts.url) formData.append("url", opts.url);
      if (opts.text) formData.append("text", opts.text);
      if (opts.linkedinUrls) formData.append("linkedinUrls", opts.linkedinUrls);

      const res = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Import failed.");
      }

      const extracted = data.attendees as Attendee[];
      if (replaceMode && !opts.forceAppend) {
        replaceAttendees(extracted);
      } else {
        addAttendees(extracted);
      }

      const directCount = extracted.filter((a) => a.tier === "direct").length;
      const connCount = extracted.filter((a) => a.tier === "connector").length;

      setPasteInput("");
      setLinkedinUrlsInput("");
      setActiveTab(directCount > 0 ? "direct" : "all");
      setImportMessage(
        `Gemini analyzed "${data.sourceSummary}" — found ${extracted.length} ${
          extracted.length === 1 ? "person" : "people"
        } (${directCount} Top Direct Matches · ${connCount} Super-Connectors)!`
      );
      setShowImporter(false);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setImporting(false);
    }
  };

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKey(true);
    setKeyError(null);
    try {
      const res = await fetch("/api/save-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKeyInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save key.");
      setAiConfigured(true);
      setApiKeyInput("");
      setImportError(null);
      setImportMessage("Gemini API key saved! Live AI is now active.");
    } catch (err) {
      setKeyError(err instanceof Error ? err.message : "Could not save key.");
    } finally {
      setSavingKey(false);
    }
  };

  useEffect(() => {
    setAspirationsInput(profile.aspirations);
    setEventGoalInput(profile.eventGoal);
    setIndustriesInput(profile.industries.join(", "));
  }, [profile]);

  const handleSaveGoalsAndRerank = async (shouldRerank: boolean) => {
    const updatedProfile = {
      ...profile,
      aspirations: aspirationsInput.trim() || profile.aspirations,
      eventGoal: eventGoalInput.trim() || profile.eventGoal,
      industries: industriesInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    updateProfile(updatedProfile);
    setProfileStatusMsg("Saved your goals & matching profile!");

    if (shouldRerank && attendees.length > 0) {
      // Send current attendees back through /api/import with the newly updated profile!
      const serialized = attendees
        .map(
          (a) =>
            `${a.name} | ${a.role} | ${a.company} | ${a.location} | ${a.whyMeet.join("; ")}`
        )
        .join("\n");

      setImporting(true);
      setImportError(null);
      try {
        const formData = new FormData();
        formData.append("profile", JSON.stringify(updatedProfile));
        formData.append("text", serialized);
        const res = await fetch("/api/import", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Re-ranking failed.");
        replaceAttendees(data.attendees as Attendee[]);
        setShowProfileSetup(false);
        setImportMessage(
          `Re-ranked all ${data.attendees.length} attendees for your updated LinkedIn profile & goals!`
        );
      } catch (err) {
        setProfileError(
          err instanceof Error ? err.message : "Could not re-rank right now."
        );
      } finally {
        setImporting(false);
      }
    }
  };

  const handleDropFile = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      runLiveImport({ file: droppedFile });
    }
  };

  const handlePasteSubmit = () => {
    const trimmed = pasteInput.trim();
    if (!trimmed) {
      setImportError(
        "Paste an event URL, attendee LinkedIn URL(s), or a list of names/roles first!"
      );
      return;
    }
    if (/linkedin\.com\/in\//i.test(trimmed)) {
      runLiveImport({ linkedinUrls: trimmed });
    } else if (/^https?:\/\//i.test(trimmed)) {
      runLiveImport({ url: trimmed });
    } else {
      runLiveImport({ text: trimmed });
    }
  };

  const handleLinkedInQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkedinUrlsInput.trim();
    if (!trimmed || !/linkedin\.com\/in\//i.test(trimmed)) {
      setImportError(
        "Paste at least one LinkedIn profile URL (e.g. https://www.linkedin.com/in/username)."
      );
      return;
    }
    runLiveImport({ linkedinUrls: trimmed, forceAppend: true });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#E4EFE7] text-[#1B4332] text-xs font-extrabold">
              <Compass className="w-3.5 h-3.5" />
              STEP 01 · DISCOVERY
            </span>
            {aiConfigured === true && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCEFE4] text-[#1B4332] text-[11px] font-extrabold">
                <span className="w-2 h-2 rounded-full bg-[#2D6A4F]" />
                Gemini AI Connected
              </span>
            )}
            {aiConfigured === false && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF3C4] text-[#8D5B00] text-[11px] font-extrabold">
                <KeyRound className="w-3 h-3" />
                Add free Gemini key in .env.local
              </span>
            )}
          </div>
          <h1 className="text-3xl font-black tracking-tight text-[#1B4332]">
            Who&apos;s worth saying hello to?
          </h1>
          <p className="text-sm font-medium text-[#52796F] mt-1">
            Upload any event list — Gemini ranks your top direct targets{" "}
            <em>and</em> spotlights warm Super-Connectors who can open doors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <AutoFindFacesButton />
          <button
            onClick={() => {
              resetToSampleEvent();
              setImportMessage("Restored sample SEA FinTech Mixer guest list.");
            }}
            className="p-3 rounded-full bg-white hover:bg-[#EAF2EC] border border-[#DDE5D7] text-[#52796F] hover:text-[#1B4332] cursor-pointer transition-all"
            title="Reset to sample MBA event"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setShowImporter((v) => !v);
              setImportError(null);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white font-extrabold text-sm shadow-xs cursor-pointer transition-all"
          >
            <Upload className="w-4 h-4" />
            {showImporter ? "Hide Importer" : "Import Guest List"}
          </button>
        </div>
      </div>

      {/* Easy In-Browser Gemini Key Setup Card (shown until key is saved) */}
      {aiConfigured === false && (
        <form
          onSubmit={handleSaveApiKey}
          className="rounded-[2rem] bg-[#FFFBF0] border-2 border-[#F4E3A3] p-5 space-y-3 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-sm font-black text-[#1B4332] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#F47C2C]" />
                Paste your free Gemini API key to turn on Live AI
              </div>
              <p className="text-xs font-semibold text-[#5C4428] mt-0.5">
                Saved privately to <code className="font-mono">.env.local</code>{" "}
                on your Mac — works immediately with no restart!
              </p>
            </div>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-extrabold text-[#1B4332] underline shrink-0"
            >
              Get free key →
            </a>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Paste key here (starts with AIza...)"
              className="flex-1 rounded-full bg-white border border-[#E5D394] px-4 py-2.5 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#F47C2C]"
            />
            <button
              type="submit"
              disabled={savingKey || !apiKeyInput.trim()}
              className="px-6 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer shrink-0"
            >
              {savingKey ? "Connecting..." : "Connect Key"}
            </button>
          </div>

          {keyError && (
            <div className="text-xs font-bold text-[#9C4221]">{keyError}</div>
          )}
        </form>
      )}

      {/* STEP 1A: YOUR MATCHING PROFILE (LinkedIn Upload + Goals & Aspirations) */}
      <div className="rounded-[2rem] bg-white border border-[#DDE5D7] shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowProfileSetup((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAFBF7] transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#1B4332] text-[#F6D55C] font-black text-xs flex items-center justify-center shrink-0">
              <UserCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black text-[#1B4332]">
                  Matching for: {profile.name}
                </span>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EAF2EC] text-[#2D6A4F]">
                  {profile.industries.slice(0, 3).join(" · ")}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#52796F] truncate mt-0.5">
                Goal: {profile.eventGoal}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F3F5EF] text-xs font-extrabold text-[#1B4332] shrink-0">
            {showProfileSetup ? "Done" : "Upload LinkedIn & Goals"}
            {showProfileSetup ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        {showProfileSetup && (
          <div className="px-5 pb-6 pt-2 border-t border-[#EBF0E7] space-y-5">
            {/* Drag & Drop LinkedIn PDF / Word Resume + URL */}
            <ResumeDropzone
              compact
              currentLinkedinUrl={profile.linkedinProfileUrl}
              onProfileParsed={(patch, sourceName) => {
                const merged = {
                  ...profile,
                  ...patch,
                  aspirations:
                    patch.aspirations || aspirationsInput || profile.aspirations,
                  eventGoal: eventGoalInput || profile.eventGoal,
                };
                updateProfile(merged);
                setProfileStatusMsg(
                  `Updated profile for ${merged.name} from ${sourceName}! Click "Save & Re-Rank Room" to re-score everyone.`
                );
              }}
            />

            {/* Editable Aspirations, Target Industries & Event Goal */}
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-extrabold text-[#52796F] uppercase mb-1">
                  Target Industries (comma-separated)
                </label>
                <input
                  type="text"
                  value={industriesInput}
                  onChange={(e) => setIndustriesInput(e.target.value)}
                  placeholder="e.g. Brand Marketing, FinTech, Venture Capital"
                  className="w-full rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-3.5 py-2 text-xs font-bold text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[#52796F] uppercase mb-1">
                  Career Aspirations
                </label>
                <textarea
                  rows={2}
                  value={aspirationsInput}
                  onChange={(e) => setAspirationsInput(e.target.value)}
                  className="w-full rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-3.5 py-2 text-xs font-medium text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[#52796F] uppercase mb-1">
                  What do you want from THIS event?
                </label>
                <textarea
                  rows={2}
                  value={eventGoalInput}
                  onChange={(e) => setEventGoalInput(e.target.value)}
                  className="w-full rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-3.5 py-2 text-xs font-medium text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-xs font-bold">
                {profileStatusMsg && (
                  <span className="text-[#2D6A4F]">✓ {profileStatusMsg}</span>
                )}
                {profileError && (
                  <span className="text-[#9C4221]">{profileError}</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveGoalsAndRerank(false)}
                  className="px-4 py-2 rounded-full bg-[#EAF2EC] hover:bg-[#DCEFE4] text-[#1B4332] text-xs font-extrabold cursor-pointer"
                >
                  Save Goals
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => handleSaveGoalsAndRerank(true)}
                  className="px-5 py-2 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Re-Ranking...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      Save &amp; Re-Rank Room
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Add Attendee via LinkedIn URL(s) */}
      <form
        onSubmit={handleLinkedInQuickAdd}
        className="rounded-[2rem] bg-white border border-[#DDE5D7] p-4 sm:px-5 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3"
      >
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-full bg-[#EAF2EC] text-[#1B4332] flex items-center justify-center">
            <Link2 className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-[#1B4332]">
              Add Attendee via LinkedIn URL
            </div>
            <div className="text-[11px] font-semibold text-[#52796F]">
              Paste 1 or multiple LinkedIn profile links
            </div>
          </div>
        </div>
        <input
          type="text"
          value={linkedinUrlsInput}
          onChange={(e) => setLinkedinUrlsInput(e.target.value)}
          disabled={importing}
          placeholder="https://www.linkedin.com/in/attendee-name (paste one or more separated by spaces or commas)"
          className="flex-1 rounded-full border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-2.5 text-sm text-[#1B4332] placeholder:text-[#7D9B8D] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
        />
        <button
          type="submit"
          disabled={importing || !linkedinUrlsInput.trim()}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2D6A4F] hover:bg-[#1B4332] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer transition-all"
        >
          {importing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              Add &amp; Rank
            </>
          )}
        </button>
      </form>

      {/* Magic "Paste Anything" Importer Drawer — Full Drag & Drop Enabled */}
      {showImporter && (
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDragging) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.currentTarget === e.target) setIsDragging(false);
          }}
          onDrop={handleDropFile}
          className={cn(
            "relative rounded-[2rem] border-2 border-dashed p-6 space-y-4 shadow-xs transition-all",
            isDragging
              ? "bg-[#EAF2EC] border-[#1B4332] ring-4 ring-[#DCEFE4]"
              : "bg-white border-[#A8C4B0]"
          )}
        >
          {isDragging && (
            <div className="pointer-events-none absolute inset-0 z-10 rounded-[2rem] bg-[#1B4332]/90 text-white flex flex-col items-center justify-center gap-2 p-6 text-center">
              <Upload className="w-10 h-10 text-[#F6D55C] animate-bounce" />
              <div className="text-xl font-black">
                Drop your file right here!
              </div>
              <div className="text-xs font-semibold text-[#B7E4C7]">
                Excel, CSV, PDF, or Screenshot — Gemini will read &amp; rank it
                instantly
              </div>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-[#1B4332] flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-[#F47C2C]" />
                Real AI &ldquo;Paste Anything&rdquo; Importer
              </h2>
              <p className="text-xs font-semibold text-[#52796F] mt-0.5">
                Upload Excel, CSV, PDF, or a screenshot — or paste a public
                event URL / copied guest list.
              </p>
            </div>

            <div className="inline-flex p-1 rounded-full bg-[#E8EFE5] self-start">
              <button
                type="button"
                onClick={() => setReplaceMode(true)}
                className={cn(
                  "px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer",
                  replaceMode
                    ? "bg-white text-[#1B4332] shadow-xs"
                    : "text-[#52796F]"
                )}
              >
                New Event List
              </button>
              <button
                type="button"
                onClick={() => setReplaceMode(false)}
                className={cn(
                  "px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer",
                  !replaceMode
                    ? "bg-white text-[#1B4332] shadow-xs"
                    : "text-[#52796F]"
                )}
              >
                Add to Current
              </button>
            </div>
          </div>

          {importing ? (
            <div className="rounded-[1.5rem] bg-[#F4F8F2] border border-[#DDE8DA] p-8 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#1B4332] animate-spin mx-auto" />
              <div className="font-black text-base text-[#1B4332]">
                Gemini is reading your list &amp; ranking attendees...
              </div>
              <p className="text-xs font-semibold text-[#52796F]">
                Spotting Direct Matches, Super-Connectors, and tailoring
                openers to your MBA profile. Usually takes 5–12 seconds!
              </p>
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-3 gap-3">
                <label className="rounded-[1.5rem] bg-[#F7F9F4] hover:bg-[#EAF2EC] border border-[#DDE5D7] hover:border-[#2D6A4F] p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all">
                  <FileSpreadsheet className="w-6 h-6 text-[#2D6A4F] mb-1.5" />
                  <span className="text-xs font-extrabold text-[#1B4332]">
                    Excel / CSV / PDF
                  </span>
                  <span className="text-[11px] font-semibold text-[#52796F] mt-0.5">
                    Drag &amp; drop here or click
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept=".csv,.xlsx,.xls,.pdf,.txt"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) runLiveImport({ file: f });
                      e.target.value = "";
                    }}
                  />
                </label>

                <label className="rounded-[1.5rem] bg-[#F7F9F4] hover:bg-[#FFF8DD] border border-[#DDE5D7] hover:border-[#F6D55C] p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all">
                  <ImageIcon className="w-6 h-6 text-[#D97706] mb-1.5" />
                  <span className="text-xs font-extrabold text-[#1B4332]">
                    App Screenshot
                  </span>
                  <span className="text-[11px] font-semibold text-[#52796F] mt-0.5">
                    PNG / JPG from Whova or Luma
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) runLiveImport({ file: f });
                      e.target.value = "";
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setPasteInput(
                      "Sarah Tan - VP Product, Airwallex\nDevon Brooks - Partner, Sequoia SEA\nNadia Kusuma - Head of Risk, Xendit\nLiam O'Connor - MBA Recruiting Lead, Stripe APAC\nMei Ling Zhou - Founder & CEO, PocketLedger AI"
                    )
                  }
                  className="rounded-[1.5rem] bg-[#F7F9F4] hover:bg-[#FFF4EC] border border-[#DDE5D7] hover:border-[#F47C2C] p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
                >
                  <Link2 className="w-6 h-6 text-[#F47C2C] mb-1.5" />
                  <span className="text-xs font-extrabold text-[#1B4332]">
                    Fill Sample Guest Text
                  </span>
                  <span className="text-[11px] font-semibold text-[#52796F] mt-0.5">
                    Quick test with 5 real-style guests
                  </span>
                </button>
              </div>

              <div className="space-y-2">
                <textarea
                  rows={3}
                  value={pasteInput}
                  onChange={(e) => setPasteInput(e.target.value)}
                  placeholder="Paste attendee LinkedIn URLs (https://www.linkedin.com/in/...), a public event URL (https://lu.ma/...), OR raw attendee names, titles & companies..."
                  className="w-full rounded-[1.5rem] border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-3 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handlePasteSubmit}
                    className="px-6 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Extract &amp; Rank with Gemini
                  </button>
                </div>
              </div>
            </>
          )}

          {importError && (
            <div className="rounded-2xl bg-[#FFF4EC] border border-[#F5CBA7] p-4 text-xs font-bold text-[#9C4221] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div>{importError}</div>
                {aiConfigured === false && (
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block underline text-[#1B4332]"
                  >
                    Get a free Gemini API key at Google AI Studio →
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {importMessage && (
        <div className="rounded-2xl bg-[#EAF2EC] border border-[#B7D6C1] px-4 py-3 text-sm font-extrabold text-[#1B4332] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
          <span>{importMessage}</span>
        </div>
      )}

      {/* Tier Filter Pills + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab("direct")}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer",
              activeTab === "direct"
                ? "bg-[#1B4332] text-white shadow-xs"
                : "bg-white border border-[#DDE5D7] text-[#406253] hover:bg-[#EAF2EC]"
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Top Direct Matches ({directList.length})
          </button>

          <button
            onClick={() => setActiveTab("connector")}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer",
              activeTab === "connector"
                ? "bg-[#F47C2C] text-white shadow-xs"
                : "bg-white border border-[#DDE5D7] text-[#406253] hover:bg-[#FFF4EC]"
            )}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Super-Connectors ({connectorList.length})
          </button>

          <button
            onClick={() => setActiveTab("directory")}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer",
              activeTab === "directory"
                ? "bg-[#2D6A4F] text-white"
                : "bg-white border border-[#DDE5D7] text-[#406253] hover:bg-[#EAF2EC]"
            )}
          >
            <Users className="w-3.5 h-3.5" />
            Full Directory ({directoryList.length})
          </button>

          <button
            onClick={() => setActiveTab("all")}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer",
              activeTab === "all"
                ? "bg-[#1B4332] text-white"
                : "bg-white border border-[#DDE5D7] text-[#406253] hover:bg-[#EAF2EC]"
            )}
          >
            Everyone ({attendees.length})
          </button>
        </div>

        <div className="relative md:w-64">
          <Search className="w-4 h-4 text-[#52796F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, company..."
            className="w-full rounded-full bg-white border border-[#DDE5D7] pl-10 pr-4 py-2 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          />
        </div>
      </div>

      {/* Explainer Callout when viewing Super-Connectors */}
      {activeTab === "connector" && (
        <div className="rounded-[1.75rem] bg-[#FFF4EC] border border-[#F5CBA7] p-4 text-sm text-[#7C3414] flex items-start gap-3">
          <GitBranch className="w-5 h-5 text-[#F47C2C] shrink-0 mt-0.5" />
          <div>
            <strong>Why we never disregard the rest of the room:</strong> These
            folks aren&apos;t in your exact target role, but they sit one warm
            handshake away from dozens of people who are!
          </div>
        </div>
      )}

      {/* Attendee Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((person) => (
          <div
            key={person.id}
            className={cn(
              "rounded-[2rem] bg-white border p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4",
              person.met
                ? "border-[#95D5B2] bg-[#F4FAF6]"
                : "border-[#DDE5D7]"
            )}
          >
            <div className="space-y-3.5">
              {/* Top Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <AttendeeAvatar person={person} className="w-12 h-12 text-sm" />
                  <div className="min-w-0">
                    <h3 className="font-black text-base text-[#1B4332] truncate">
                      {person.name}
                    </h3>
                    <p className="text-xs font-bold text-[#52796F] truncate">
                      {person.role} ·{" "}
                      <span className="text-[#1B4332]">{person.company}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-extrabold",
                      person.tier === "direct"
                        ? "bg-[#FFF3C4] text-[#8D5B00]"
                        : person.tier === "connector"
                        ? "bg-[#FCEAD2] text-[#9C4221]"
                        : "bg-[#E8EFE5] text-[#406253]"
                    )}
                  >
                    {person.matchScore}%
                  </span>
                  <button
                    onClick={() => toggleShortlist(person.id)}
                    title={
                      person.shortlisted
                        ? "In your shortlist"
                        : "Add to shortlist"
                    }
                    className={cn(
                      "p-1.5 rounded-full cursor-pointer transition-colors",
                      person.shortlisted
                        ? "text-[#F47C2C] bg-[#FFF4EC]"
                        : "text-[#B5C6B8] hover:text-[#F47C2C] hover:bg-[#F3F5EF]"
                    )}
                  >
                    <Star
                      className="w-4 h-4"
                      fill={person.shortlisted ? "currentColor" : "none"}
                    />
                  </button>
                </div>
              </div>

              {/* Connector Bridge Callout */}
              {person.connectorBridge && (
                <div className="rounded-2xl bg-[#FFF4EC] border border-[#F5CBA7]/70 px-3.5 py-2.5 text-xs text-[#7C3414]">
                  <span className="font-black text-[#C25410]">
                    🌿 Bridge Value:{" "}
                  </span>
                  {person.connectorBridge}
                </div>
              )}

              {/* Why Meet Bullets */}
              <ul className="space-y-1.5">
                {person.whyMeet.map((reason, idx) => (
                  <li
                    key={idx}
                    className="text-xs font-medium text-[#406253] flex items-start gap-2 leading-relaxed"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F] mt-1.5 shrink-0" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>

              {/* Tags + Vibe Pill */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#FFF8DD] text-[#8D5B00] border border-[#F6D55C]/70">
                  Vibe: {person.personalityVibe}
                </span>
                {person.researchedLive && (
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#DCEFE4] text-[#1B4332]">
                    ✓ Web Researched
                  </span>
                )}
                {person.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F3F5EF] text-[#52796F]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-3 border-t border-[#EBF0E7] flex items-center justify-between gap-2">
              <button
                onClick={() => toggleMet(person.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all",
                  person.met
                    ? "bg-[#DCEFE4] text-[#1B4332]"
                    : "bg-[#F3F5EF] text-[#52796F] hover:bg-[#E4EFE7]"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {person.met ? "Met!" : "Mark Met"}
              </button>

              <div className="flex items-center gap-2">
                <Link
                  href={`/practice?person=${person.id}`}
                  className="px-3 py-1.5 rounded-full bg-[#EAF2EC] hover:bg-[#DCEFE4] text-[#1B4332] text-xs font-extrabold flex items-center gap-1"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  Warmup
                </Link>
                <Link
                  href={`/prep?person=${person.id}`}
                  className="px-3.5 py-1.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-xs font-extrabold flex items-center gap-1"
                >
                  Brief
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
