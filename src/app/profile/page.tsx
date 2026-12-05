"use client";

import React, { useEffect, useState } from "react";
import {
  UserCircle2,
  Briefcase,
  Target,
  Sparkles,
  Phone,
  Plus,
  X,
  CheckCircle2,
  PhoneIncoming,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { useApp } from "@/lib/app-store";
import { ResumeDropzone } from "@/components/resume-dropzone";

const SUGGESTED_INDUSTRIES = [
  "FinTech",
  "Product Management",
  "Payments",
  "Consumer AI",
  "Venture Capital",
  "ClimateTech",
  "HealthTech",
  "Consulting",
  "E-Commerce",
  "SaaS",
];

export default function ProfilePage() {
  const { profile, updateProfile } = useApp();
  const [form, setForm] = useState(profile);
  const [newSkill, setNewSkill] = useState("");
  const [savedToast, setSavedToast] = useState(false);

  // Twilio real SMS / Phone Ring local setup state
  const [twilioReady, setTwilioReady] = useState(false);
  const [twilioSid, setTwilioSid] = useState("");
  const [twilioToken, setTwilioToken] = useState("");
  const [twilioFrom, setTwilioFrom] = useState("");
  const [savingTwilio, setSavingTwilio] = useState(false);
  const [twilioMsg, setTwilioMsg] = useState<string | null>(null);
  const [twilioErr, setTwilioErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ai-status")
      .then((r) => r.json())
      .then((d) => setTwilioReady(Boolean(d.twilioConfigured)))
      .catch(() => {});
  }, []);

  const handleSaveTwilio = async () => {
    setSavingTwilio(true);
    setTwilioErr(null);
    setTwilioMsg(null);
    try {
      const res = await fetch("/api/save-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entries: {
            TWILIO_ACCOUNT_SID: twilioSid,
            TWILIO_AUTH_TOKEN: twilioToken,
            TWILIO_PHONE_NUMBER: twilioFrom,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save Twilio keys.");
      setTwilioReady(true);
      setTwilioSid("");
      setTwilioToken("");
      setTwilioFrom("");
      setTwilioMsg("Twilio connected! Real 5m Phone Rings & SMS are now live.");
    } catch (err) {
      setTwilioErr(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSavingTwilio(false);
    }
  };

  const handleSendTestTwilio = async (mode: "sms" | "call") => {
    setTwilioErr(null);
    setTwilioMsg(null);
    try {
      const res = await fetch("/api/alerts/deliver", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "breather",
          mode,
          phoneNumber: form.phoneNumber,
          studentName: form.name,
          attendeeName: "Test Chat",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Test failed.");
      setTwilioMsg(
        data.simulated
          ? "Connect your Twilio keys above to send a real SMS or Phone Ring."
          : mode === "call"
          ? `Ringing ${form.phoneNumber} now!`
          : `Test SMS sent to ${form.phoneNumber}!`
      );
    } catch (err) {
      setTwilioErr(err instanceof Error ? err.message : "Test failed.");
    }
  };

  const toggleIndustry = (ind: string) => {
    setForm((prev) => ({
      ...prev,
      industries: prev.industries.includes(ind)
        ? prev.industries.filter((i) => i !== ind)
        : [...prev.industries, ind],
    }));
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed || form.skills.includes(trimmed)) return;
    setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setNewSkill("");
  };

  const removeSkill = (skill: string) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(form);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#E4EFE7] text-[#1B4332] text-xs font-extrabold mb-2">
          <UserCircle2 className="w-3.5 h-3.5" />
          Personal Profile · Used to tailor every event
        </div>
        <h1 className="text-3xl font-black tracking-tight text-[#1B4332]">
          Tell minglr your story
        </h1>
        <p className="text-[#52796F] text-sm font-medium mt-1">
          Set this up once — we use it to rank attendees, spot warm connectors,
          and write openers that actually sound like you.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Drag & Drop Resume / LinkedIn Auto-Fill */}
        <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 space-y-3 shadow-xs">
          <div>
            <h2 className="font-black text-[#1B4332] text-base">
              Quick Auto-Fill from Resume or LinkedIn
            </h2>
            <p className="text-xs font-semibold text-[#52796F] mt-0.5">
              Drop your PDF or Word (.docx) resume below and Gemini will fill
              in your background, skills, and industries automatically.
            </p>
          </div>
          <ResumeDropzone
            currentLinkedinUrl={form.linkedinProfileUrl}
            onProfileParsed={(patch) => {
              const merged = { ...form, ...patch };
              setForm(merged);
              updateProfile(merged);
            }}
          />
        </div>

        {/* Identity & Phone */}
        <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 space-y-4 shadow-xs">
          <h2 className="font-black text-[#1B4332] flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#2D6A4F]" />
            Basics &amp; Breather Number
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-[#52796F] uppercase mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-2.5 text-sm font-bold text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[#52796F] uppercase mb-1.5">
                Program / Headline
              </label>
              <input
                type="text"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                className="w-full rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-2.5 text-sm font-bold text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#52796F] uppercase mb-1.5">
              Professional Background &amp; Experience
            </label>
            <textarea
              rows={3}
              value={form.background}
              onChange={(e) => setForm({ ...form, background: e.target.value })}
              className="w-full rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-3 text-sm font-medium text-[#1B4332] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-extrabold text-[#52796F] uppercase mb-1.5">
              <Phone className="w-3.5 h-3.5 text-[#F47C2C]" />
              Phone Number (for 5-min Breather Rescue &amp; Follow-up SMS)
            </label>
            <input
              type="text"
              value={form.phoneNumber}
              onChange={(e) =>
                setForm({ ...form, phoneNumber: e.target.value })
              }
              className="w-full sm:max-w-xs rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-2.5 text-sm font-bold text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#F47C2C] focus:bg-white"
            />
          </div>
        </div>

        {/* Industries of Interest */}
        <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 space-y-4 shadow-xs">
          <h2 className="font-black text-[#1B4332] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#F47C2C]" />
            Industries &amp; Areas of Interest
          </h2>
          <p className="text-xs font-semibold text-[#52796F]">
            Tap to toggle — minglr prioritizes attendees and warm connectors in
            these spaces.
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_INDUSTRIES.map((ind) => {
              const selected = form.industries.includes(ind);
              return (
                <button
                  type="button"
                  key={ind}
                  onClick={() => toggleIndustry(ind)}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                    selected
                      ? "bg-[#1B4332] text-white shadow-xs"
                      : "bg-[#F3F5EF] text-[#406253] border border-[#DDE5D7] hover:bg-[#E4EFE7]"
                  }`}
                >
                  {selected ? "✓ " : "+ "}
                  {ind}
                </button>
              );
            })}
          </div>
        </div>

        {/* Aspirations, Skills & Event Goal */}
        <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 space-y-4 shadow-xs">
          <h2 className="font-black text-[#1B4332] flex items-center gap-2">
            <Target className="w-4 h-4 text-[#2D6A4F]" />
            Career Aspirations, Skills &amp; Event Goal
          </h2>

          <div>
            <label className="block text-xs font-extrabold text-[#52796F] uppercase mb-1.5">
              Career Aspirations
            </label>
            <textarea
              rows={2}
              value={form.aspirations}
              onChange={(e) =>
                setForm({ ...form, aspirations: e.target.value })
              }
              className="w-full rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-3 text-sm font-medium text-[#1B4332] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#52796F] uppercase mb-1.5">
              Skills &amp; Expertise
            </label>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {form.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EAF2EC] text-[#1B4332] text-xs font-extrabold border border-[#CDE0D3]"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="hover:text-[#F47C2C] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a skill (e.g., Product Analytics, B2B Sales)..."
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                className="flex-1 rounded-full border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-2 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
              />
              <button
                type="button"
                onClick={addSkill}
                className="px-4 py-2 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#52796F] uppercase mb-1.5">
              What do you want to gain from this event?
            </label>
            <textarea
              rows={2}
              value={form.eventGoal}
              onChange={(e) => setForm({ ...form, eventGoal: e.target.value })}
              className="w-full rounded-2xl border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-3 text-sm font-medium text-[#1B4332] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
            />
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="px-7 py-3.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white font-extrabold text-sm shadow-sm cursor-pointer transition-all"
          >
            Save My Profile
          </button>
          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#2D6A4F]">
              <CheckCircle2 className="w-4 h-4" />
              Profile saved!
            </span>
          )}
        </div>
      </form>

      {/* Real Twilio SMS & Simulated Phone Ring Setup Card */}
      <div className="rounded-[2rem] bg-white border border-[#DDE5D7] p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-black text-[#1B4332] flex items-center gap-2">
              <PhoneIncoming className="w-4 h-4 text-[#F47C2C]" />
              Real 5-Min Phone Ring &amp; SMS (Twilio)
            </h2>
            <p className="text-xs font-semibold text-[#52796F] mt-0.5">
              Connect a free trial Twilio account so your phone genuinely rings
              or gets Lock-Screen SMS cues during events.
            </p>
          </div>
          {twilioReady ? (
            <span className="px-3 py-1 rounded-full bg-[#DCEFE4] text-[#1B4332] text-xs font-extrabold">
              ✓ Twilio Connected
            </span>
          ) : (
            <a
              href="https://console.twilio.com"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-extrabold text-[#1B4332] underline inline-flex items-center gap-1"
            >
              Get free Twilio trial
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {twilioReady ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleSendTestTwilio("sms")}
              className="px-4 py-2 rounded-full bg-[#EAF2EC] hover:bg-[#DCEFE4] text-[#1B4332] text-xs font-extrabold cursor-pointer"
            >
              Send Test SMS to {form.phoneNumber}
            </button>
            <button
              type="button"
              onClick={() => handleSendTestTwilio("call")}
              className="px-4 py-2 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] text-white text-xs font-extrabold cursor-pointer"
            >
              Test Phone Ring Now
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={twilioSid}
              onChange={(e) => setTwilioSid(e.target.value)}
              placeholder="Account SID (AC...)"
              className="rounded-full border border-[#D4E0CE] bg-[#F7F9F4] px-3.5 py-2 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#F47C2C]"
            />
            <input
              type="password"
              value={twilioToken}
              onChange={(e) => setTwilioToken(e.target.value)}
              placeholder="Auth Token"
              className="rounded-full border border-[#D4E0CE] bg-[#F7F9F4] px-3.5 py-2 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#F47C2C]"
            />
            <input
              type="text"
              value={twilioFrom}
              onChange={(e) => setTwilioFrom(e.target.value)}
              placeholder="Twilio Number (+1...)"
              className="rounded-full border border-[#D4E0CE] bg-[#F7F9F4] px-3.5 py-2 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#F47C2C]"
            />
            <div className="sm:col-span-3">
              <button
                type="button"
                disabled={
                  savingTwilio || !twilioSid || !twilioToken || !twilioFrom
                }
                onClick={handleSaveTwilio}
                className="px-5 py-2 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
              >
                {savingTwilio ? "Connecting..." : "Connect Twilio"}
              </button>
            </div>
          </div>
        )}

        {twilioMsg && (
          <div className="text-xs font-extrabold text-[#2D6A4F] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {twilioMsg}
          </div>
        )}
        {twilioErr && (
          <div className="text-xs font-bold text-[#9C4221] flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-[#F47C2C]" />
            {twilioErr}
          </div>
        )}
      </div>
    </div>
  );
}
