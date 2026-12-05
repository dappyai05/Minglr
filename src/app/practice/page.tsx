"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Zap,
  Award,
  AlertCircle,
  MessageSquare,
  RotateCcw,
  Clock,
  Lightbulb,
  ArrowLeft,
  Search,
  Play,
  PhoneIncoming,
  CheckCircle2,
  Smile,
  Loader2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useApp } from "@/lib/app-store";
import { Attendee, PersonalityVibe, PracticeEvaluation } from "@/types";
import { AttendeeAvatar } from "@/components/attendee-avatar";
import { PhotoPickerButton } from "@/components/photo-picker-button";
import { AutoFindFacesButton } from "@/components/auto-find-faces-button";
import { cn } from "@/lib/utils";

interface ChatMsg {
  sender: "ai" | "user";
  text: string;
}

interface FlowStep {
  cue: string;
  statement: string;
}

interface LiveTip {
  vibeBadge: string;
  readTheRoom: string;
  opener: string;
  pivot: string;
  exit: string;
  flow?: {
    opening?: FlowStep;
    exploration?: FlowStep;
    connection?: FlowStep;
    opportunity?: FlowStep;
    closing?: FlowStep;
  };
}

interface SituationOption {
  id: string;
  emoji: string;
  label: string;
  sublabel: string;
}

const SITUATION_OPTIONS: SituationOption[] = [
  {
    id: "lunch",
    emoji: "🍽️",
    label: "Having lunch / eating",
    sublabel: "Seated at a table or holding a plate",
  },
  {
    id: "coffee",
    emoji: "☕",
    label: "Near coffee / drinks bar",
    sublabel: "Getting a refill or standing nearby",
  },
  {
    id: "panel",
    emoji: "🎤",
    label: "Just finished a talk / panel",
    sublabel: "Stepping off stage or wrapping Q&A",
  },
  {
    id: "solo",
    emoji: "📱",
    label: "Standing alone / checking phone",
    sublabel: "Between chats with an open moment",
  },
  {
    id: "group",
    emoji: "👥",
    label: "Chatting in a small group",
    sublabel: "2–3 people talking in an open circle",
  },
  {
    id: "entrance",
    emoji: "🚶",
    label: "Near the entrance / registration",
    sublabel: "Just arrived or grabbing a name badge",
  },
];

const VIBE_LABEL: Record<PersonalityVibe, string> = {
  casual: "Relaxed & Casual",
  balanced: "Warm & Natural",
  formal: "Polished & Executive",
};

function buildInitialReply(person: Attendee): string {
  if (person.personalityVibe === "casual") {
    return `Hey there! Grabbing a breather from the crowd too? I'm ${person.name.split(" ")[0]} — what brings you out tonight?`;
  }
  if (person.personalityVibe === "formal") {
    return `Good evening, nice to meet you. I'm ${person.name} from ${person.company}. Are you enjoying the event so far?`;
  }
  return `Hi! Nice to meet you — I'm ${person.name.split(" ")[0]} over at ${person.company}. What have you been working on lately?`;
}

