"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Sparkles,
  Copy,
  Check,
  Globe,
  Smile,
  PhoneCall,
  Leaf,
  MessageCircle,
  GitBranch,
  ArrowRight,
  Search,
  Loader2,
  ExternalLink,
  AlertCircle,
  FileText,
} from "lucide-react";
import { useApp } from "@/lib/app-store";
import { AttendeeAvatar } from "@/components/attendee-avatar";
import { PhotoPickerButton } from "@/components/photo-picker-button";
import { PersonalityVibe } from "@/types";
import { cn } from "@/lib/utils";

const TONE_LABELS: Record<PersonalityVibe, string> = {
  casual: "Relaxed",
  balanced: "Natural",
  formal: "Polished",
};

const FLOW_STAGES = [
  {
    key: "opening" as const,
    num: "1",
    title: "Opening",
    subtitle: "Establish common ground",
    dot: "bg-[#1B4332]",
    bg: "bg-[#F4F8F2] border-[#DDE8DA]",
  },
  {
    key: "exploration" as const,
    num: "2",
    title: "Exploration",
    subtitle: "Ask about their work & experiences",
    dot: "bg-[#F47C2C]",
    bg: "bg-[#FFF8F2] border-[#F6DFC9]",
  },
  {
    key: "connection" as const,
    num: "3",
    title: "Connection",
    subtitle: "Share your relevant experience",
    dot: "bg-[#2D6A4F]",
    bg: "bg-[#EEF6F0] border-[#D4E7DA]",
  },
  {
    key: "opportunity" as const,
    num: "4",
    title: "Opportunity",
    subtitle: "Explore common interests",
    dot: "bg-[#D99B00]",
    bg: "bg-[#FFFBEC] border-[#F4E3A3]",
  },
  {
    key: "closing" as const,
    num: "5",
    title: "Closing",
    subtitle: "Suggest a natural next step",
    dot: "bg-[#52796F]",
    bg: "bg-[#F5F7F4] border-[#DDE5D7]",
  },
];

