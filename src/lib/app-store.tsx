"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  ActiveRescueTimer,
  Attendee,
  ContactRecord,
  NetworkingEvent,
  RescueMode,
  StudentProfile,
} from "@/types";
import {
  DEFAULT_PROFILE,
  SAMPLE_ATTENDEES,
  SAMPLE_CONTACTS,
  SAMPLE_EVENT,
} from "@/lib/sample-data";
import {
  getSupabaseBrowserClient,
  setSupabaseRuntimeConfig,
} from "@/lib/supabase/client";

export interface AuthUserInfo {
  id: string;
  email: string;
}

export type CloudSyncStatus = "local" | "syncing" | "synced" | "error";

interface AppContextValue {
  authUser: AuthUserInfo | null;
  cloudStatus: CloudSyncStatus;
  signOut: () => Promise<void>;
  profile: StudentProfile;
  updateProfile: (updated: StudentProfile) => void;
  setDefaultRescueMode: (mode: RescueMode) => void;
  event: NetworkingEvent;
  attendees: Attendee[];
  addAttendees: (newPeople: Attendee[]) => void;
  replaceAttendees: (newPeople: Attendee[]) => void;
  updateAttendee: (attendeeId: string, patch: Partial<Attendee>) => void;
  resetToSampleEvent: () => void;
  toggleMet: (attendeeId: string) => void;
  toggleShortlist: (attendeeId: string) => void;
  contacts: ContactRecord[];
  addContact: (contact: ContactRecord) => void;
  updateContactStatus: (
    contactId: string,
    status: ContactRecord["status"]
  ) => void;
  toggleReconnectSms: (contactId: string) => void;
  rescueTimer: ActiveRescueTimer | null;
  startRescueTimer: (
    attendeeName: string,
    mode: RescueMode,
    durationSeconds?: number,
    options?: { sendLockScreenFlow?: boolean; flowLines?: string[] }
  ) => void;
  snoozeRescueTimer: (extraSeconds?: number) => void;
  dismissRescueTimer: () => void;
  rescueModalOpen: boolean;
  setRescueModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = "minglr_phase1_state_v2";

export function AppProvider({
  children,
  supabaseUrl,
  supabaseAnonKey,
}: {
  children: React.ReactNode;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}) {
  setSupabaseRuntimeConfig(supabaseUrl, supabaseAnonKey);
  const [authUser, setAuthUser] = useState<AuthUserInfo | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>("local");

  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [event] = useState<NetworkingEvent>(SAMPLE_EVENT);
  const [attendees, setAttendees] = useState<Attendee[]>(SAMPLE_ATTENDEES);
  const [contacts, setContacts] = useState<ContactRecord[]>(SAMPLE_CONTACTS);
  const [rescueTimer, setRescueTimer] = useState<ActiveRescueTimer | null>(
    null
  );
  const [rescueModalOpen, setRescueModalOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const cloudLoadedRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cloudScheduledRef = useRef(false);

  // 1. Load saved local state first for instant render
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.profile) setProfile(parsed.profile);
        if (parsed.attendees) setAttendees(parsed.attendees);
        if (parsed.contacts) setContacts(parsed.contacts);
      }
    } catch {
      // ignore malformed local state
    }
    setHydrated(true);
  }, []);

  // 2. Listen to Supabase Auth session & load private cloud rows when signed in
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const loadUserCloudData = async (userId: string) => {
      setCloudStatus("syncing");
      try {
        const [profRes, attRes, conRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("data")
            .eq("user_id", userId)
            .maybeSingle(),
          supabase
            .from("attendees")
            .select("data")
            .eq("user_id", userId)
            .order("sort_order", { ascending: true }),
          supabase
            .from("contacts")
            .select("data")
            .eq("user_id", userId)
            .order("created_at", { ascending: false }),
        ]);

        if (profRes.data?.data && Object.keys(profRes.data.data).length > 0) {
          setProfile(profRes.data.data as StudentProfile);
        }
        if (attRes.data && attRes.data.length > 0) {
          setAttendees(attRes.data.map((row) => row.data as Attendee));
        }
        if (conRes.data && conRes.data.length > 0) {
          setContacts(conRes.data.map((row) => row.data as ContactRecord));
        }

        cloudLoadedRef.current = true;
        setCloudStatus("synced");
      } catch {
        setCloudStatus("error");
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setAuthUser({
          id: data.user.id,
          email: data.user.email || "MBA Student",
        });
        loadUserCloudData(data.user.id);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setAuthUser({
            id: session.user.id,
            email: session.user.email || "MBA Student",
          });
          loadUserCloudData(session.user.id);
        } else {
          setAuthUser(null);
          cloudLoadedRef.current = false;
          setCloudStatus("local");
        }
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // 3. Persist locally AND sync seamlessly to Supabase cloud when signed in
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ profile, attendees, contacts })
      );
    } catch {
      // ignore storage quota errors
    }

    if (!authUser || !cloudLoadedRef.current) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      setCloudStatus("syncing");
      try {
        await supabase.from("profiles").upsert({
          user_id: authUser.id,
          data: profile,
          updated_at: new Date().toISOString(),
        });

        await supabase.from("events").upsert({
          id: event.id,
          user_id: authUser.id,
          data: event,
          updated_at: new Date().toISOString(),
        });

        // Sync attendees cleanly for the active event
        await supabase.from("attendees").delete().eq("user_id", authUser.id);
        if (attendees.length > 0) {
          await supabase.from("attendees").insert(
            attendees.map((a, idx) => ({
              id: a.id,
              user_id: authUser.id,
              event_id: event.id,
              sort_order: idx,
              data: a,
              updated_at: new Date().toISOString(),
            }))
          );
        }

        // Sync contacts
        if (contacts.length > 0) {
          await supabase.from("contacts").upsert(
            contacts.map((c) => ({
              id: c.id,
              user_id: authUser.id,
              data: c,
            }))
          );
        }

        setCloudStatus("synced");
      } catch {
        setCloudStatus("error");
      }
    }, 900);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [profile, attendees, contacts, event, hydrated, authUser]);

  // Countdown tick for active Break Time rescue timer (also fires live Twilio SMS/Ring when configured!)
  useEffect(() => {
    if (!rescueTimer || rescueTimer.triggered) return;
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - rescueTimer.startedAt) / 1000);
      if (elapsed >= rescueTimer.durationSeconds) {
        setRescueTimer((prev) => (prev ? { ...prev, triggered: true } : null));
        if (!cloudScheduledRef.current && profile.phoneNumber) {
          fetch("/api/alerts/deliver", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kind: "breather",
              phoneNumber: profile.phoneNumber,
              studentName: profile.name,
              attendeeName: rescueTimer.attendeeName,
              mode: rescueTimer.mode,
            }),
          }).catch(() => {});
        }
      }
    }, 500);
    return () => clearInterval(interval);
  }, [rescueTimer, profile.phoneNumber, profile.name]);

  const signOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    cloudLoadedRef.current = false;
    setCloudStatus("local");
  };

  const updateProfile = (updated: StudentProfile) => setProfile(updated);

  const setDefaultRescueMode = (mode: RescueMode) => {
    setProfile((prev) => ({ ...prev, defaultRescueMode: mode }));
  };

  const addAttendees = (newPeople: Attendee[]) => {
    setAttendees((prev) => [...newPeople, ...prev]);
  };

  const replaceAttendees = (newPeople: Attendee[]) => {
    setAttendees(newPeople);
  };

  const updateAttendee = (attendeeId: string, patch: Partial<Attendee>) => {
    setAttendees((prev) =>
      prev.map((a) => (a.id === attendeeId ? { ...a, ...patch } : a))
    );
  };

  const resetToSampleEvent = () => {
    setAttendees(SAMPLE_ATTENDEES);
  };

  const toggleMet = (attendeeId: string) => {
    setAttendees((prev) =>
      prev.map((a) => (a.id === attendeeId ? { ...a, met: !a.met } : a))
    );
  };

  const toggleShortlist = (attendeeId: string) => {
    setAttendees((prev) =>
      prev.map((a) =>
        a.id === attendeeId ? { ...a, shortlisted: !a.shortlisted } : a
      )
    );
  };

  const addContact = (contact: ContactRecord) => {
    setContacts((prev) => [contact, ...prev]);
    if (contact.attendeeId) {
      setAttendees((prev) =>
        prev.map((a) =>
          a.id === contact.attendeeId ? { ...a, met: true } : a
        )
      );
    }
  };

  const updateContactStatus = (
    contactId: string,
    status: ContactRecord["status"]
  ) => {
    setContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, status } : c))
    );
  };

  const toggleReconnectSms = (contactId: string) => {
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId
          ? { ...c, reconnectSmsScheduled: !c.reconnectSmsScheduled }
          : c
      )
    );
  };

  const startRescueTimer = (
    attendeeName: string,
    mode: RescueMode,
    durationSeconds = 300,
    options?: { sendLockScreenFlow?: boolean; flowLines?: string[] }
  ) => {
    cloudScheduledRef.current = false;
    setRescueTimer({
      attendeeName,
      mode,
      startedAt: Date.now(),
      durationSeconds,
      triggered: false,
    });
    setRescueModalOpen(false);

    // Fire optional Lock-Screen 5-step SMS + QStash cloud timer in background
    if (profile.phoneNumber) {
      fetch("/api/alerts/breather", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: profile.phoneNumber,
          studentName: profile.name,
          attendeeName,
          mode,
          delaySeconds: durationSeconds,
          sendLockScreenFlow: Boolean(options?.sendLockScreenFlow),
          flowLines: options?.flowLines || [],
        }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data?.cloudScheduled) {
            cloudScheduledRef.current = true;
          }
        })
        .catch(() => {});
    }
  };

  const snoozeRescueTimer = (extraSeconds = 300) => {
    setRescueTimer((prev) =>
      prev
        ? {
            ...prev,
            startedAt: Date.now(),
            durationSeconds: extraSeconds,
            triggered: false,
          }
        : null
    );
  };

  const dismissRescueTimer = () => {
    setRescueTimer(null);
  };

  return (
    <AppContext.Provider
      value={{
        authUser,
        cloudStatus,
        signOut,
        profile,
        updateProfile,
        setDefaultRescueMode,
        event,
        attendees,
        addAttendees,
        replaceAttendees,
        updateAttendee,
        resetToSampleEvent,
        toggleMet,
        toggleShortlist,
        contacts,
        addContact,
        updateContactStatus,
        toggleReconnectSms,
        rescueTimer,
        startRescueTimer,
        snoozeRescueTimer,
        dismissRescueTimer,
        rescueModalOpen,
        setRescueModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
