"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Sparkles,
  PhoneCall,
  Mic,
  UserCircle2,
  Home,
  Leaf,
  Clock,
  MessageSquare,
  PhoneIncoming,
  X,
  CheckCircle2,
  Plus,
  Cloud,
} from "lucide-react";
import { cn, APP_NAME } from "@/lib/utils";
import { useApp } from "@/lib/app-store";
import { RescueMode } from "@/types";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Home",
    shortLabel: "Home",
    icon: Home,
    activeBg: "bg-[#1B4332] text-white shadow-sm",
  },
  {
    href: "/discover",
    label: "01 · Discover",
    shortLabel: "Discover",
    icon: Compass,
    activeBg: "bg-[#1B4332] text-white shadow-sm",
  },
  {
    href: "/prep",
    label: "02 · Prep Briefs",
    shortLabel: "Prep",
    icon: Sparkles,
    activeBg: "bg-[#FFF3C4] text-[#7A4E00] border border-[#F6D55C]",
  },
  {
    href: "/practice",
    label: "03 · Practice & Live",
    shortLabel: "Practice",
    icon: PhoneCall,
    activeBg: "bg-[#2D6A4F] text-white shadow-sm",
  },
  {
    href: "/contacts",
    label: "04 · Connections",
    shortLabel: "Contacts",
    icon: Mic,
    activeBg: "bg-[#FCEAD2] text-[#9C4221] border border-[#F5CBA7]",
  },
  {
    href: "/profile",
    label: "My Profile",
    shortLabel: "Profile",
    icon: UserCircle2,
    activeBg: "bg-[#E4EFE7] text-[#1B4332]",
  },
];