function formatTimer(secs: number) {
  const s = Math.max(0, secs);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

function PracticeAndLiveContent() {
  const searchParams = useSearchParams();
  const {
    profile,
    setDefaultRescueMode,
    attendees,
    updateAttendee,
    rescueTimer,
    startRescueTimer,
    dismissRescueTimer,
  } = useApp();

  const personFromQuery = searchParams.get("person");

  // STAGE 1: Entry Gate -> null (shows ONLY "1. Practice" and "2. Live at event")
  const [entryMode, setEntryMode] = useState<"practice" | "live" | null>(
    personFromQuery ? "practice" : null
  );

  // STAGE 2: Face-First People Grid
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(
    personFromQuery || null
  );
  const [faceSearch, setFaceSearch] = useState("");

  const selected = attendees.find((a) => a.id === selectedPersonId) || null;

  // STAGE 3A: Live at Event state (Real Gemini /api/live-coach)
  const [chosenSituation, setChosenSituation] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [customSituationInput, setCustomSituationInput] = useState("");
  const [isDictating, setIsDictating] = useState(false);
  const [liveTip, setLiveTip] = useState<LiveTip | null>(null);
  const [loadingLiveTip, setLoadingLiveTip] = useState(false);
  const [liveTipError, setLiveTipError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [completedFlowSteps, setCompletedFlowSteps] = useState<string[]>([]);
  const [showLockScreenPreview, setShowLockScreenPreview] = useState(false);
  const [sendLockScreenSms, setSendLockScreenSms] = useState(true);

  // STAGE 3B: Practice Warmup state (Real Gemini Voice & Text + Real Evaluation)
  const [channel, setChannel] = useState<"voice" | "text">("voice");
  const [callActive, setCallActive] = useState(false);
  const [voiceOutputOn, setVoiceOutputOn] = useState(true);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [callSeconds, setCallSeconds] = useState(300);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<PracticeEvaluation | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsAiSpeaking(false);
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListeningVoice(false);
  };

  const speakText = (text: string, autoListenAfter = false) => {
    if (
      !voiceOutputOn ||
      typeof window === "undefined" ||
      !("speechSynthesis" in window)
    ) {
      if (autoListenAfter) startVoiceTurn();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.03;
    utter.pitch = 1.0;
    utter.onstart = () => setIsAiSpeaking(true);
    utter.onend = () => {
      setIsAiSpeaking(false);
      if (autoListenAfter) {
        startVoiceTurn();
      }
    };
    utter.onerror = () => setIsAiSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  // Cleanup audio when leaving screen or switching attendee
  useEffect(() => {
    return () => {
      stopSpeech();
      stopListening();
    };
  }, []);

  useEffect(() => {
    stopSpeech();
    stopListening();
    if (!selected) return;
    setMessages([{ sender: "ai", text: buildInitialReply(selected) }]);
    setEvaluation(null);
    setPracticeError(null);
    setCallActive(false);
    setCallSeconds(300);
    setChosenSituation(null);
    setLiveTip(null);
    setLiveTipError(null);
    setCustomSituationInput("");
    setCompletedFlowSteps([]);
    setShowLockScreenPreview(false);
  }, [selected?.id]);

  // Countdown tick for live voice call warmup
  useEffect(() => {
    if (!callActive) return;
    const t = setInterval(() => {
      setCallSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [callActive]);

  // Countdown tick for active Conversation Starting breather timer
  useEffect(() => {
    if (!rescueTimer || rescueTimer.triggered) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [rescueTimer]);

  // Fetch real Gemini Live Approach Tip when a situation is selected or submitted
  const fetchLiveTip = async (
    person: Attendee,
    situationId: string,
    situationLabel: string
  ) => {
    setChosenSituation({ id: situationId, label: situationLabel });
    setLoadingLiveTip(true);
    setLiveTipError(null);
    setLiveTip(null);

    try {
      const res = await fetch("/api/live-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendee: person,
          profile,
          situation: situationLabel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load tip.");
      setLiveTip(data.tip as LiveTip);
    } catch (err) {
      setLiveTipError(
        err instanceof Error ? err.message : "Could not generate live advice."
      );
    } finally {
      setLoadingLiveTip(false);
    }
  };

  // Send a real roleplay turn to Gemini
  const sendRoleplayTurn = async (
    userText: string,
    opts?: { curveball?: boolean; speakReply?: boolean }
  ) => {
    if (!selected) return;
    const trimmed = userText.trim();
    if (!trimmed && !opts?.curveball) return;

    const nextMessages: ChatMsg[] = trimmed
      ? [...messages, { sender: "user", text: trimmed }]
      : [...messages];

    setMessages(nextMessages);
    setDraft("");
    setSendingReply(true);
    setPracticeError(null);

    try {
      const res = await fetch("/api/practice/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendee: selected,
          profile,
          messages: nextMessages,
          curveball: Boolean(opts?.curveball),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI reply failed.");

      const aiReply = String(data.reply || "");
      setMessages((prev) => [...prev, { sender: "ai", text: aiReply }]);

      if (opts?.speakReply) {
        speakText(aiReply, false);
      }
    } catch (err) {
      setPracticeError(
        err instanceof Error ? err.message : "Could not reach Gemini."
      );
    } finally {
      setSendingReply(false);
    }
  };

  const startVoiceTurn = () => {
    stopSpeech();
    const SpeechRec =
      typeof window !== "undefined"
        ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).SpeechRecognition ||
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).webkitSpeechRecognition
        : null;

    if (!SpeechRec) {
      setPracticeError(
        "Voice recognition isn't supported in this browser — try Chrome/Safari or use the quick type box below!"
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = "en-US";
      rec.interimResults = false;
      recognitionRef.current = rec;
      setIsListeningVoice(true);
      setPracticeError(null);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (event: any) => {
        const spoken = event.results?.[0]?.[0]?.transcript || "";
        setIsListeningVoice(false);
        if (spoken.trim()) {
          sendRoleplayTurn(spoken, { speakReply: true });
        }
      };
      rec.onerror = () => {
        setIsListeningVoice(false);
        setPracticeError(
          "Couldn't hear the microphone — make sure mic permission is allowed or type below!"
        );
      };
      rec.onend = () => {
        setIsListeningVoice(false);
      };
      rec.start();
    } catch {
      setIsListeningVoice(false);
    }
  };

  const handleDictateSituation = () => {
    if (!selected) return;
    if (isDictating) {
      setIsDictating(false);
      return;
    }

    const SpeechRec =
      typeof window !== "undefined"
        ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).SpeechRecognition ||
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).webkitSpeechRecognition
        : null;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = "en-US";
        rec.interimResults = false;
        setIsDictating(true);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        rec.onresult = (event: any) => {
          const transcript = event.results?.[0]?.[0]?.transcript || "";
          setIsDictating(false);
          if (transcript.trim()) {
            setCustomSituationInput(transcript);
            fetchLiveTip(selected, "custom", transcript.trim());
          }
        };
        rec.onerror = () => {
          setIsDictating(false);
          setLiveTipError(
            "Couldn't access the mic — try typing the situation below!"
          );
        };
        rec.onend = () => setIsDictating(false);
        rec.start();
        return;
      } catch {
        setIsDictating(false);
      }
    }

    setLiveTipError(
      "Voice dictation requires Chrome or Safari — feel free to type your situation below!"
    );
  };

  const finishAndEvaluate = async () => {
    if (!selected) return;
    stopSpeech();
    stopListening();
    setCallActive(false);
    setEvaluating(true);
    setPracticeError(null);

    try {
      const res = await fetch("/api/practice/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendee: selected,
          profile,
          messages,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Evaluation failed.");
      setEvaluation(data.evaluation as PracticeEvaluation);
    } catch (err) {
      setPracticeError(
        err instanceof Error ? err.message : "Could not generate scorecard."
      );
    } finally {
      setEvaluating(false);
    }
  };

  // =========================================================================
  // STAGE 1: CLEAN TWO-OPTION ENTRY SCREEN ("1. Practice" | "2. Live at event")
  // =========================================================================
  if (!entryMode) {
    return (
      <div className="space-y-8 py-2">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DCEFE4] text-[#1B4332] text-xs font-extrabold mb-3">
            <PhoneCall className="w-3.5 h-3.5" />
            STEP 03 · PRACTICE &amp; LIVE
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1B4332]">
            Where are you right now?
          </h1>
          <p className="text-sm sm:text-base font-medium text-[#52796F] mt-1.5">
            Choose whether you&apos;re warming up beforehand or standing inside
            the event right now.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 max-w-4xl">
          <button
            onClick={() => {
              setEntryMode("practice");
              setSelectedPersonId(null);
            }}
            className="group text-left rounded-[2.25rem] bg-white border-2 border-[#DDE5D7] hover:border-[#1B4332] p-7 sm:p-8 shadow-xs hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between gap-6 min-h-[250px]"
          >
            <div className="flex items-start justify-between">
              <div className="w-16 h-16 rounded-full bg-[#DCEFE4] text-[#1B4332] flex items-center justify-center group-hover:scale-105 transition-transform">
                <PhoneCall className="w-7 h-7" />
              </div>
              <span className="px-3.5 py-1 rounded-full bg-[#F3F5EF] text-[#52796F] text-xs font-extrabold">
                Before the event
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-[#2D6A4F] uppercase tracking-wider">
                Option 01
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#1B4332]">
                Practice
              </h2>
              <p className="text-sm font-medium text-[#52796F] leading-relaxed">
                Pick a face and run a real Gemini 5-minute voice call or text
                roleplay with live AI coaching feedback.
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              setEntryMode("live");
              setSelectedPersonId(null);
            }}
            className="group text-left rounded-[2.25rem] bg-gradient-to-br from-[#FFF8F2] to-white border-2 border-[#F5CBA7] hover:border-[#F47C2C] p-7 sm:p-8 shadow-xs hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between gap-6 min-h-[250px]"
          >
            <div className="flex items-start justify-between">
              <div className="w-16 h-16 rounded-full bg-[#F47C2C] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Zap className="w-7 h-7" />
              </div>
              <span className="px-3.5 py-1 rounded-full bg-[#FFF3C4] text-[#8D5B00] text-xs font-extrabold">
                In the room now
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-[#C25410] uppercase tracking-wider">
                Option 02
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#1B4332]">
                Live at event
              </h2>
              <p className="text-sm font-medium text-[#52796F] leading-relaxed">
                Spot someone by their face, tap or dictate the situation, get a
                live Gemini personality-matched opener, and start your 5m
                breather.
              </p>
            </div>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 2: FACE-FIRST PEOPLE GRID
  // =========================================================================
  if (!selected) {
    const filteredFaces = attendees.filter((a) => {
      const q = faceSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.company.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              onClick={() => setEntryMode(null)}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#52796F] hover:text-[#1B4332] cursor-pointer mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Practice / Live
            </button>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#1B4332]">
              {entryMode === "live"
                ? "Who do you see right now?"
                : "Who would you like to practice with?"}
            </h1>
            <p className="text-sm font-medium text-[#52796F]">
              {entryMode === "live"
                ? "Tap their face to get an instant personality-matched approach."
                : "Tap a face to start your 5-minute AI warmup."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AutoFindFacesButton />
            <div className="relative sm:w-56">
              <Search className="w-4 h-4 text-[#52796F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={faceSearch}
                onChange={(e) => setFaceSearch(e.target.value)}
                placeholder="Quick search..."
                className="w-full rounded-full bg-white border border-[#DDE5D7] pl-10 pr-4 py-2 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
          </div>
        </div>

        {attendees.some((a) => !a.photoUrl) && (
          <div className="rounded-[1.75rem] bg-[#FFFBF0] border border-[#F4E3A3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-[#5C4428]">
              <strong className="text-[#1B4332]">
                Seeing initials instead of faces?
              </strong>{" "}
              Tap <strong>Auto-Find Faces</strong> to pull real LinkedIn photos
              via Google Images (or tap the 📷 icon on any card to paste a
              photo).
            </div>
            <AutoFindFacesButton />
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filteredFaces.map((person) => (
            <div
              key={person.id}
              onClick={() => setSelectedPersonId(person.id)}
              className="group text-left rounded-[1.75rem] bg-white border border-[#DDE5D7] hover:border-[#1B4332] overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col"
            >
              <div className="relative aspect-square w-full bg-[#EAF2EC] overflow-hidden">
                <AttendeeAvatar
                  person={person}
                  roundedClass="rounded-none"
                  className="w-full h-full border-0 text-3xl group-hover:scale-105 transition-transform duration-300"
                />
                {person.tier === "connector" && (
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FFF4EC]/95 text-[#9C4221] text-[10px] font-extrabold shadow-xs">
                    Connector
                  </span>
                )}
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <PhotoPickerButton
                    compact
                    personName={person.name}
                    company={person.company}
                    onPhotoSaved={(photoUrl) =>
                      updateAttendee(person.id, { photoUrl })
                    }
                  />
                  {person.met && (
                    <span className="w-7 h-7 rounded-full bg-[#1B4332] text-white flex items-center justify-center shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3.5">
                <div className="font-black text-sm text-[#1B4332] truncate">
                  {person.name}
                </div>
                <div className="text-xs font-bold text-[#52796F] truncate">
                  {person.company}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 3A: LIVE AT EVENT — REAL GEMINI SITUATION COACH + GLANCE FLOW
  // =========================================================================
  if (entryMode === "live") {
    const isTimerForThisPerson =
      rescueTimer &&
      !rescueTimer.triggered &&
      rescueTimer.attendeeName === selected.name;

    const secondsLeft = rescueTimer
      ? Math.max(
          0,
          rescueTimer.durationSeconds -
            Math.floor((now - rescueTimer.startedAt) / 1000)
        )
      : 0;

    return (
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => setSelectedPersonId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#52796F] hover:text-[#1B4332] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All faces
          </button>

          <button
            onClick={() => setEntryMode("practice")}
            className="text-xs font-extrabold text-[#52796F] hover:text-[#1B4332] cursor-pointer"
          >
            Switch to Practice
          </button>
        </div>

        <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-4 sm:p-5 flex items-center gap-4 shadow-xs">
          <AttendeeAvatar
            person={selected}
            className="w-16 h-16 sm:w-18 sm:h-18 text-lg"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-[#1B4332]">
                {selected.name}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF3C4] text-[#8D5B00] text-[11px] font-extrabold">
                <Smile className="w-3 h-3" />
                {VIBE_LABEL[selected.personalityVibe]}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-[#52796F]">
              {selected.role} ·{" "}
              <span className="text-[#1B4332]">{selected.company}</span>
            </p>
          </div>
        </div>

        {isTimerForThisPerson ? (
          <div className="rounded-[2.25rem] bg-gradient-to-br from-[#132A1E] via-[#1B4332] to-[#112A1F] text-white p-5 sm:p-7 shadow-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F47C2C] animate-pulse shrink-0" />
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#B7E4C7]">
                    {rescueTimer.mode === "call"
                      ? "Breather Ring in"
                      : "Breather SMS in"}
                  </div>
                  <div className="text-3xl font-black tabular-nums leading-none mt-0.5">
                    {formatTimer(secondsLeft)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowLockScreenPreview((v) => !v)}
                className={cn(
                  "px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer transition-all border",
                  showLockScreenPreview
                    ? "bg-[#F6D55C] text-[#1B4332] border-[#F6D55C]"
                    : "bg-white/10 hover:bg-white/15 text-white border-white/15"
                )}
              >
                {showLockScreenPreview
                  ? "Back to In-App Flow"
                  : "📱 Lock-Screen View"}
              </button>
            </div>

            {showLockScreenPreview ? (
              <div className="max-w-sm mx-auto rounded-[2rem] bg-black/55 border border-white/15 p-5 space-y-4">
                <div className="text-center space-y-0.5 pt-1">
                  <div className="text-[11px] font-bold text-white/60">
                    Lock Screen Cheat Sheet Preview
                  </div>
                  <div className="text-4xl font-black tracking-tight text-white">
                    7:12
                  </div>
                </div>

                <div className="rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 p-4 space-y-2 text-left">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#F6D55C]">
                    <span>🌿 minglr · {selected.name}</span>
                    <span className="text-white/60">now</span>
                  </div>
                  <ol className="space-y-1.5 text-xs text-white/95 leading-snug">
                    <li>
                      <strong className="text-[#95D5B2]">1. Open:</strong>{" "}
                      {liveTip?.flow?.opening?.statement ||
                        liveTip?.opener ||
                        selected.conversationFlow.opening}
                    </li>
                    <li>
                      <strong className="text-[#95D5B2]">2. Explore:</strong>{" "}
                      {liveTip?.flow?.exploration?.statement ||
                        liveTip?.pivot ||
                        selected.conversationFlow.exploration}
                    </li>
                    <li>
                      <strong className="text-[#95D5B2]">3. Connect:</strong>{" "}
                      {liveTip?.flow?.connection?.statement ||
                        selected.conversationFlow.connection}
                    </li>
                    <li>
                      <strong className="text-[#95D5B2]">4. Opportunity:</strong>{" "}
                      {liveTip?.flow?.opportunity?.statement ||
                        selected.conversationFlow.opportunity}
                    </li>
                    <li>
                      <strong className="text-[#F6D55C]">5. Close:</strong>{" "}
                      {liveTip?.flow?.closing?.statement ||
                        liveTip?.exit ||
                        selected.conversationFlow.closing}
                    </li>
                  </ol>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 text-left">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#F6D55C]">
                    Subtle Glance Flow · Tap step as you go
                  </span>
                  <span className="text-[11px] font-bold text-[#95D5B2]">
                    {completedFlowSteps.length}/5 done
                  </span>
                </div>

                {(
                  [
                    {
                      key: "opening",
                      num: "1",
                      title: "Opening",
                      cue:
                        liveTip?.flow?.opening?.cue ||
                        "Break the ice & establish common ground",
                      statement:
                        liveTip?.flow?.opening?.statement ||
                        liveTip?.opener ||
                        selected.conversationFlow.opening,
                    },
                    {
                      key: "exploration",
                      num: "2",
                      title: "Exploration",
                      cue:
                        liveTip?.flow?.exploration?.cue ||
                        "Ask about their work & experiences",
                      statement:
                        liveTip?.flow?.exploration?.statement ||
                        liveTip?.pivot ||
                        selected.conversationFlow.exploration,
                    },
                    {
                      key: "connection",
                      num: "3",
                      title: "Connection",
                      cue:
                        liveTip?.flow?.connection?.cue ||
                        "Bridge your own relevant background",
                      statement:
                        liveTip?.flow?.connection?.statement ||
                        selected.conversationFlow.connection,
                    },
                    {
                      key: "opportunity",
                      num: "4",
                      title: "Opportunity",
                      cue:
                        liveTip?.flow?.opportunity?.cue ||
                        "Explore shared interests or trends",
                      statement:
                        liveTip?.flow?.opportunity?.statement ||
                        selected.conversationFlow.opportunity,
                    },
                    {
                      key: "closing",
                      num: "5",
                      title: "Closing",
                      cue:
                        liveTip?.flow?.closing?.cue ||
                        "Wrap up naturally with a next step",
                      statement:
                        liveTip?.flow?.closing?.statement ||
                        liveTip?.exit ||
                        selected.conversationFlow.closing,
                    },
                  ] as const
                ).map((stage, index, arr) => {
                  const done = completedFlowSteps.includes(stage.key);
                  const firstUnfinishedIdx = arr.findIndex(
                    (s) => !completedFlowSteps.includes(s.key)
                  );
                  const isCurrent = index === firstUnfinishedIdx;

                  return (
                    <button
                      key={stage.key}
                      type="button"
                      onClick={() =>
                        setCompletedFlowSteps((prev) =>
                          prev.includes(stage.key)
                            ? prev.filter((k) => k !== stage.key)
                            : [...prev, stage.key]
                        )
                      }
                      className={cn(
                        "w-full text-left rounded-2xl p-3.5 transition-all cursor-pointer flex items-start gap-3 border",
                        done
                          ? "bg-white/5 border-white/5 opacity-55"
                          : isCurrent
                          ? "bg-white/15 border-[#F6D55C]/60 shadow-sm"
                          : "bg-white/8 border-white/10 hover:bg-white/12"
                      )}
                    >
                      <span
                        className={cn(
                          "w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 mt-0.5",
                          done
                            ? "bg-[#95D5B2] text-[#1B4332]"
                            : isCurrent
                            ? "bg-[#F6D55C] text-[#1B4332]"
                            : "bg-white/15 text-white"
                        )}
                      >
                        {done ? "✓" : stage.num}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "text-xs font-extrabold uppercase tracking-wider",
                              isCurrent ? "text-[#F6D55C]" : "text-[#95D5B2]"
                            )}
                          >
                            {stage.title}
                          </span>
                          <span className="text-[11px] font-semibold text-white/65">
                            · {stage.cue}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#F47C2C] text-white">
                              Up next
                            </span>
                          )}
                        </div>
                        <p
                          className={cn(
                            "text-sm leading-snug",
                            done
                              ? "line-through text-white/60"
                              : isCurrent
                              ? "text-white font-bold"
                              : "text-white/90 font-semibold"
                          )}
                        >
                          {stage.statement}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-white/10">
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    startRescueTimer(selected.name, rescueTimer.mode, 5)
                  }
                  className="px-3.5 py-2 rounded-full bg-white/12 hover:bg-white/20 text-white text-xs font-extrabold cursor-pointer"
                >
                  ✨ Demo: Breather in 5s
                </button>
                <button
                  onClick={dismissRescueTimer}
                  className="px-3.5 py-2 rounded-full bg-transparent border border-white/20 hover:bg-white/10 text-xs font-bold text-[#B7E4C7] cursor-pointer"
                >
                  End
                </button>
              </div>

              <Link
                href={`/contacts?newFrom=${encodeURIComponent(selected.name)}`}
                onClick={dismissRescueTimer}
                className="px-5 py-2.5 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <Mic className="w-3.5 h-3.5" />
                Chat Done · Voice Note
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* STEP 1 (VISIBLE FIRST): SITUATIONAL OPTIONS */}
            <div className="space-y-3">
              <h2 className="text-base font-black text-[#1B4332]">
                1. What&apos;s {selected.name.split(" ")[0]} doing right now?
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SITUATION_OPTIONS.map((opt) => {
                  const active = chosenSituation?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setCustomSituationInput("");
                        fetchLiveTip(selected, opt.id, opt.label);
                      }}
                      className={cn(
                        "text-left p-4 rounded-[1.5rem] border-2 transition-all cursor-pointer space-y-1",
                        active
                          ? "bg-[#EAF2EC] border-[#1B4332] shadow-xs"
                          : "bg-white border-[#DDE5D7] hover:border-[#95B8A0]"
                      )}
                    >
                      <div className="text-2xl">{opt.emoji}</div>
                      <div className="font-extrabold text-xs sm:text-sm text-[#1B4332] leading-snug">
                        {opt.label}
                      </div>
                      <div className="text-[11px] font-semibold text-[#52796F] leading-tight">
                        {opt.sublabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 2 (BELOW OPTIONS): TYPE OR DICTATE ANY OTHER SITUATION */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!customSituationInput.trim()) return;
                fetchLiveTip(selected, "custom", customSituationInput.trim());
              }}
              className="rounded-[1.75rem] bg-white border border-[#DDE5D7] p-3.5 shadow-xs space-y-2"
            >
              <label className="block text-xs font-extrabold text-[#52796F] px-2">
                Or describe another situation (type or dictate):
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDictateSituation}
                  className={cn(
                    "w-11 h-11 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all",
                    isDictating
                      ? "bg-[#F47C2C] text-white animate-pulse"
                      : "bg-[#EAF2EC] hover:bg-[#DCEFE4] text-[#1B4332]"
                  )}
                  title="Dictate situation"
                >
                  <Mic className="w-5 h-5" />
                </button>
                <input
                  type="text"
                  value={customSituationInput}
                  onChange={(e) => setCustomSituationInput(e.target.value)}
                  placeholder={
                    isDictating
                      ? "Listening... describe the situation"
                      : `e.g. "${selected.name.split(" ")[0]} is checking out a startup booth with two people"`
                  }
                  className="flex-1 rounded-full bg-[#F7F9F4] border border-[#D4E0CE] px-4 py-2.5 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={loadingLiveTip || !customSituationInput.trim()}
                  className="w-11 h-11 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
                  title="Get approach tip"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>

            {loadingLiveTip && (
              <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 text-center space-y-2">
                <Loader2 className="w-6 h-6 text-[#1B4332] animate-spin mx-auto" />
                <div className="text-sm font-extrabold text-[#1B4332]">
                  Gemini is crafting a {VIBE_LABEL[selected.personalityVibe]}{" "}
                  approach...
                </div>
              </div>
            )}

            {liveTipError && (
              <div className="rounded-2xl bg-[#FFF4EC] border border-[#F5CBA7] p-4 text-xs font-bold text-[#9C4221] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
                <span>{liveTipError}</span>
              </div>
            )}

            {/* STEP 3: LIVE GEMINI PERSONALITY-TAILORED SUGGESTION + CONVERSATION STARTING */}
            {liveTip && !loadingLiveTip && (
              <div className="rounded-[2.25rem] bg-white border-2 border-[#B7D6C1] p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF3C4] text-[#8D5B00] text-xs font-extrabold">
                    <Sparkles className="w-3.5 h-3.5" />
                    {liveTip.vibeBadge}
                  </div>
                  <span className="text-xs font-bold text-[#52796F]">
                    Situation: {chosenSituation?.label}
                  </span>
                </div>

                <div className="rounded-[1.5rem] bg-[#F4F8F2] border border-[#DDE8DA] p-4 space-y-1">
                  <div className="text-xs font-extrabold text-[#2D6A4F]">
                    READ THE ROOM
                  </div>
                  <p className="text-sm font-medium text-[#1B4332] leading-relaxed">
                    {liveTip.readTheRoom}
                  </p>
                </div>

                <div className="rounded-[1.5rem] bg-[#FFFBF0] border border-[#F4E3A3] p-4 space-y-1">
                  <div className="text-xs font-extrabold text-[#8D5B00]">
                    YOUR NATURAL OPENER
                  </div>
                  <p className="text-base font-extrabold text-[#1B4332] leading-relaxed">
                    {liveTip.opener}
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-[1.5rem] bg-[#FFF4EC] border border-[#F5CBA7]/70 p-4 space-y-1">
                    <div className="text-xs font-extrabold text-[#9C4221]">
                      SMOOTH FOLLOW-UP
                    </div>
                    <p className="text-xs font-medium text-[#5C3A21] leading-relaxed">
                      {liveTip.pivot}
                    </p>
                  </div>
                  <div className="rounded-[1.5rem] bg-[#F7F9F4] border border-[#DDE5D7] p-4 space-y-1">
                    <div className="text-xs font-extrabold text-[#52796F]">
                      POLITE EXIT LINE
                    </div>
                    <p className="text-xs font-medium text-[#406253] leading-relaxed">
                      {liveTip.exit}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EBF0E7] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-[#52796F]">
                        5m Breather via:
                      </span>
                      <div className="inline-flex p-1 rounded-full bg-[#E8EFE5]">
                        <button
                          type="button"
                          onClick={() => setDefaultRescueMode("sms")}
                          className={cn(
                            "px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 cursor-pointer transition-all",
                            profile.defaultRescueMode === "sms"
                              ? "bg-white text-[#1B4332] shadow-xs"
                              : "text-[#52796F]"
                          )}
                        >
                          <MessageSquare className="w-3 h-3" />
                          SMS
                        </button>
                        <button
                          type="button"
                          onClick={() => setDefaultRescueMode("call")}
                          className={cn(
                            "px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 cursor-pointer transition-all",
                            profile.defaultRescueMode === "call"
                              ? "bg-white text-[#1B4332] shadow-xs"
                              : "text-[#52796F]"
                          )}
                        >
                          <PhoneIncoming className="w-3 h-3" />
                          Ring
                        </button>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#406253] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendLockScreenSms}
                        onChange={(e) => setSendLockScreenSms(e.target.checked)}
                        className="accent-[#1B4332] w-4 h-4 rounded"
                      />
                      Also push 5-step flow to Lock Screen
                    </label>
                  </div>

                  <button
                    onClick={() => {
                      setCompletedFlowSteps([]);
                      const flowLines = [
                        `1. Open: ${liveTip?.flow?.opening?.statement || liveTip?.opener || selected.conversationFlow.opening}`,
                        `2. Explore: ${liveTip?.flow?.exploration?.statement || liveTip?.pivot || selected.conversationFlow.exploration}`,
                        `3. Connect: ${liveTip?.flow?.connection?.statement || selected.conversationFlow.connection}`,
                        `4. Opp: ${liveTip?.flow?.opportunity?.statement || selected.conversationFlow.opportunity}`,
                        `5. Close: ${liveTip?.flow?.closing?.statement || liveTip?.exit || selected.conversationFlow.closing}`,
                      ];
                      startRescueTimer(
                        selected.name,
                        profile.defaultRescueMode,
                        300,
                        {
                          sendLockScreenFlow: sendLockScreenSms,
                          flowLines,
                        }
                      );
                    }}
                    className="w-full py-3.5 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] text-white font-black text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Conversation Starting (Show Flow &amp; Start 5m Breather)
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // =========================================================================
  // STAGE 3B: REAL GEMINI PRACTICE WARMUP (Voice Call + Text Chat + AI Grading)
  // =========================================================================
  const resetSession = () => {
    stopSpeech();
    stopListening();
    setMessages([{ sender: "ai", text: buildInitialReply(selected) }]);
    setEvaluation(null);
    setPracticeError(null);
    setCallActive(false);
    setCallSeconds(300);
  };

  const mins = Math.floor(callSeconds / 60);
  const secs = (callSeconds % 60).toString().padStart(2, "0");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => {
            stopSpeech();
            stopListening();
            setSelectedPersonId(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#52796F] hover:text-[#1B4332] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Pick another face
        </button>

        <button
          onClick={() => {
            stopSpeech();
            stopListening();
            setEntryMode("live");
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF4EC] hover:bg-[#FCE8D8] text-[#9C4221] text-xs font-extrabold cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5 text-[#F47C2C]" />
          Switch to Live Mode
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <AttendeeAvatar person={selected} className="w-14 h-14 text-base" />
              <div className="min-w-0">
                <div className="font-black text-base text-[#1B4332] truncate">
                  {selected.name}
                </div>
                <div className="text-xs font-bold text-[#52796F] truncate">
                  {selected.role} · {selected.company}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F4F8F2] border border-[#DDE8DA] p-3.5 text-xs text-[#1B4332] space-y-1">
              <div className="font-extrabold text-[#2D6A4F]">
                Persona: {VIBE_LABEL[selected.personalityVibe]}
              </div>
              <p className="text-[#406253] font-medium leading-relaxed">
                {selected.vibeCue}
              </p>
            </div>

            <div>
              <div className="text-xs font-extrabold text-[#52796F] uppercase tracking-wider mb-2">
                Practice Style
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setChannel("voice")}
                  className={cn(
                    "py-2.5 px-3 rounded-full text-xs font-extrabold border flex items-center justify-center gap-1.5 cursor-pointer transition-all",
                    channel === "voice"
                      ? "bg-[#1B4332] border-[#1B4332] text-white"
                      : "bg-[#F7F9F4] border-[#DDE5D7] text-[#406253]"
                  )}
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  Phone Call
                </button>
                <button
                  onClick={() => {
                    stopSpeech();
                    stopListening();
                    setChannel("text");
                    setCallActive(false);
                  }}
                  className={cn(
                    "py-2.5 px-3 rounded-full text-xs font-extrabold border flex items-center justify-center gap-1.5 cursor-pointer transition-all",
                    channel === "text"
                      ? "bg-[#1B4332] border-[#1B4332] text-white"
                      : "bg-[#F7F9F4] border-[#DDE5D7] text-[#406253]"
                  )}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Text Chat
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#FFFBF0] border border-[#F4E3A3] p-4 text-xs text-[#5C4428] space-y-1.5">
            <div className="font-black flex items-center gap-1.5 text-[#8D5B00]">
              <Lightbulb className="w-4 h-4 text-[#F47C2C]" />
              Real AI Roleplay · Zero Judgment
            </div>
            <p className="leading-relaxed font-medium">
              Gemini steps into {selected.name.split(" ")[0]}&apos;s shoes and
              responds live to whatever you say. Aim for 3–5 relaxed exchanges,
              then tap <strong>End &amp; Get Coaching</strong>!
            </p>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-8 space-y-5">
          {practiceError && (
            <div className="rounded-2xl bg-[#FFF4EC] border border-[#F5CBA7] p-4 text-xs font-bold text-[#9C4221] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
              <span>{practiceError}</span>
            </div>
          )}

          {channel === "voice" ? (
            <div className="rounded-[2.25rem] bg-gradient-to-br from-[#1B4332] via-[#173A2B] to-[#112A1F] text-white p-6 sm:p-8 shadow-lg space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AttendeeAvatar
                    person={selected}
                    className="w-12 h-12 text-sm border-white/25"
                  />
                  <div>
                    <div className="font-black text-lg leading-tight">
                      {selected.name}
                    </div>
                    <div className="text-xs text-[#B7E4C7] font-semibold">
                      {selected.role} · {selected.company}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (voiceOutputOn) stopSpeech();
                      setVoiceOutputOn((v) => !v);
                    }}
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    title={voiceOutputOn ? "Mute AI voice" : "Unmute AI voice"}
                  >
                    {voiceOutputOn ? (
                      <Volume2 className="w-4 h-4 text-[#F6D55C]" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-white/60" />
                    )}
                  </button>
                  <div className="px-3.5 py-1.5 rounded-full bg-white/10 text-xs font-extrabold flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#F6D55C]" />
                    {mins}:{secs}
                  </div>
                </div>
              </div>

              <div className="py-6 flex flex-col items-center justify-center text-center space-y-4">
                <div className="flex items-center justify-center gap-2.5 h-16">
                  {isListeningVoice || isAiSpeaking || sendingReply ? (
                    <>
                      <span className="w-2.5 h-10 rounded-full bg-[#95D5B2] animate-wave-1" />
                      <span className="w-2.5 h-16 rounded-full bg-[#F6D55C] animate-wave-2" />
                      <span className="w-2.5 h-12 rounded-full bg-[#F47C2C] animate-wave-3" />
                      <span className="w-2.5 h-14 rounded-full bg-[#95D5B2] animate-wave-4" />
                      <span className="w-2.5 h-9 rounded-full bg-[#FCEAD2] animate-wave-2" />
                    </>
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center">
                      <Mic className="w-8 h-8 text-[#F6D55C]" />
                    </div>
                  )}
                </div>

                <div className="max-w-lg space-y-1.5">
                  <div className="text-xs font-extrabold uppercase tracking-widest text-[#F6D55C]">
                    {isListeningVoice
                      ? "🎙️ Listening to you... speak naturally!"
                      : sendingReply
                      ? `${selected.name.split(" ")[0]} is thinking...`
                      : isAiSpeaking
                      ? `${selected.name.split(" ")[0]} is speaking...`
                      : callActive
                      ? "Tap the mic below whenever you're ready to reply"
                      : "Ready for your live 5-minute AI voice call"}
                  </div>
                  <p className="text-sm sm:text-base text-[#E8F5E9] leading-relaxed font-semibold">
                    &ldquo;{messages[messages.length - 1]?.text}&rdquo;
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!callActive ? (
                  <button
                    onClick={() => {
                      setCallActive(true);
                      setEvaluation(null);
                      const opening =
                        messages[0]?.text || buildInitialReply(selected);
                      speakText(opening, false);
                    }}
                    className="px-7 py-3.5 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] text-white font-extrabold text-sm flex items-center gap-2 shadow-md cursor-pointer transition-all"
                  >
                    <PhoneCall className="w-4 h-4" />
                    Start Live Voice Call
                  </button>
                ) : (
                  <>
                    <button
                      disabled={sendingReply}
                      onClick={() =>
                        isListeningVoice ? stopListening() : startVoiceTurn()
                      }
                      className={cn(
                        "px-6 py-3.5 rounded-full font-extrabold text-sm flex items-center gap-2 cursor-pointer transition-all shadow-md",
                        isListeningVoice
                          ? "bg-[#F6D55C] text-[#1B4332] animate-pulse"
                          : "bg-white text-[#1B4332] hover:bg-[#EAF2EC]"
                      )}
                    >
                      {isListeningVoice ? (
                        <>
                          <MicOff className="w-4 h-4" />
                          Stop Listening
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" />
                          Tap to Speak
                        </>
                      )}
                    </button>

                    <button
                      disabled={sendingReply}
                      onClick={() =>
                        sendRoleplayTurn("", {
                          curveball: true,
                          speakReply: true,
                        })
                      }
                      className="px-4 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold cursor-pointer"
                    >
                      🎲 Ask Curveball
                    </button>

                    <button
                      disabled={evaluating}
                      onClick={finishAndEvaluate}
                      className="px-5 py-3.5 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] text-white font-extrabold text-sm flex items-center gap-2 cursor-pointer"
                    >
                      <PhoneOff className="w-4 h-4" />
                      {evaluating ? "Grading..." : "End & Get Coaching"}
                    </button>
                  </>
                )}
              </div>

              {/* Silent fallback reply box during voice call */}
              {callActive && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendRoleplayTurn(draft, { speakReply: true });
                  }}
                  className="pt-3 border-t border-white/10 flex gap-2"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Or type a quick reply quietly..."
                    className="flex-1 rounded-full bg-white/10 border border-white/15 px-4 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-[#F6D55C]"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !draft.trim()}
                    className="px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Send
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* REAL GEMINI TEXT PRACTICE MODE */
            <div className="rounded-[2rem] bg-white border border-[#DDE5D7] shadow-xs overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-[#EBF0E7] flex items-center justify-between bg-[#FAFBF7]">
                <div className="flex items-center gap-3">
                  <AttendeeAvatar person={selected} className="w-9 h-9 text-xs" />
                  <div>
                    <div className="font-extrabold text-sm text-[#1B4332]">
                      Live AI Roleplay · {selected.name}
                    </div>
                    <div className="text-xs font-semibold text-[#52796F]">
                      Try any opener or intro — Gemini replies in character!
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={resetSession}
                    className="p-2 rounded-full hover:bg-[#E8EFE5] text-[#52796F] cursor-pointer"
                    title="Restart"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    disabled={evaluating}
                    onClick={finishAndEvaluate}
                    className="px-4 py-1.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {evaluating ? "Grading..." : "Grade Chat"}
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-3 min-h-[260px] max-h-[380px] overflow-y-auto">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={cn(
                      "flex",
                      msg.sender === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[82%] rounded-[1.5rem] px-4 py-3 text-sm font-medium leading-relaxed",
                        msg.sender === "user"
                          ? "bg-[#1B4332] text-white rounded-br-sm"
                          : "bg-[#F3F5EF] text-[#1B4332] rounded-bl-sm"
                      )}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                {sendingReply && (
                  <div className="flex justify-start">
                    <div className="rounded-[1.5rem] px-4 py-3 bg-[#F3F5EF] text-xs font-bold text-[#52796F] flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {selected.name.split(" ")[0]} is replying...
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 pb-2 flex flex-wrap gap-1.5">
                <button
                  disabled={sendingReply}
                  onClick={() => sendRoleplayTurn(selected.openers.casual)}
                  className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#FFF3C4] hover:bg-[#FCE89C] text-[#8D5B00] cursor-pointer"
                >
                  Try relaxed opener
                </button>
                <button
                  disabled={sendingReply}
                  onClick={() => sendRoleplayTurn("", { curveball: true })}
                  className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#FFF4EC] hover:bg-[#FCE8D8] text-[#9C4221] cursor-pointer"
                >
                  🎲 Give me a curveball
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendRoleplayTurn(draft);
                }}
                className="p-4 border-t border-[#EBF0E7] flex gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Reply to ${selected.name.split(" ")[0]}...`}
                  className="flex-1 rounded-full border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-2.5 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sendingReply || !draft.trim()}
                  className="px-4 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {evaluating && (
            <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-8 text-center space-y-2">
              <Loader2 className="w-7 h-7 text-[#1B4332] animate-spin mx-auto" />
              <div className="font-black text-base text-[#1B4332]">
                Gemini Coach is reviewing your conversation...
              </div>
              <p className="text-xs font-semibold text-[#52796F]">
                Checking clarity, question quality, common ground &amp; natural
                flow
              </p>
            </div>
          )}

          {evaluation && !evaluating && (
            <div className="rounded-[2rem] bg-white border-2 border-[#B7D6C1] p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#DCEFE4] text-[#1B4332] flex items-center justify-center">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-[#2D6A4F] uppercase tracking-wider">
                      AI Coaching Scorecard
                    </div>
                    <h3 className="text-xl font-black text-[#1B4332]">
                      You&apos;re warmed up &amp; ready!
                    </h3>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-black text-[#1B4332]">
                    {evaluation.overallScore}
                    <span className="text-sm text-[#52796F]">/100</span>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  {
                    label: "Confidence & Clarity",
                    ...evaluation.confidenceClarity,
                  },
                  {
                    label: "Quality of Questions",
                    ...evaluation.questionQuality,
                  },
                  {
                    label: "Common Ground",
                    ...evaluation.commonGround,
                  },
                  {
                    label: "Natural (Non-Scripted) Feel",
                    ...evaluation.naturalFeel,
                  },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-[1.5rem] bg-[#F7F9F4] border border-[#DDE5D7] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-[#1B4332]">
                        {metric.label}
                      </span>
                      <span className="text-xs font-black text-[#2D6A4F]">
                        {metric.score}%
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#406253] leading-relaxed">
                      {metric.note}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-[1.5rem] bg-[#FFF4EC] border border-[#F5CBA7] p-4 space-y-2">
                <div className="text-xs font-extrabold text-[#9C4221] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-[#F47C2C]" />
                  OPPORTUNITIES MISSED
                </div>
                <ul className="space-y-1">
                  {evaluation.missedOpportunities.map((item, idx) => (
                    <li
                      key={idx}
                      className="text-xs font-medium text-[#7C3414]"
                    >
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[1.5rem] bg-[#EAF2EC] border border-[#CDE0D3] p-4 text-sm font-bold text-[#1B4332]">
                🌿 <strong>Coach&apos;s Note:</strong>{" "}
                {evaluation.coachingTakeaway}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[#52796F] font-bold">
          Loading Practice &amp; Live...
        </div>
      }
    >
      <PracticeAndLiveContent />
    </Suspense>
  );
}