function PrepContent() {
  const searchParams = useSearchParams();
  const { profile, attendees, updateAttendee, setRescueModalOpen } = useApp();

  const initialId = searchParams.get("person") || attendees[0]?.id;
  const [selectedId, setSelectedId] = useState(initialId);
  const selected =
    attendees.find((a) => a.id === selectedId) || attendees[0];

  const [tone, setTone] = useState<PersonalityVibe>(
    selected?.personalityVibe || "balanced"
  );
  const [copied, setCopied] = useState(false);

  const [showBioBox, setShowBioBox] = useState(false);
  const [pastedBio, setPastedBio] = useState("");
  const [researching, setResearching] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);

  useEffect(() => {
    if (selected) {
      setTone(selected.personalityVibe);
      setResearchError(null);
      setPastedBio("");
      setShowBioBox(false);
    }
  }, [selected?.id]);

  if (!selected) return null;

  const currentOpener = selected.openers[tone];

  const handleCopy = () => {
    navigator.clipboard?.writeText(currentOpener);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleLiveResearch = async () => {
    setResearching(true);
    setResearchError(null);

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendee: selected,
          profile,
          pastedLinkedinBio: pastedBio.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Live Google research failed.");
      }

      updateAttendee(selected.id, data.patch);
      if (data.patch?.personalityVibe) {
        setTone(data.patch.personalityVibe);
      }
      setShowBioBox(false);
    } catch (err) {
      setResearchError(
        err instanceof Error ? err.message : "Could not run live research."
      );
    } finally {
      setResearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFF3C4] text-[#8D5B00] text-xs font-extrabold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          STEP 02 · PREPARATION BRIEFS
        </div>
        <h1 className="text-3xl font-black tracking-tight text-[#1B4332]">
          Your calm cheat sheet before saying hi
        </h1>
        <p className="text-sm font-medium text-[#52796F] mt-1">
          Pick anyone from your shortlist, run{" "}
          <strong className="text-[#1B4332]">Live Google Research</strong> for
          real company news &amp; personality cues, and dial the opener to their
          vibe.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Person Selector */}
        <div className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0">
          {attendees.map((person) => {
            const active = person.id === selected.id;
            return (
              <button
                key={person.id}
                onClick={() => setSelectedId(person.id)}
                className={cn(
                  "shrink-0 lg:w-full text-left p-3.5 rounded-[1.5rem] border transition-all flex items-center gap-3 cursor-pointer",
                  active
                    ? "bg-white border-[#1B4332] ring-2 ring-[#DCEFE4] shadow-xs"
                    : "bg-white/70 border-[#DDE5D7] hover:bg-white hover:border-[#B7CEB8]"
                )}
              >
                <AttendeeAvatar person={person} className="w-10 h-10 text-xs" />
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-sm text-[#1B4332] truncate flex items-center gap-1.5">
                    {person.name}
                    {person.researchedLive && (
                      <span
                        className="w-2 h-2 rounded-full bg-[#2D6A4F] shrink-0"
                        title="Live researched"
                      />
                    )}
                  </div>
                  <div className="text-xs font-semibold text-[#52796F] truncate">
                    {person.company} · {person.matchScore}%
                  </div>
                </div>
                {person.tier === "connector" && (
                  <span className="hidden sm:inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#FCEAD2] text-[#9C4221]">
                    Bridge
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Networking Brief Card */}
        <div className="lg:col-span-8 space-y-5">
          {/* Person Identity + Live Google Research Bar */}
          <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <AttendeeAvatar
                  person={selected}
                  className="w-14 h-14 text-lg"
                />
                <div>
                  <h2 className="text-2xl font-black text-[#1B4332]">
                    {selected.name}
                  </h2>
                  <p className="text-sm font-bold text-[#52796F]">
                    {selected.role} at{" "}
                    <span className="text-[#1B4332]">{selected.company}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <PhotoPickerButton
                  personName={selected.name}
                  company={selected.company}
                  onPhotoSaved={(photoUrl) =>
                    updateAttendee(selected.id, { photoUrl })
                  }
                />
                <Link
                  href={`/practice?person=${selected.id}`}
                  className="px-4 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  5m Warmup
                </Link>
                <button
                  onClick={() => setRescueModalOpen(true)}
                  className="px-4 py-2.5 rounded-full bg-[#FFF4EC] hover:bg-[#FCE8D8] text-[#9C4221] text-xs font-extrabold flex items-center gap-1.5 border border-[#F5CBA7] cursor-pointer"
                >
                  <Leaf className="w-3.5 h-3.5 text-[#F47C2C]" />
                  5m Breather
                </button>
              </div>
            </div>

            {/* Stage 2 Smart Research Trigger */}
            <div className="rounded-[1.5rem] bg-[#F7F9F4] border border-[#DDE5D7] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="text-xs font-black text-[#1B4332] flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-[#F47C2C]" />
                    Stage 2 Smart Research (Live Google Search)
                    {selected.researchedLive && (
                      <span className="px-2 py-0.5 rounded-full bg-[#DCEFE4] text-[#1B4332] text-[10px]">
                        ✓ Updated Live
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-[#52796F] mt-0.5">
                    Searches the live web for real {selected.company} news &amp;
                    tailors openers to {selected.name.split(" ")[0]}&apos;s
                    style.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowBioBox((v) => !v)}
                    className="px-3 py-2 rounded-full bg-white hover:bg-[#EAF2EC] border border-[#DDE5D7] text-[11px] font-extrabold text-[#406253] flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3 h-3" />
                    {showBioBox ? "Hide Bio" : "+ LinkedIn Bio"}
                  </button>
                  <button
                    type="button"
                    disabled={researching}
                    onClick={handleLiveResearch}
                    className="px-4 py-2 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {researching ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Searching...
                      </>
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5" />
                        Research Live
                      </>
                    )}
                  </button>
                </div>
              </div>

              {showBioBox && (
                <textarea
                  rows={3}
                  value={pastedBio}
                  onChange={(e) => setPastedBio(e.target.value)}
                  placeholder={`Optional: paste ${selected.name}'s LinkedIn "About" section or recent posts so Gemini nails their exact casual/formal personality...`}
                  className="w-full rounded-2xl border border-[#D4E0CE] bg-white px-3.5 py-2.5 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
              )}

              {researchError && (
                <div className="rounded-xl bg-[#FFF4EC] border border-[#F5CBA7] px-3.5 py-2.5 text-xs font-bold text-[#9C4221] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
                  <span>{researchError}</span>
                </div>
              )}
            </div>

            {/* Why Approach Them */}
            <div className="rounded-[1.5rem] bg-[#F4F8F2] border border-[#DDE8DA] p-4 space-y-2">
              <div className="text-xs font-extrabold text-[#2D6A4F] uppercase tracking-wider">
                Why approach {selected.name.split(" ")[0]}?
              </div>
              <ul className="space-y-1.5">
                {selected.whyMeet.map((reason, idx) => (
                  <li
                    key={idx}
                    className="text-sm font-medium text-[#1B4332] flex items-start gap-2.5"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#F47C2C] mt-2 shrink-0" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
              {selected.connectorBridge && (
                <div className="mt-2 pt-2 border-t border-[#D4E4D8] text-xs font-bold text-[#9C4221] flex items-start gap-2">
                  <GitBranch className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
                  <span>{selected.connectorBridge}</span>
                </div>
              )}
            </div>

            {/* Live Web Research + Personality Vibe */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-[1.5rem] bg-[#FAFBF7] border border-[#DDE5D7] p-4 space-y-2">
                <div className="text-xs font-extrabold text-[#2D6A4F] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  FRESH COMPANY NEWS
                </div>
                <p className="text-xs font-medium text-[#406253] leading-relaxed">
                  {selected.recentNews}
                </p>
                {selected.groundingSources &&
                  selected.groundingSources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selected.groundingSources.map((src, idx) => (
                        <a
                          key={idx}
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EAF2EC] hover:bg-[#DCEFE4] text-[10px] font-extrabold text-[#1B4332] max-w-[180px] truncate"
                        >
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{src.title}</span>
                        </a>
                      ))}
                    </div>
                  )}
              </div>

              <div className="rounded-[1.5rem] bg-[#FFFBF0] border border-[#F4E3A3] p-4 space-y-1">
                <div className="text-xs font-extrabold text-[#8D5B00] flex items-center gap-1.5">
                  <Smile className="w-3.5 h-3.5" />
                  VIBE CUE: {TONE_LABELS[selected.personalityVibe].toUpperCase()}
                </div>
                <p className="text-xs font-medium text-[#5C4428] leading-relaxed">
                  {selected.vibeCue}
                </p>
              </div>
            </div>
          </div>

          {/* Personality-Tailored Conversation Opener */}
          <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-[#1B4332] flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#F47C2C]" />
                  Easy Conversation Opener
                </h3>
                <p className="text-xs font-semibold text-[#52796F]">
                  Match {selected.name.split(" ")[0]}&apos;s energy — or pick
                  what feels most comfortable to you.
                </p>
              </div>

              <div className="inline-flex p-1 rounded-full bg-[#E8EFE5] self-start">
                {(["casual", "balanced", "formal"] as PersonalityVibe[]).map(
                  (v) => (
                    <button
                      key={v}
                      onClick={() => setTone(v)}
                      className={cn(
                        "px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer",
                        tone === v
                          ? "bg-white text-[#1B4332] shadow-xs"
                          : "text-[#52796F] hover:text-[#1B4332]"
                      )}
                    >
                      {TONE_LABELS[v]}
                      {v === selected.personalityVibe ? " ★" : ""}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="relative rounded-[1.5rem] bg-[#F4F8F2] border border-[#D4E4D8] p-5">
              <p className="text-base font-bold text-[#1B4332] leading-relaxed pr-10">
                &ldquo;{currentOpener}&rdquo;
              </p>
              <button
                onClick={handleCopy}
                className="absolute top-4 right-4 p-2 rounded-full bg-white hover:bg-[#EAF2EC] border border-[#DDE5D7] text-[#1B4332] cursor-pointer shadow-xs"
                title="Copy opener"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#2D6A4F]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* 5-Stage Conversation Flow */}
          <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-black text-[#1B4332]">
                  Natural 5-Step Conversation Flow
                </h3>
                <p className="text-xs font-semibold text-[#52796F]">
                  A gentle compass — never a script to memorize!
                </p>
              </div>
              <Link
                href={`/practice?person=${selected.id}`}
                className="text-xs font-extrabold text-[#2D6A4F] hover:text-[#F47C2C] flex items-center gap-1 transition-colors"
              >
                Rehearse out loud
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {FLOW_STAGES.map((stage) => (
                <div
                  key={stage.key}
                  className={`rounded-[1.5rem] border p-4 flex items-start gap-3.5 ${stage.bg}`}
                >
                  <div
                    className={`w-7 h-7 rounded-full ${stage.dot} text-white font-black text-xs flex items-center justify-center shrink-0 mt-0.5`}
                  >
                    {stage.num}
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-extrabold text-sm text-[#1B4332]">
                        {stage.title}
                      </span>
                      <span className="text-xs font-bold text-[#52796F]">
                        · {stage.subtitle}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#2F4F3F] mt-0.5 leading-relaxed">
                      {selected.conversationFlow[stage.key]}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PrepPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[#52796F] font-bold">
          Loading networking brief...
        </div>
      }
    >
      <PrepContent />
    </Suspense>
  );
}
