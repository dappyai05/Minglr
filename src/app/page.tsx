"use client";

import React from "react";
import Link from "next/link";
import {
  Compass,
  Sparkles,
  PhoneCall,
  Mic,
  Leaf,
  ArrowRight,
  MapPin,
  Calendar,
  Users,
  CheckCircle2,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/lib/app-store";
import { AttendeeAvatar } from "@/components/attendee-avatar";

export default function HomePage() {
  const { profile, event, attendees, contacts, setRescueModalOpen } = useApp();

  const directCount = attendees.filter((a) => a.tier === "direct").length;
  const connectorCount = attendees.filter((a) => a.tier === "connector").length;
  const metCount = attendees.filter((a) => a.met).length;

  const steps = [
    {
      num: "01",
      title: "Discovery",
      subtitle: "Upload guest list & spot Direct Matches + Super-Connectors",
      href: "/discover",
      icon: Compass,
      badge: `${directCount} Top · ${connectorCount} Bridges`,
      cardAccent: "hover:border-[#2D6A4F] hover:shadow-md",
      iconBg: "bg-[#E4EFE7] text-[#1B4332]",
      badgeBg: "bg-[#EAF2EC] text-[#1B4332]",
    },
    {
      num: "02",
      title: "Preparation",
      subtitle: "Relaxed vibe-matched openers & 5-part conversation flow",
      href: "/prep",
      icon: Sparkles,
      badge: `${attendees.filter((a) => a.shortlisted).length} Briefs Ready`,
      cardAccent: "hover:border-[#E5B83B] hover:shadow-md",
      iconBg: "bg-[#FFF3C4] text-[#8D5B00]",
      badgeBg: "bg-[#FFF8DD] text-[#8D5B00]",
    },
    {
      num: "03",
      title: "Practice & Live Coach",
      subtitle: "5-min voice warmup + calm 'At Lunch' pocket wingman",
      href: "/practice",
      icon: PhoneCall,
      badge: "Voice + Live Text",
      cardAccent: "hover:border-[#2D6A4F] hover:shadow-md",
      iconBg: "bg-[#DCEFE4] text-[#1B4332]",
      badgeBg: "bg-[#E8F5EC] text-[#2D6A4F]",
    },
    {
      num: "04",
      title: "Connection",
      subtitle: "Voice memo → Contact card, LinkedIn copy & SMS nudge",
      href: "/contacts",
      icon: Mic,
      badge: `${contacts.length} Logged`,
      cardAccent: "hover:border-[#F47C2C] hover:shadow-md",
      iconBg: "bg-[#FCEAD2] text-[#9C4221]",
      badgeBg: "bg-[#FFF4EC] text-[#9C4221]",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Soothing Botanical Hero */}
      <section className="relative overflow-hidden rounded-[2.25rem] bg-white border border-[#DDE5D7] p-6 sm:p-8 shadow-xs">
        {/* Soft organic botanical blobs */}
        <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#FFF3C4]/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-28 w-56 h-56 rounded-full bg-[#DCEFE4]/80 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF2EC] text-[#1B4332] text-xs font-extrabold">
              <span className="w-2 h-2 rounded-full bg-[#F47C2C]" />
              Calm Botanical Prototype · Zero pressure
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1B4332]">
              {profile.name === "MBA Student" || !profile.name.trim()
                ? "Take a breath — tonight will feel easy."
                : `Take a breath, ${profile.name.split(" ")[0]} — tonight will feel easy.`}
            </h1>
            <p className="text-[#406253] text-base leading-relaxed font-medium">
              Skip the stiff elevator pitches. Pick a few friendly faces at{" "}
              <span className="font-extrabold text-[#1B4332]">
                {event.title}
              </span>
              , warm up for 5 minutes, and keep a polite breather ready in your
              pocket.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-bold text-[#406253]">
              <span className="inline-flex items-center gap-1.5 bg-[#F3F5EF] px-3.5 py-1.5 rounded-full border border-[#DDE5D7]">
                <Calendar className="w-3.5 h-3.5 text-[#1B4332]" />
                {event.date}
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#F3F5EF] px-3.5 py-1.5 rounded-full border border-[#DDE5D7]">
                <MapPin className="w-3.5 h-3.5 text-[#F47C2C]" />
                {event.location}
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#F3F5EF] px-3.5 py-1.5 rounded-full border border-[#DDE5D7]">
                <Users className="w-3.5 h-3.5 text-[#2D6A4F]" />
                {event.totalAttendees} guests analyzed
              </span>
            </div>
          </div>

          {/* Gentle Pace Card */}
          <div className="shrink-0 bg-[#F3F5EF] border border-[#DDE5D7] rounded-[1.75rem] p-5 min-w-[235px] space-y-3">
            <div className="text-xs font-extrabold text-[#52796F] uppercase tracking-wider">
              Tonight&apos;s Gentle Pace
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-black text-[#1B4332]">
                {metCount}
                <span className="text-base font-bold text-[#52796F]">
                  {" "}
                  / {directCount + connectorCount}
                </span>
              </span>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#FFF3C4] text-[#8D5B00]">
                People Met
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-[#DDE5D7] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2D6A4F] via-[#F6D55C] to-[#F47C2C] transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(15, Math.round((metCount / 6) * 100))
                  )}%`,
                }}
              />
            </div>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1B4332] hover:text-[#F47C2C] transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Edit my MBA goals &amp; industries
            </Link>
          </div>
        </div>
      </section>

      {/* The 4 Core Steps Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#1B4332]">Your 5-Step Flow</h2>
          <span className="text-xs font-bold text-[#52796F]">
            Move at your own pace
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <Link
                key={step.num}
                href={step.href}
                className={`group rounded-[2rem] bg-white border border-[#DDE5D7] p-6 shadow-xs transition-all flex flex-col justify-between gap-4 ${step.cardAccent}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${step.iconBg} group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={`text-xs font-extrabold px-3 py-1 rounded-full ${step.badgeBg}`}
                  >
                    {step.badge}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#52796F] uppercase tracking-wider">
                    Step {step.num}
                  </div>
                  <h3 className="text-xl font-black text-[#1B4332] mt-0.5 flex items-center justify-between">
                    {step.title}
                    <ArrowRight className="w-5 h-5 text-[#9BB0A2] group-hover:text-[#1B4332] group-hover:translate-x-1 transition-all" />
                  </h3>
                  <p className="text-sm text-[#52796F] font-medium mt-1">
                    {step.subtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Step 05 Feature Strip — Take a Breather */}
        <div className="rounded-[2rem] bg-gradient-to-r from-[#FFF4EC] via-white to-[#FFF8DD] border border-[#F5CBA7] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-[#F47C2C] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-[#C25410] uppercase tracking-wider">
                Step 05 · Gentle 5-Min Breather
              </div>
              <h3 className="text-lg font-black text-[#1B4332]">
                Need an easy pause? Let minglr ring your phone at minute 5.
              </h3>
              <p className="text-sm text-[#406253] font-medium mt-0.5">
                Tap before walking up — get a discreet SMS or simulated phone
                ring at the 5-minute mark so you can gracefully step away (or
                snooze +5 min if you&apos;re clicking!).
              </p>
            </div>
          </div>
          <button
            onClick={() => setRescueModalOpen(true)}
            className="shrink-0 px-6 py-3 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] text-white font-extrabold text-sm shadow-xs cursor-pointer transition-all"
          >
            Try 5-Sec Demo
          </button>
        </div>
      </section>

      {/* Quick Preview of Top Matches */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#1B4332]">
            Friendly Faces to Meet First
          </h2>
          <Link
            href="/discover"
            className="text-sm font-extrabold text-[#2D6A4F] hover:text-[#F47C2C] transition-colors"
          >
            See all {attendees.length} →
          </Link>
        </div>
        <div className="grid sm:grid-cols-3 gap-3.5">
          {attendees.slice(0, 3).map((person) => (
            <Link
              key={person.id}
              href={`/prep?person=${person.id}`}
              className="rounded-[1.75rem] bg-white border border-[#DDE5D7] p-4.5 hover:border-[#2D6A4F] hover:shadow-md transition-all flex flex-col gap-3"
            >
              <div className="flex items-center gap-3">
                <AttendeeAvatar person={person} className="w-11 h-11 text-sm" />
                <div className="min-w-0">
                  <div className="font-extrabold text-sm text-[#1B4332] truncate flex items-center gap-1.5">
                    {person.name}
                    {person.met && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
                    )}
                  </div>
                  <div className="text-xs font-semibold text-[#52796F] truncate">
                    {person.role} · {person.company}
                  </div>
                </div>
              </div>
              <p className="text-xs text-[#406253] font-medium line-clamp-2 leading-relaxed">
                {person.whyMeet[0]}
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[#FFF3C4] text-[#8D5B00]">
                  Great fit · {person.matchScore}%
                </span>
                <span className="text-xs font-extrabold text-[#52796F]">
                  Open brief →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
