export type AttendeeTier = "direct" | "connector" | "directory";
export type PersonalityVibe = "casual" | "balanced" | "formal";
export type RescueMode = "sms" | "call";

export interface StudentProfile {
  name: string;
  headline: string;
  background: string;
  industries: string[];
  aspirations: string;
  skills: string[];
  eventGoal: string;
  linkedinProfileUrl?: string;
  phoneNumber: string;
  defaultRescueMode: RescueMode;
}

export interface ConversationFlow {
  opening: string;
  exploration: string;
  connection: string;
  opportunity: string;
  closing: string;
}

export interface Attendee {
  id: string;
  name: string;
  role: string;
  company: string;
  location: string;
  initials: string;
  photoUrl?: string;
  avatarBg: string;
  avatarText: string;
  tier: AttendeeTier;
  matchScore: number;
  tags: string[];
  whyMeet: string[];
  connectorBridge?: string;
  personalityVibe: PersonalityVibe;
  vibeCue: string;
  recentNews: string;
  openers: {
    casual: string;
    balanced: string;
    formal: string;
  };
  conversationFlow: ConversationFlow;
  linkedinUrl: string;
  met: boolean;
  shortlisted: boolean;
  researchedLive?: boolean;
  groundingSources?: { title: string; url: string }[];
}

export interface NetworkingEvent {
  id: string;
  title: string;
  date: string;
  location: string;
  eventGoal: string;
  totalAttendees: number;
}

export interface PracticeEvaluation {
  overallScore: number;
  confidenceClarity: { score: number; note: string };
  questionQuality: { score: number; note: string };
  commonGround: { score: number; note: string };
  naturalFeel: { score: number; note: string };
  missedOpportunities: string[];
  coachingTakeaway: string;
}

export interface ContactRecord {
  id: string;
  attendeeId?: string;
  name: string;
  role: string;
  company: string;
  eventTitle: string;
  metAt: string;
  rawVoiceTranscript: string;
  summaryBullets: string[];
  linkedinMessage: string;
  followUpAction: string;
  reconnectDate: string;
  reconnectSmsScheduled: boolean;
  status: "to-send" | "connected" | "followed-up";
}

export interface ActiveRescueTimer {
  attendeeName: string;
  mode: RescueMode;
  startedAt: number;
  durationSeconds: number; // default 300 (5 mins), demo option 10s
  triggered: boolean;
}
