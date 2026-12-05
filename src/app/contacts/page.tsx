"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Mic,
  Square,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  Bell,
  CheckCircle2,
  CalendarClock,
  Wand2,
  Loader2,
  AlertCircle,
  FileAudio,
} from "lucide-react";
import { useApp } from "@/lib/app-store";
import { ContactRecord } from "@/types";
import { cn } from "@/lib/utils";

const DEMO_VOICE_MEMOS = [
  {
    label: "Demo Memo: Just met Maya Lin",
    attendeeId: "att-1",
    transcript:
      "Just chatted with Maya from KiloPay for 5 minutes near the coffee table! Super chill and funny. She actually transitioned from Bain into product management 3 years ago. We laughed about messy QR merchant onboarding in Ho Chi Minh City. She said KiloPay is hiring an MBA PM intern for summer and told me to ping her next Thursday once her Vietnam trip wraps up.",
  },
  {
    label: "Demo Memo: Quick chat with Priya Nair",
    attendeeId: "att-5",
    transcript:
      "Caught Priya Nair from Monsoon Ventures right after the mixer kicked off. Mentioned her SEA FinTech Talent Report and her eyes lit up! She said two of her Series A portfolio founders in Singapore are desperately looking for ex-consultant MBAs to lead GTM and product. She offered to make warm intros if I send her a short 3-bullet blurb on LinkedIn tomorrow.",
  },
];

