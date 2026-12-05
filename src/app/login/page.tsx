"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Cloud,
  Mail,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  LogOut,
  ShieldCheck,
  ArrowRight,
  KeyRound,
} from "lucide-react";
import { useApp } from "@/lib/app-store";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabase/client";

const SCHEMA_SQL_SNIPPET = `create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.events (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table if not exists public.attendees (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null default 'sea-fintech-mixer',
  sort_order integer not null default 0,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table if not exists public.contacts (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.attendees enable row level security;
alter table public.contacts enable row level security;
drop policy if exists "Users manage own profile" on public.profiles;
drop policy if exists "Users manage own events" on public.events;
drop policy if exists "Users manage own attendees" on public.attendees;
drop policy if exists "Users manage own contacts" on public.contacts;
create policy "Users manage own profile" on public.profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own events" on public.events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own attendees" on public.attendees for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own contacts" on public.contacts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);`;

export default function LoginPage() {
  const { authUser, cloudStatus, signOut } = useApp();
  const configured = isSupabaseClientConfigured();

  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [authErr, setAuthErr] = useState<string | null>(null);

  // Easy local Supabase connection form (when not configured yet)
  const [supabaseUrl, setSupabaseUrl] = useState("");
  const [supabaseAnonKey, setSupabaseAnonKey] = useState("");
  const [savingKeys, setSavingKeys] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleGoogleSignIn = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthErr(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setAuthErr(
        error.message.includes("provider")
          ? "Google provider isn't enabled in your Supabase dashboard yet — enable it under Authentication → Providers → Google, or use the Email Magic Link right below!"
          : error.message
      );
      setAuthLoading(false);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !email.trim()) return;
    setAuthLoading(true);
    setAuthErr(null);
    setAuthMsg(null);

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setAuthLoading(false);
    if (error) {
      setAuthErr(error.message);
    } else {
      setOtpSent(true);
      setAuthMsg(
        `Sent to ${email.trim()}! Click the email link (on the same device) OR paste the 6-digit code below.`
      );
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !email.trim() || !otpCode.trim()) return;
    setAuthLoading(true);
    setAuthErr(null);

    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otpCode.trim(),
      type: "email",
    });

    setAuthLoading(false);
    if (error) {
      setAuthErr(error.message);
    } else {
      setAuthMsg("Signed in! Your Cloud Sync is now active.");
    }
  };

  const handleSaveSupabaseKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKeys(true);
    setAuthErr(null);
    setSavedNotice(null);

    try {
      const res = await fetch("/api/save-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entries: {
            NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
            NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save keys.");
      setSavedNotice(
        "Supabase keys saved to .env.local! Tell Antigravity 'supabase saved' to restart the dev server (required once for NEXT_PUBLIC_ keys) and Google Sign-In will light up immediately."
      );
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : "Could not save keys.");
    } finally {
      setSavingKeys(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-2">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DCEFE4] text-[#1B4332] text-xs font-extrabold mb-2">
          <Cloud className="w-3.5 h-3.5" />
          CLOUD SYNC &amp; ACCOUNTS
        </div>
        <h1 className="text-3xl font-black tracking-tight text-[#1B4332]">
          Prep on laptop, use live on your phone
        </h1>
        <p className="text-sm font-medium text-[#52796F] mt-1">
          Sign in to sync your MBA profile, ranked guest lists, face photos, and
          voice notes privately across devices — and let classmates use their
          own accounts.
        </p>
      </div>

      {/* CASE 1: ALREADY SIGNED IN */}
      {authUser ? (
        <div className="rounded-[2.25rem] bg-white border-2 border-[#B7D6C1] p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full bg-[#1B4332] text-[#F6D55C] flex items-center justify-center font-black">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-[#2D6A4F] uppercase tracking-wider">
                  {cloudStatus === "syncing"
                    ? "Syncing to Cloud..."
                    : "Cloud Sync Active"}
                </div>
                <div className="text-lg font-black text-[#1B4332]">
                  {authUser.email}
                </div>
              </div>
            </div>
            <button
              onClick={signOut}
              className="px-4 py-2 rounded-full bg-[#FFF4EC] hover:bg-[#FCE8D8] text-[#9C4221] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>

          <div className="rounded-2xl bg-[#F4F8F2] border border-[#DDE8DA] p-4 text-xs font-semibold text-[#406253] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
            <span>
              Protected by Supabase Row-Level Security: only your signed-in
              account can read or edit your uploaded event lists, face photos,
              and voice notes.
            </span>
          </div>

          <Link
            href="/discover"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-sm font-extrabold"
          >
            Go to Discovery
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : configured ? (
        /* CASE 2: SUPABASE CONFIGURED — READY FOR GOOGLE SIGN-IN & MAGIC LINK */
        <div className="rounded-[2.25rem] bg-white border border-[#DDE5D7] p-6 sm:p-8 shadow-xs space-y-6">
          <button
            type="button"
            disabled={authLoading}
            onClick={handleGoogleSignIn}
            className="w-full py-3.5 px-6 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2.5 cursor-pointer transition-all"
          >
            <span className="w-5 h-5 rounded-full bg-white text-[#1B4332] font-black text-xs flex items-center justify-center">
              G
            </span>
            Continue with Google
          </button>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#DDE5D7] w-full" />
            <span className="bg-white px-3 text-xs font-extrabold text-[#52796F] uppercase">
              or instant email link
            </span>
            <div className="border-t border-[#DDE5D7] w-full" />
          </div>

          <form onSubmit={handleMagicLink} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@mba.edu or Gmail..."
                className="flex-1 rounded-full border border-[#D4E0CE] bg-[#F7F9F4] px-4 py-3 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:bg-white"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="px-6 py-3 rounded-full bg-[#F47C2C] hover:bg-[#DF6A1D] disabled:opacity-50 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Mail className="w-4 h-4" />
                Send Magic Link
              </button>
            </div>
            <p className="text-[11px] font-semibold text-[#52796F] px-2">
              Email Magic Link works immediately on every new Supabase project —
              no password to remember!
            </p>
          </form>

          {otpSent && (
            <form
              onSubmit={handleVerifyOtp}
              className="rounded-2xl bg-[#F4F8F2] border border-[#DDE8DA] p-4 space-y-2.5"
            >
              <div className="text-xs font-extrabold text-[#1B4332]">
                Have a 6-digit code in that email? Enter it here:
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="6-digit code (e.g. 123456)"
                  className="flex-1 rounded-full border border-[#D4E0CE] bg-white px-4 py-2 text-sm font-bold tracking-widest text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
                <button
                  type="submit"
                  disabled={authLoading || otpCode.trim().length < 6}
                  className="px-5 py-2 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
                >
                  Verify Code
                </button>
              </div>
            </form>
          )}

          {authMsg && (
            <div className="rounded-2xl bg-[#EAF2EC] border border-[#B7D6C1] p-4 text-xs font-extrabold text-[#1B4332] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
              <span>{authMsg}</span>
            </div>
          )}

          {authErr && (
            <div className="rounded-2xl bg-[#FFF4EC] border border-[#F5CBA7] p-4 text-xs font-bold text-[#9C4221] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
              <span>{authErr}</span>
            </div>
          )}
        </div>
      ) : (
        /* CASE 3: EASY 3-STEP SUPABASE SETUP RIGHT INSIDE THE BROWSER */
        <div className="rounded-[2.25rem] bg-white border border-[#DDE5D7] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-2 text-sm font-black text-[#1B4332]">
            <KeyRound className="w-4 h-4 text-[#F47C2C]" />
            Connect your free Supabase project (3 quick steps)
          </div>

          <ol className="space-y-3 text-xs font-semibold text-[#406253]">
            <li className="rounded-2xl bg-[#F7F9F4] border border-[#DDE5D7] p-4 space-y-1">
              <div className="font-black text-[#1B4332]">
                1. Create a free Supabase project
              </div>
              <p>
                Go to{" "}
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#1B4332] underline font-extrabold inline-flex items-center gap-0.5"
                >
                  supabase.com/dashboard
                  <ExternalLink className="w-3 h-3" />
                </a>
                , sign in with GitHub or Google, and click{" "}
                <strong>New project</strong> (Free tier, no credit card).
              </p>
            </li>

            <li className="rounded-2xl bg-[#F7F9F4] border border-[#DDE5D7] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-black text-[#1B4332]">
                  2. Create your private tables (1-click copy)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(SCHEMA_SQL_SNIPPET);
                    setCopiedSql(true);
                    setTimeout(() => setCopiedSql(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-[#EAF2EC] border border-[#DDE5D7] text-[11px] font-extrabold text-[#1B4332] flex items-center gap-1 cursor-pointer"
                >
                  {copiedSql ? (
                    <>
                      <Check className="w-3 h-3 text-[#2D6A4F]" />
                      Copied SQL!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy SQL Schema
                    </>
                  )}
                </button>
              </div>
              <p>
                In Supabase left menu → click <strong>SQL Editor</strong> →{" "}
                <strong>New query</strong> → paste the SQL above → click{" "}
                <strong>Run</strong>.
              </p>
            </li>

            <li className="rounded-2xl bg-[#F7F9F4] border border-[#DDE5D7] p-4 space-y-3">
              <div className="font-black text-[#1B4332]">
                3. Paste your Project URL &amp; Publishable/Anon Key
              </div>
              <p>
                In Supabase → <strong>Project Settings → API</strong> (or{" "}
                <strong>Connect</strong> button at the top), copy your{" "}
                <strong>Project URL</strong> and{" "}
                <strong>anon / publishable key</strong> below:
              </p>

              <form onSubmit={handleSaveSupabaseKeys} className="space-y-2.5">
                <input
                  type="text"
                  required
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  placeholder="Project URL (https://xxxxx.supabase.co)"
                  className="w-full rounded-full bg-white border border-[#D4E0CE] px-4 py-2.5 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
                <input
                  type="password"
                  required
                  value={supabaseAnonKey}
                  onChange={(e) => setSupabaseAnonKey(e.target.value)}
                  placeholder="Anon / Publishable Key (eyJ... or sb_publishable_...)"
                  className="w-full rounded-full bg-white border border-[#D4E0CE] px-4 py-2.5 text-xs text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
                <button
                  type="submit"
                  disabled={savingKeys}
                  className="px-6 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
                >
                  {savingKeys ? "Saving..." : "Connect Supabase"}
                </button>
              </form>
            </li>
          </ol>

          {savedNotice && (
            <div className="rounded-2xl bg-[#EAF2EC] border border-[#B7D6C1] p-4 text-xs font-extrabold text-[#1B4332] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
              <span>{savedNotice}</span>
            </div>
          )}

          {authErr && (
            <div className="rounded-2xl bg-[#FFF4EC] border border-[#F5CBA7] p-4 text-xs font-bold text-[#9C4221] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#F47C2C] shrink-0 mt-0.5" />
              <span>{authErr}</span>
            </div>
          )}

          <div className="pt-2 border-t border-[#EBF0E7] flex items-center justify-between text-xs font-bold text-[#52796F]">
            <span>No rush — everything already saves locally on your Mac.</span>
            <Link href="/" className="text-[#1B4332] hover:underline">
              Back to app →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