function formatCountdown(secondsLeft: number) {
  const s = Math.max(0, secondsLeft);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    authUser,
    cloudStatus,
    profile,
    event,
    attendees,
    contacts,
    rescueTimer,
    startRescueTimer,
    snoozeRescueTimer,
    dismissRescueTimer,
    rescueModalOpen,
    setRescueModalOpen,
  } = useApp();

  const [selectedPerson, setSelectedPerson] = useState(
    attendees[0]?.name || "Maya Lin"
  );
  const [selectedMode, setSelectedMode] = useState<RescueMode>("call");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!rescueTimer || rescueTimer.triggered) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [rescueTimer]);

  const secondsLeft = rescueTimer
    ? Math.max(
        0,
        rescueTimer.durationSeconds -
          Math.floor((now - rescueTimer.startedAt) / 1000)
      )
    : 0;

  return (
    <div className="min-h-screen bg-[#F3F5EF] text-[#1B4332] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar — Soft Botanical Sanctuary */}
      <aside className="hidden md:flex md:w-68 md:flex-col md:fixed md:inset-y-0 bg-[#FAFBF7] border-r border-[#DDE5D7] px-4 py-6 z-30">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 px-2 mb-6 group">
          <div className="w-10 h-10 rounded-full bg-[#1B4332] flex items-center justify-center relative shadow-sm group-hover:scale-105 transition-transform overflow-hidden">
            <span className="w-4 h-4 rounded-full bg-[#F47C2C] absolute bottom-1.5 left-1.5" />
            <span className="w-3 h-3 rounded-full bg-[#F6D55C] absolute top-2 right-2" />
          </div>
          <div>
            <div className="text-xl font-black tracking-tight text-[#1B4332]">
              {APP_NAME}
            </div>
            <div className="text-[11px] font-bold text-[#52796F] tracking-wide">
              calm networking buddy
            </div>
          </div>
        </Link>

        {/* Active Event Pill */}
        <div className="mb-6 rounded-[1.5rem] bg-[#EAF2EC] border border-[#D4E4D8] p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#2D6A4F] uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-[#F47C2C] animate-pulse" />
            Tonight&apos;s Event
          </div>
          <div className="text-sm font-extrabold text-[#1B4332] leading-snug">
            {event.title}
          </div>
          <div className="text-xs font-semibold text-[#52796F] mt-1">
            {event.date}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-bold transition-all",
                  active
                    ? item.activeBg
                    : "text-[#406253] hover:bg-[#E9EFE5] hover:text-[#1B4332]"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.href === "/contacts" && contacts.length > 0 && (
                  <span
                    className={cn(
                      "text-xs px-2 py-0.5 rounded-full font-extrabold",
                      active
                        ? "bg-white/70 text-[#9C4221]"
                        : "bg-[#FCEAD2] text-[#9C4221]"
                    )}
                  >
                    {contacts.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Step 05: Breather · 5m Rescue Launcher */}
        <div className="mt-4 pt-4 border-t border-[#DDE5D7]">
          <button
            onClick={() => setRescueModalOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-[1.5rem] bg-[#FFF4EC] hover:bg-[#FCE8D8] border border-[#F5CBA7] text-[#9C4221] font-extrabold text-sm transition-all cursor-pointer group"
          >
            <span className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#F47C2C] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                <Leaf className="w-4 h-4" />
              </span>
              <span className="text-left">
                <span className="block leading-tight">05 · Breather</span>
                <span className="block text-[11px] font-semibold text-[#B45309]">
                  {rescueTimer && !rescueTimer.triggered
                    ? `Active: ${formatCountdown(secondsLeft)}`
                    : "5-min gentle exit"}
                </span>
              </span>
            </span>
          </button>

          {/* Cloud Sync / Sign-In Link */}
          <Link
            href="/login"
            className="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#F3F5EF] hover:bg-[#E4EFE7] border border-[#DDE5D7] transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Cloud
                className={cn(
                  "w-4 h-4 shrink-0",
                  cloudStatus === "synced"
                    ? "text-[#2D6A4F]"
                    : cloudStatus === "syncing"
                    ? "text-[#F47C2C] animate-pulse"
                    : "text-[#52796F]"
                )}
              />
              <span className="text-xs font-extrabold text-[#1B4332] truncate">
                {authUser
                  ? cloudStatus === "syncing"
                    ? "Syncing..."
                    : "Cloud Synced"
                  : "Sign In · Cloud Sync"}
              </span>
            </span>
            <span className="text-[10px] font-bold text-[#52796F] shrink-0">
              {authUser ? "✓" : "→"}
            </span>
          </Link>

          {/* Mini User Card */}
          <Link
            href="/profile"
            className="mt-3 flex items-center gap-3 px-2 py-2 rounded-2xl hover:bg-[#E9EFE5] transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-[#1B4332] text-[#F6D55C] font-extrabold text-xs flex items-center justify-center">
              {profile.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[#1B4332] truncate">
                {profile.name}
              </div>
              <div className="text-xs font-semibold text-[#52796F] truncate">
                {profile.headline}
              </div>
            </div>
          </Link>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-[#FAFBF7]/95 backdrop-blur-md border-b border-[#DDE5D7] px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#1B4332] flex items-center justify-center relative overflow-hidden">
            <span className="w-3.5 h-3.5 rounded-full bg-[#F47C2C] absolute bottom-1 left-1" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#F6D55C] absolute top-1.5 right-1.5" />
          </div>
          <span className="text-lg font-black tracking-tight text-[#1B4332]">
            {APP_NAME}
          </span>
        </Link>

        <button
          onClick={() => setRescueModalOpen(true)}
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer",
            rescueTimer && !rescueTimer.triggered
              ? "bg-[#F47C2C] text-white shadow-sm animate-pulse"
              : "bg-[#FFF4EC] text-[#9C4221] border border-[#F5CBA7]"
          )}
        >
          <Leaf className="w-3.5 h-3.5" />
          {rescueTimer && !rescueTimer.triggered
            ? `Breather ${formatCountdown(secondsLeft)}`
            : "Breather · 5m"}
        </button>
      </header>

      {/* Active Rescue Timer Floating Banner */}
      {rescueTimer && !rescueTimer.triggered && (
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 bg-[#1B4332] text-white rounded-[1.5rem] shadow-xl px-4 py-3 flex items-center gap-3 border border-[#2D6A4F]">
          <div className="w-9 h-9 rounded-full bg-[#F47C2C] flex items-center justify-center animate-pulse">
            {rescueTimer.mode === "call" ? (
              <PhoneIncoming className="w-4 h-4" />
            ) : (
              <MessageSquare className="w-4 h-4" />
            )}
          </div>
          <div>
            <div className="text-xs text-[#B7E4C7] font-semibold">
              {rescueTimer.mode === "call" ? "Gentle Call" : "Check-In SMS"} for{" "}
              <span className="text-white font-extrabold">
                {rescueTimer.attendeeName}
              </span>
            </div>
            <div className="text-base font-black tabular-nums">
              {formatCountdown(secondsLeft)} remaining
            </div>
          </div>
          <button
            onClick={dismissRescueTimer}
            className="p-1.5 rounded-full hover:bg-white/10 text-[#B7E4C7] hover:text-white cursor-pointer"
            title="Cancel breather timer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 md:pl-68 pb-24 md:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAFBF7]/95 backdrop-blur-md border-t border-[#DDE5D7] px-2 py-2 flex items-center justify-around">
        {NAV_ITEMS.filter((i) => i.href !== "/").map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl text-[11px] font-extrabold transition-all",
                active ? "text-[#1B4332] bg-[#E4EFE7]" : "text-[#52796F]"
              )}
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* STEP 05: BREATHER / BREAK TIME SETUP MODAL */}
      {rescueModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1B4332]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-[#FAFBF7] w-full max-w-md rounded-[2rem] shadow-2xl border border-[#DDE5D7] overflow-hidden">
            <div className="bg-[#1B4332] px-6 py-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#F47C2C] flex items-center justify-center">
                  <Leaf className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-lg leading-tight">
                    Step 05 · Take a Breather
                  </h3>
                  <p className="text-xs text-[#B7E4C7]">
                    A gentle 5-minute check-in via Twilio
                  </p>
                </div>
              </div>
              <button
                onClick={() => setRescueModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-extrabold text-[#52796F] uppercase tracking-wider mb-2">
                  Who are you walking up to?
                </label>
                <select
                  value={selectedPerson}
                  onChange={(e) => setSelectedPerson(e.target.value)}
                  className="w-full rounded-2xl border border-[#D4E0CE] bg-white px-4 py-3 text-sm font-bold text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#F47C2C]"
                >
                  {attendees.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name} ({a.company})
                    </option>
                  ))}
                  <option value="Someone new at the mixer">
                    Someone new I just spotted
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#52796F] uppercase tracking-wider mb-2">
                  How should we tap your shoulder at minute 5?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedMode("call")}
                    className={cn(
                      "p-3.5 rounded-[1.5rem] border-2 text-left transition-all cursor-pointer",
                      selectedMode === "call"
                        ? "border-[#F47C2C] bg-[#FFF4EC]"
                        : "border-[#DDE5D7] bg-white hover:border-[#B7CEB8]"
                    )}
                  >
                    <PhoneIncoming
                      className={cn(
                        "w-5 h-5 mb-2",
                        selectedMode === "call"
                          ? "text-[#F47C2C]"
                          : "text-[#52796F]"
                      )}
                    />
                    <div className="font-extrabold text-sm text-[#1B4332]">
                      Phone Ring
                    </div>
                    <div className="text-xs text-[#52796F] mt-0.5">
                      Rings {profile.phoneNumber} for a smooth exit
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMode("sms")}
                    className={cn(
                      "p-3.5 rounded-[1.5rem] border-2 text-left transition-all cursor-pointer",
                      selectedMode === "sms"
                        ? "border-[#1B4332] bg-[#EAF2EC]"
                        : "border-[#DDE5D7] bg-white hover:border-[#B7CEB8]"
                    )}
                  >
                    <MessageSquare
                      className={cn(
                        "w-5 h-5 mb-2",
                        selectedMode === "sms"
                          ? "text-[#1B4332]"
                          : "text-[#52796F]"
                      )}
                    />
                    <div className="font-extrabold text-sm text-[#1B4332]">
                      Discreet SMS
                    </div>
                    <div className="text-xs text-[#52796F] mt-0.5">
                      Soft lock-screen text check-in
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  onClick={() =>
                    startRescueTimer(selectedPerson, selectedMode, 300)
                  }
                  className="w-full py-3.5 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Clock className="w-4 h-4" />
                  Start 5-Minute Breather Timer
                </button>
                <button
                  onClick={() =>
                    startRescueTimer(selectedPerson, selectedMode, 5)
                  }
                  className="w-full py-2.5 rounded-full bg-[#E8EFE5] hover:bg-[#DCE7D7] text-[#1B4332] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F47C2C]" />
                  Demo Preview: Trigger in 5 Seconds
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIMULATED INCOMING RESCUE CALL / SMS OVERLAY */}
      {rescueTimer?.triggered && (
        <div className="fixed inset-0 z-50 bg-[#0F241B]/80 backdrop-blur-md flex items-center justify-center p-4">
          {rescueTimer.mode === "call" ? (
            <div className="w-full max-w-xs rounded-[2.5rem] bg-gradient-to-b from-[#1B4332] to-[#112A1F] text-white p-8 shadow-2xl border border-[#2D6A4F] text-center space-y-6">
              <div className="text-xs font-extrabold uppercase tracking-widest text-[#F6D55C] animate-pulse">
                Incoming Call · minglr Breather
              </div>
              <div className="w-24 h-24 rounded-full bg-[#F47C2C]/20 border-4 border-[#F47C2C] mx-auto flex items-center justify-center animate-bounce">
                <PhoneIncoming className="w-10 h-10 text-[#F47C2C]" />
              </div>
              <div>
                <h3 className="text-2xl font-black">Study Group Lead</h3>
                <p className="text-sm text-[#B7E4C7] mt-1">
                  5 min check-in with {rescueTimer.attendeeName}
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5 text-xs text-[#E8F5E9] leading-relaxed">
                🌿 <strong>Easy exit line:</strong> &ldquo;So sorry, I need to
                take this quick call — really enjoyed meeting you! Let&apos;s
                stay in touch on LinkedIn.&rdquo;
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => snoozeRescueTimer(300)}
                  className="py-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Keep going (+5m)
                </button>
                <Link
                  href={`/contacts?newFrom=${encodeURIComponent(rescueTimer.attendeeName)}`}
                  onClick={dismissRescueTimer}
                  className="py-3.5 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <Mic className="w-4 h-4" />
                  Exit &amp; Log Note
                </Link>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-sm rounded-[2rem] bg-[#FAFBF7] p-6 shadow-2xl border border-[#DDE5D7] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#1B4332] text-[#F6D55C] flex items-center justify-center">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-[#52796F] uppercase">
                      SMS · Just Now
                    </div>
                    <div className="text-sm font-black text-[#1B4332]">
                      minglr check-in
                    </div>
                  </div>
                </div>
                <button
                  onClick={dismissRescueTimer}
                  className="p-1.5 rounded-full hover:bg-[#E8EFE5] text-[#52796F] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#EAF2EC] p-4 text-sm text-[#1B4332] leading-relaxed font-medium">
                &ldquo;Hey{" "}
                {profile.name === "MBA Student" || !profile.name.trim()
                  ? "there"
                  : profile.name.split(" ")[0]}
                ! Gentle 5-minute check-in from your chat with{" "}
                <strong>{rescueTimer.attendeeName}</strong>. Need an easy
                excuse to grab water and recharge? You&apos;re doing
                great!&rdquo;
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => snoozeRescueTimer(300)}
                  className="py-3 rounded-full bg-[#E8EFE5] hover:bg-[#DCE7D7] text-[#1B4332] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#2D6A4F]" />
                  Flowing! (+5m)
                </button>
                <Link
                  href={`/contacts?newFrom=${encodeURIComponent(rescueTimer.attendeeName)}`}
                  onClick={dismissRescueTimer}
                  className="py-3 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <Mic className="w-4 h-4" />
                  Done · Voice Note
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