function formatRecTime(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function ContactsContent() {
  const searchParams = useSearchParams();
  const prefillPerson = searchParams.get("newFrom");

  const {
    profile,
    event,
    attendees,
    contacts,
    addContact,
    updateContactStatus,
    toggleReconnectSms,
  } = useApp();

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [selectedAttendeeId, setSelectedAttendeeId] = useState(() => {
    if (prefillPerson) {
      const match = attendees.find((a) => a.name === prefillPerson);
      if (match) return match.id;
    }
    return attendees[0]?.id || "";
  });
  const [noteInput, setNoteInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openTranscriptId, setOpenTranscriptId] = useState<string | null>(null);
  const [nudgeFeedbackId, setNudgeFeedbackId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  const sendToGeminiVoiceNote = async (opts: {
    audioBlob?: Blob;
    text?: string;
    overrideAttendeeId?: string;
  }) => {
    setProcessing(true);
    setVoiceError(null);
    setSuccessBanner(null);

    try {
      const targetId = opts.overrideAttendeeId ?? selectedAttendeeId;
      const hint = attendees.find((a) => a.id === targetId);

      const formData = new FormData();
      formData.append("profile", JSON.stringify(profile));
      formData.append("eventTitle", event.title);
      if (hint) {
        formData.append(
          "attendee",
          JSON.stringify({
            id: hint.id,
            name: hint.name,
            role: hint.role,
            company: hint.company,
          })
        );
      }
      if (opts.audioBlob) {
        const ext = opts.audioBlob.type.includes("mp4") ? "mp4" : "webm";
        formData.append("audio", opts.audioBlob, `voice-note.${ext}`);
      }
      if (opts.text) {
        formData.append("text", opts.text);
      }

      const res = await fetch("/api/voice-note", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not process note.");

      const newContact = data.contact as ContactRecord;
      addContact(newContact);
      setNoteInput("");
      setSuccessBanner(
        `Gemini structured your note for ${newContact.name} — LinkedIn message & SMS reminder ready!`
      );
    } catch (err) {
      setVoiceError(
        err instanceof Error ? err.message : "Could not process voice note."
      );
    } finally {
      setProcessing(false);
    }
  };

  const toggleRecording = async () => {
    setVoiceError(null);

    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setVoiceError(
        "Microphone recording isn't available in this browser — you can type your note below instead!"
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setRecordSeconds(0);
        if (blob.size > 0) {
          sendToGeminiVoiceNote({ audioBlob: blob, text: noteInput.trim() });
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordSeconds(0);
      recorder.start();
      setIsRecording(true);
    } catch {
      setVoiceError(
        "Microphone permission was blocked — allow mic access in your browser bar, or type your quick note below!"
      );
    }
  };

  const handleCopyLinkedin = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSendReconnectSms = async (contact: ContactRecord) => {
    setVoiceError(null);
    try {
      const res = await fetch("/api/alerts/deliver", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "reconnect",
          phoneNumber: profile.phoneNumber,
          studentName: profile.name,
          attendeeName: contact.name,
          message: `🌿 minglr Follow-Up (${contact.name}, ${contact.company}): ${contact.followUpAction}\n\nLinkedIn note: "${contact.linkedinMessage}"`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send SMS.");
      setNudgeFeedbackId(contact.id);
      setSuccessBanner(
        data.simulated
          ? `Twilio isn't connected yet (add keys in My Profile for real SMS) — reminder armed for ${contact.reconnectDate}!`
          : `Sent real reconnect SMS nudge for ${contact.name} to ${profile.phoneNumber}!`
      );
      setTimeout(() => setNudgeFeedbackId(null), 2500);
    } catch (err) {
      setVoiceError(
        err instanceof Error ? err.message : "Could not send SMS nudge."
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FCEAD2] text-[#9C4221] text-xs font-extrabold mb-2">
          <Mic className="w-3.5 h-3.5" />
          STEP 04 · CONNECTION &amp; FOLLOW-UP
        </div>
        <h1 className="text-3xl font-black tracking-tight text-[#1B4332]">
          Ramble for 20 seconds, remember forever
        </h1>
        <p className="text-sm font-medium text-[#52796F] mt-1">
          Tap the mic right after a chat — Gemini listens to your actual voice
          memo, writes a personalized LinkedIn invite, and sets your reconnect
          nudge.
        </p>
      </div>

      {/* Real Microphone Voice Note Recorder Card */}
      <div className="rounded-[2.25rem] bg-white border border-[#DDE5D7] p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={processing}
              onClick={toggleRecording}
              className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center text-white shadow-md cursor-pointer transition-all shrink-0 disabled:opacity-60",
                isRecording
                  ? "bg-[#F47C2C] animate-pulse"
                  : "bg-[#1B4332] hover:bg-[#2D6A4F]"
              )}
              title={isRecording ? "Stop & process with Gemini" : "Record real voice note"}
            >
              {processing ? (
                <Loader2 className="w-7 h-7 animate-spin" />
              ) : isRecording ? (
                <Square className="w-6 h-6 fill-current" />
              ) : (
                <Mic className="w-7 h-7" />
              )}
            </button>
            <div>
              <h2 className="text-lg font-black text-[#1B4332]">
                {processing
                  ? "Gemini is listening & structuring your note..."
                  : isRecording
                  ? `Recording live · ${formatRecTime(recordSeconds)}`
                  : "Record a Real Voice Note"}
              </h2>
              <p className="text-xs font-semibold text-[#52796F] mt-0.5">
                {processing
                  ? "Transcribing audio, extracting key takeaways & drafting your LinkedIn message"
                  : isRecording
                  ? "Talk naturally about who you met — tap the orange square when done!"
                  : "Uses your real microphone, or type/test a demo memo below."}
              </p>
            </div>
          </div>

          <select
            value={selectedAttendeeId}
            onChange={(e) => setSelectedAttendeeId(e.target.value)}
            className="rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-3.5 py-2.5 text-xs font-extrabold text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
          >
            {attendees.map((a) => (
              <option key={a.id} value={a.id}>
                Met: {a.name} ({a.company})
              </option>
            ))}
            <option value="">Someone new (auto-detect from voice)</option>
          </select>
        </div>

        {/* Typed Note Alternative (also powered by real Gemini!) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!noteInput.trim()) return;
            sendToGeminiVoiceNote({ text: noteInput.trim() });
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Or type rough bullet notes (e.g. 'Met Sarah from Stripe, talked SEA wallets, follow up next Wed')..."
            className="flex-1 rounded-full border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-2.5 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
          />
          <button
            type="submit"
            disabled={processing || !noteInput.trim()}
            className="px-6 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Wand2 className="w-4 h-4" />
            Structure with Gemini
          </button>
        </form>

        {/* 1-Click Demo Memos (sent through real Gemini too!) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EBF0E7]">
          <span className="text-[11px] font-extrabold text-[#52796F] uppercase">
            Quick Gemini test:
          </span>
          {DEMO_VOICE_MEMOS.map((demo) => (
            <button
              key={demo.label}
              disabled={processing}
              onClick={() =>
                sendToGeminiVoiceNote({
                  text: demo.transcript,
                  overrideAttendeeId: demo.attendeeId,
                })
              }
              className="text-xs font-extrabold px-3.5 py-1.5 rounded-full bg-[#FFF4EC] hover:bg-[#FCE8D8] disabled:opacity-50 text-[#9C4221] cursor-pointer transition-colors"
            >
              🎙️ {demo.label}
            </button>
          ))}
        </div>

        {voiceError && (
          <div className="rounded-2xl bg-[#FFF4EC] border border-[#F5CBA7] p-3.5 text-xs font-bold text-[#9C4221] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
            <span>{voiceError}</span>
          </div>
        )}

        {successBanner && (
          <div className="rounded-2xl bg-[#EAF2EC] border border-[#B7D6C1] p-3.5 text-xs font-extrabold text-[#1B4332] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
            <span>{successBanner}</span>
          </div>
        )}
      </div>

      {/* Structured Contact Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#1B4332]">
            Your Structured Contacts ({contacts.length})
          </h2>
          <span className="text-xs font-bold text-[#52796F]">
            SMS nudges powered by Twilio in Phase 5
          </span>
        </div>

        {contacts.map((contact) => (
          <div
            key={contact.id}
            className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 shadow-xs space-y-5"
          >
            {/* Card Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-xl font-black text-[#1B4332]">
                    {contact.name}
                  </h3>
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#F3F5EF] text-[#52796F]">
                    {contact.metAt}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#52796F]">
                  {contact.role} ·{" "}
                  <span className="text-[#1B4332]">{contact.company}</span>
                </p>
              </div>

              <div className="inline-flex p-1 rounded-full bg-[#E8EFE5] self-start">
                {(
                  [
                    { id: "to-send", label: "To Send" },
                    { id: "connected", label: "Connected" },
                    { id: "followed-up", label: "Followed Up ✓" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    onClick={() => updateContactStatus(contact.id, st.id)}
                    className={cn(
                      "px-3 py-1 rounded-full text-xs font-extrabold transition-all cursor-pointer",
                      contact.status === st.id
                        ? st.id === "followed-up"
                          ? "bg-[#1B4332] text-white"
                          : "bg-white text-[#1B4332] shadow-xs"
                        : "text-[#52796F] hover:text-[#1B4332]"
                    )}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* What Was Discussed */}
            <div className="rounded-[1.5rem] bg-[#F7F9F4] border border-[#DDE5D7] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold text-[#52796F] uppercase tracking-wider">
                  What you discussed
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenTranscriptId((prev) =>
                      prev === contact.id ? null : contact.id
                    )
                  }
                  className="text-[11px] font-extrabold text-[#2D6A4F] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <FileAudio className="w-3 h-3" />
                  {openTranscriptId === contact.id
                    ? "Hide transcript"
                    : "View voice transcript"}
                </button>
              </div>

              <ul className="space-y-1.5">
                {contact.summaryBullets.map((b, i) => (
                  <li
                    key={i}
                    className="text-sm font-medium text-[#1B4332] flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              {openTranscriptId === contact.id && (
                <div className="mt-2 pt-2 border-t border-[#DDE5D7] text-xs italic text-[#52796F] leading-relaxed">
                  &ldquo;{contact.rawVoiceTranscript}&rdquo;
                </div>
              )}
            </div>

            {/* Suggested Personalized LinkedIn Message */}
            <div className="rounded-[1.5rem] bg-[#F4F8F2] border border-[#D4E4D8] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-[#2D6A4F] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#F47C2C]" />
                  PERSONALIZED LINKEDIN INVITE
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      handleCopyLinkedin(contact.id, contact.linkedinMessage)
                    }
                    className="px-3 py-1.5 rounded-full bg-white hover:bg-[#EAF2EC] border border-[#DDE5D7] text-xs font-extrabold text-[#1B4332] flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === contact.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2D6A4F]" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Note
                      </>
                    )}
                  </button>
                  <a
                    href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
                      `${contact.name} ${contact.company}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-xs font-extrabold flex items-center gap-1"
                  >
                    Open LinkedIn
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              <p className="text-sm text-[#1B4332] leading-relaxed font-semibold">
                &ldquo;{contact.linkedinMessage}&rdquo;
              </p>
            </div>

            {/* Follow-Up Action + SMS Nudge Reminder */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-[1.5rem] bg-[#FFFBF0] border border-[#F4E3A3] p-4 space-y-1">
                <div className="text-xs font-extrabold text-[#8D5B00]">
                  RECOMMENDED FOLLOW-UP ACTION
                </div>
                <p className="text-xs font-medium text-[#5C4428] leading-relaxed">
                  {contact.followUpAction}
                </p>
              </div>

              <div className="rounded-[1.5rem] bg-[#FFF4EC] border border-[#F5CBA7] p-4 flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-[#9C4221] flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-[#F47C2C]" />
                    RECONNECT SMS NUDGE
                  </div>
                  <p className="text-xs font-extrabold text-[#1B4332]">
                    {contact.reconnectDate}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSendReconnectSms(contact)}
                    className="px-3 py-2 rounded-full bg-white hover:bg-[#FCE8D8] border border-[#F5CBA7] text-[11px] font-extrabold text-[#9C4221] cursor-pointer"
                    title="Send a real SMS nudge right now"
                  >
                    {nudgeFeedbackId === contact.id ? "Sent ✓" : "Send Now"}
                  </button>
                  <button
                    onClick={() => toggleReconnectSms(contact.id)}
                    className={cn(
                      "px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all shrink-0",
                      contact.reconnectSmsScheduled
                        ? "bg-[#F47C2C] text-white"
                        : "bg-white border border-[#F5CBA7] text-[#9C4221]"
                    )}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {contact.reconnectSmsScheduled ? "SMS Armed" : "Turn On"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ContactsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[#52796F] font-bold">
          Loading connections...
        </div>
      }
    >
      <ContactsContent />
    </Suspense>
  );
}
