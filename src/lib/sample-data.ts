import {
  Attendee,
  ContactRecord,
  NetworkingEvent,
  StudentProfile,
} from "@/types";

export const DEFAULT_PROFILE: StudentProfile = {
  name: "MBA Student",
  headline: "MBA Candidate, Class of 2027",
  background:
    "4 years in management consulting focusing on digital payments & retail banking across Asia. Built go-to-market models for two regional digital wallets.",
  industries: ["FinTech", "Product Management", "Payments", "Consumer AI"],
  aspirations:
    "Transition into a Senior Product Manager role at a high-growth FinTech expanding across Southeast Asia.",
  skills: [
    "Go-to-Market Strategy",
    "Payments Economics",
    "Customer Discovery",
    "SQL & Analytics",
    "Cross-Border Growth",
  ],
  eventGoal:
    "Meet 5–6 FinTech product leaders & alumni to understand how PMs are tackling Southeast Asia merchant acquisition, and find warm referrals for summer PM internships.",
  phoneNumber: "+65 9123 4567",
  defaultRescueMode: "sms",
};

export const SAMPLE_EVENT: NetworkingEvent = {
  id: "sea-fintech-mixer",
  title: "SEA FinTech & Product Leadership Mixer",
  date: "Thu, Dec 10 · 6:30 PM",
  location: "Marina Bay Innovation Hub, Level 14",
  eventGoal:
    "Explore PM roles in SEA FinTech & meet connectors who hire or advise MBA product talent.",
  totalAttendees: 84,
};

export const SAMPLE_ATTENDEES: Attendee[] = [
  {
    id: "att-1",
    name: "Maya Lin",
    role: "Group Product Manager, Growth",
    company: "KiloPay",
    location: "Singapore",
    initials: "ML",
    photoUrl: "/avatars/maya.png",
    avatarBg: "bg-[#FCEAD2]",
    avatarText: "text-[#9C4221]",
    tier: "direct",
    matchScore: 96,
    tags: ["FinTech", "SEA Expansion", "Ex-Consultant", "Hiring PMs"],
    whyMeet: [
      "Both of you share a passion for FinTech & customer acquisition in Southeast Asia.",
      "She pivoted from consulting into Product Management — the exact move you want to make.",
      "KiloPay just announced expansion into Vietnam and the Philippines next quarter.",
    ],
    personalityVibe: "casual",
    vibeCue:
      "Writes witty, laid-back LinkedIn threads about payment UX & loves coffee chats. Skip the stiff corporate pitch!",
    recentNews:
      "KiloPay raised a $45M Series B last month to scale QR-code merchant onboarding in Tier-2 Vietnamese cities.",
    openers: {
      casual:
        "Hey Maya! I loved your post last week about how brutal QR onboarding still is for street merchants. Are you surviving the Vietnam launch prep?",
      balanced:
        "I've been exploring how FinTech teams are approaching customer acquisition in Southeast Asia. I noticed you lead growth product at KiloPay — how are you seeing merchant onboarding evolve this year?",
      formal:
        "Good evening Maya. Congratulations on KiloPay's recent Series B. Given my background in regional payment strategy, I'd love to hear your perspective on merchant acquisition as you expand into Vietnam.",
    },
    conversationFlow: {
      opening:
        "Establish common ground around SEA merchant acquisition & her consulting-to-PM jump.",
      exploration:
        "Ask what surprised her most about merchant behavior in Vietnam vs. Singapore.",
      connection:
        "Briefly share one quick takeaway from your digital wallet GTM project (30 seconds max!).",
      opportunity:
        "Ask what qualities she looks for when hiring former consultants onto her product team.",
      closing:
        "Suggest a quick 15-min coffee or LinkedIn follow-up after the event so you don't monopolize her time.",
    },
    linkedinUrl: "https://linkedin.com/in/",
    met: false,
    shortlisted: true,
  },
  {
    id: "att-2",
    name: "Rohan Deshmukh",
    role: "VP of Product, Cross-Border",
    company: "Nuvio Financial",
    location: "Singapore / Mumbai",
    initials: "RD",
    photoUrl: "/avatars/rohan.png",
    avatarBg: "bg-[#DCEFE4]",
    avatarText: "text-[#1B4332]",
    tier: "direct",
    matchScore: 93,
    tags: ["Cross-Border", "VP Product", "MBA Alum"],
    whyMeet: [
      "Leads cross-border remittances — directly aligned with your payments economics skill set.",
      "MBA alumnus who actively mentors students pivoting into product leadership.",
      "Nuvio is testing AI-assisted fraud checks for SMEs, tying into your Consumer AI interest.",
    ],
    personalityVibe: "balanced",
    vibeCue:
      "Warm, analytical storyteller who enjoys sharp questions over small talk. Appreciates curiosity and brevity.",
    recentNews:
      "Spoke on a FinTech podcast about instant B2B settlement corridors between Singapore and India.",
    openers: {
      casual:
        "Hey Rohan! Fellow MBA here — I caught your podcast episode on Singapore-India payment rails and had to come say hi.",
      balanced:
        "Hi Rohan, I saw you're leading cross-border product at Nuvio. I worked on payment economics before my MBA and was really curious how instant corridors are changing your SME roadmap.",
      formal:
        "Hello Rohan, pleasure to meet a fellow alumnus. Your work scaling Nuvio's cross-border product suite is fascinating — I'd love to learn how regulatory shifts are shaping your priorities.",
    },
    conversationFlow: {
      opening:
        "Mention the alumni connection and his recent talk on instant B2B corridors.",
      exploration:
        "Ask where the biggest friction still hides in cross-border SME onboarding.",
      connection:
        "Mention your payments economics background and curiosity about building vs. advising.",
      opportunity:
        "Ask how MBA summer interns typically add the most value on his product team.",
      closing:
        "Offer to send a quick note on LinkedIn — ask if he prefers email or LinkedIn.",
    },
    linkedinUrl: "https://linkedin.com/in/",
    met: true,
    shortlisted: true,
  },
  {
    id: "att-3",
    name: "Chloe Tan",
    role: "Senior Product Manager, Consumer AI",
    company: "GrabFin",
    location: "Singapore",
    initials: "CT",
    photoUrl: "/avatars/chloe.png",
    avatarBg: "bg-[#FFF3C4]",
    avatarText: "text-[#8D5B00]",
    tier: "direct",
    matchScore: 90,
    tags: ["SuperApp", "Consumer AI", "FinTech"],
    whyMeet: [
      "Works right at the intersection of FinTech and Consumer AI — your top two industries.",
      "Builds credit & micro-lending experiences for millions of everyday Southeast Asian users.",
      "Her team regularly recruits MBA Product Management interns in Q1.",
    ],
    personalityVibe: "casual",
    vibeCue:
      "Super energetic and approachable — loves swapping weird product examples and candid stories about experiments that flopped.",
    recentNews:
      "Recently shipped an AI-guided savings coach inside the Grab app for first-time savers.",
    openers: {
      casual:
        "Hey Chloe! Be honest — what's the funniest unexpected thing users tried to ask your new AI savings coach?",
      balanced:
        "Hi Chloe! I noticed you're working on Consumer AI inside GrabFin. I'm really fascinated by how AI can build financial trust with first-time users — how has the launch been going?",
      formal:
        "Hello Chloe, I've been following GrabFin's integration of generative AI into consumer financial tools. I'd appreciate hearing what metrics matter most when measuring user trust.",
    },
    conversationFlow: {
      opening:
        "Spark a smile with a human question about her new AI savings coach.",
      exploration:
        "Ask what made users actually trust AI recommendations with real money.",
      connection:
        "Share your interest in pairing customer discovery with FinTech growth.",
      opportunity:
        "Ask what kinds of product problems her squad is tackling next summer.",
      closing:
        "Thank her for the candid stories and suggest connecting on LinkedIn.",
    },
    linkedinUrl: "https://linkedin.com/in/",
    met: false,
    shortlisted: true,
  },
  {
    id: "att-4",
    name: "David Okafor",
    role: "Head of Payments Partnerships",
    company: "PayBridge Asia",
    location: "Singapore",
    initials: "DO",
    photoUrl: "/avatars/david.png",
    avatarBg: "bg-[#FBE4DF]",
    avatarText: "text-[#9B3B2B]",
    tier: "direct",
    matchScore: 87,
    tags: ["Partnerships", "Digital Banking", "GTM"],
    whyMeet: [
      "Bridges banking partners and startups — directly matches your retail banking & GTM background.",
      "Known for spotting emerging FinTech markets 12 months ahead of the crowd.",
      "Can give sharp feedback on which SEA FinTechs have the healthiest unit economics.",
    ],
    personalityVibe: "formal",
    vibeCue:
      "Polished, executive communication style. Values thoughtful, well-framed questions and clear structure.",
    recentNews:
      "Just inked a regional card-issuing partnership with three Indonesian challenger banks.",
    openers: {
      casual:
        "Hi David! Sounds like your team has been busy with the Indonesian bank launches — how's the rollout feeling so far?",
      balanced:
        "Hi David, I saw PayBridge just partnered with several challenger banks in Indonesia. Coming from retail banking strategy, I'd love to hear what makes those bank-FinTech partnerships click.",
      formal:
        "Good evening David. Congratulations on the new Indonesian issuing partnerships. I'm researching FinTech go-to-market economics during my MBA and would value your view on partner-led distribution.",
    },
    conversationFlow: {
      opening:
        "Acknowledge the recent Indonesian partnership and establish your retail banking context.",
      exploration:
        "Ask what separates partnerships that actually drive volume from press-release-only deals.",
      connection:
        "Share one concise insight from your past digital wallet GTM modeling.",
      opportunity:
        "Ask which product leaders in his partner network he admires most.",
      closing:
        "Express appreciation for his time and ask to stay in touch via LinkedIn.",
    },
    linkedinUrl: "https://linkedin.com/in/",
    met: false,
    shortlisted: true,
  },
  {
    id: "att-5",
    name: "Priya Nair",
    role: "Principal, Early-Stage FinTech",
    company: "Monsoon Ventures",
    location: "Singapore",
    initials: "PN",
    photoUrl: "/avatars/priya.png",
    avatarBg: "bg-[#EFE6D8]",
    avatarText: "text-[#5C4428]",
    tier: "connector",
    matchScore: 89,
    tags: ["Super-Connector", "VC", "Portfolio Intros"],
    whyMeet: [
      "Not a PM herself, BUT she sits on the board of 11 Seed/Series A FinTechs across SEA.",
      "Founders constantly ask her for strong ex-consultant MBAs to be their first Product Manager.",
      "A single great 4-minute chat with Priya can unlock 3–4 warm founder introductions.",
    ],
    connectorBridge:
      "Warm bridge to 11 FinTech founders & Heads of Product in Monsoon's portfolio (many hiring unposted PM roles).",
    personalityVibe: "casual",
    vibeCue:
      "Fast-talking, curious, loves connecting sharp people. Give her a crisp 1-liner on what you're excited about so she knows who to intro you to!",
    recentNews:
      "Published Monsoon's annual SEA FinTech Talent Report highlighting a shortage of GTM-savvy PMs.",
    openers: {
      casual:
        "Hey Priya! I read your FinTech Talent Report and literally highlighted half of it — are founders still struggling most with finding PMs who get GTM?",
      balanced:
        "Hi Priya, I loved Monsoon's recent SEA FinTech report. I'm an MBA student with a payments consulting background exploring PM roles — curious which portfolio themes you're most excited about right now?",
      formal:
        "Hello Priya. Your recent report on Southeast Asian FinTech talent resonated strongly with my experience in payments strategy. I'd love to hear which sub-sectors you see hiring most actively this year.",
    },
    conversationFlow: {
      opening:
        "Reference her SEA FinTech Talent Report — instant proof you did your homework.",
      exploration:
        "Ask which 1–2 portfolio areas are seeing the fastest product pull right now.",
      connection:
        "Drop a crisp 15-second headline: 'Ex-payments consultant, MBA, obsessed with SEA GTM & product.'",
      opportunity:
        "Don't ask for a job — ask who she thinks is doing the coolest product work right now.",
      closing:
        "Offer to share your notes from the event and connect on LinkedIn.",
    },
    linkedinUrl: "https://linkedin.com/in/",
    met: false,
    shortlisted: true,
  },
  {
    id: "att-6",
    name: "Marcus Lim",
    role: "Tech & Product Talent Lead",
    company: "Antler SEA",
    location: "Singapore",
    initials: "ML",
    photoUrl: "/avatars/marcus.png",
    avatarBg: "bg-[#E2EFE8]",
    avatarText: "text-[#2D6A4F]",
    tier: "connector",
    matchScore: 85,
    tags: ["Super-Connector", "Startup Talent", "Warm Intros"],
    whyMeet: [
      "Knows dozens of newly funded founders looking for product-minded MBA interns & fellows.",
      "Runs monthly invite-only product dinners in Singapore.",
      "Super generous with introductions when students show genuine curiosity.",
    ],
    connectorBridge:
      "Direct bridge to 40+ Antler portfolio startups and Singapore's invite-only PM community dinners.",
    personalityVibe: "casual",
    vibeCue:
      "Ultra-friendly community builder — loves helping students navigate the startup scene.",
    recentNews:
      "Just kicked off Antler's new cohort with 6 B2B payments & AI-finance teams.",
    openers: {
      casual:
        "Hey Marcus! Heard the new Antler cohort has a bunch of FinTech teams — any fun standouts this batch?",
      balanced:
        "Hi Marcus, I'm an MBA student exploring FinTech product roles. I've heard Antler's community is one of the best pulses on early-stage product teams here — what are founders asking you for most?",
      formal:
        "Hello Marcus. I've been following Antler's Southeast Asia cohorts closely and would love to hear what product talent trends you're seeing across your newest FinTech startups.",
    },
    conversationFlow: {
      opening:
        "Ask about the energy and standout FinTech ideas in the new cohort.",
      exploration:
        "Ask what makes an MBA stand out when joining a scrappy early-stage startup.",
      connection:
        "Mention your payments GTM experience and love for zero-to-one customer discovery.",
      opportunity:
        "Ask about local product meetups or founders who enjoy grabbing coffee with MBAs.",
      closing:
        "Grab his LinkedIn and follow up the next morning while it's fresh.",
    },
    linkedinUrl: "https://linkedin.com/in/",
    met: false,
    shortlisted: false,
  },
  {
    id: "att-7",
    name: "Mr. Arthur Vance",
    role: "Chief Compliance Officer",
    company: "Meridian Digital Bank",
    location: "Singapore",
    initials: "AV",
    photoUrl: "/avatars/arthur.png",
    avatarBg: "bg-[#E6ECE5]",
    avatarText: "text-[#3B5249]",
    tier: "directory",
    matchScore: 68,
    tags: ["Digital Banking", "Regulation", "Full Directory"],
    whyMeet: [
      "Outside your direct PM target list, but leads compliance at a major digital bank.",
      "Works closely with Meridian's Head of Product on every new feature launch.",
      "Great person to bump into casually at lunch for insider perspective on what blocks FinTech launches!",
    ],
    connectorBridge:
      "Works side-by-side daily with Meridian Digital Bank's VP of Product & Chief Digital Officer.",
    personalityVibe: "balanced",
    vibeCue:
      "Dry sense of humor; loves when non-lawyers actually ask smart questions about how regulation shapes product design.",
    recentNews:
      "Meridian Digital Bank recently got approval to pilot instant cross-border youth accounts.",
    openers: {
      casual:
        "Hey Arthur — grabbing a quick bite too? I'm an MBA student curious about digital banks; is compliance secretly the hardest part of shipping new FinTech features?",
      balanced:
        "Hi Arthur, hope you're enjoying the food! I noticed you're at Meridian Digital Bank — I'm fascinated by how product and compliance teams collaborate without slowing launches down.",
      formal:
        "Good afternoon Arthur. I've been following Meridian's recent licensing milestones and would love to hear how your team partners with product leaders on new launches.",
    },
    conversationFlow: {
      opening:
        "Keep it light and human — bond over the lunch spread before asking one fun question.",
      exploration:
        "Ask what product managers often misunderstand about banking regulation.",
      connection:
        "Mention your retail banking consulting roots briefly.",
      opportunity:
        "If rapport clicks, ask who on Meridian's product side is leading the youth account pilot.",
      closing:
        "Let him enjoy his lunch — 'I'll let you finish eating, great chatting with you!'",
    },
    linkedinUrl: "https://linkedin.com/in/",
    met: false,
    shortlisted: false,
  },
  {
    id: "att-8",
    name: "Elena Gomez",
    role: "Marketing Director, APAC",
    company: "CloudScale Logistics",
    location: "Singapore",
    initials: "EG",
    photoUrl: "/avatars/elena.png",
    avatarBg: "bg-[#FDEBD6]",
    avatarText: "text-[#9C4221]",
    tier: "directory",
    matchScore: 61,
    tags: ["Logistics", "APAC GTM", "Full Directory"],
    whyMeet: [
      "Different core industry (Logistics), but her company embeds trade-finance payments inside shipping workflows.",
      "Strong APAC go-to-market perspective if you happen to chat near the coffee station.",
    ],
    personalityVibe: "casual",
    vibeCue: "Friendly, conversational, enjoys hearing MBA career stories.",
    recentNews:
      "CloudScale just launched embedded invoice financing for SME exporters.",
    openers: {
      casual:
        "Hey Elena! Funny seeing a logistics leader at a FinTech mixer — are you folks sneaking payments into shipping now too?",
      balanced:
        "Hi Elena, I noticed CloudScale recently rolled out embedded invoice financing. How have SME exporters reacted to having finance built right into logistics?",
      formal:
        "Hello Elena, I've been interested in embedded finance within supply chains. I'd love to hear how CloudScale is approaching APAC adoption.",
    },
    conversationFlow: {
      opening:
        "Playfully connect logistics + FinTech (embedded finance).",
      exploration:
        "Ask what surprised her about selling financial products to logistics buyers.",
      connection:
        "Share your interest in B2B go-to-market across Asia.",
      opportunity:
        "Exchange quick thoughts on APAC expansion.",
      closing:
        "Warm wrap-up and LinkedIn swap.",
    },
    linkedinUrl: "https://linkedin.com/in/",
    met: false,
    shortlisted: false,
  },
];

export const SAMPLE_CONTACTS: ContactRecord[] = [
  {
    id: "contact-1",
    attendeeId: "att-2",
    name: "Rohan Deshmukh",
    role: "VP of Product, Cross-Border",
    company: "Nuvio Financial",
    eventTitle: "SEA FinTech & Product Leadership Mixer",
    metAt: "Today · 7:15 PM",
    rawVoiceTranscript:
      "Just talked to Rohan from Nuvio for like 6 minutes near the drinks bar. Super nice guy, MBA alum! We bonded over how messy SME KYC still is between Singapore and India. He told me Nuvio is opening two MBA Product Manager internship spots in January and said I should message him in two weeks after he gets back from his Mumbai trip.",
    summaryBullets: [
      "Bonded over SME KYC friction on Singapore–India payment corridors.",
      "Fellow MBA alum — very supportive of consulting-to-PM transitions.",
      "Nuvio is opening 2 MBA Product Manager internship slots in January.",
      "Traveling to Mumbai next week; asked to reconnect in 2 weeks.",
    ],
    linkedinMessage:
      "Hi Rohan — it was awesome meeting you at the SEA FinTech Mixer tonight! Really enjoyed geeking out on Singapore–India SME KYC challenges and hearing your journey post-MBA. Safe travels to Mumbai next week — I'd love to stay in touch and circle back in a couple of weeks about Nuvio's summer PM team!",
    followUpAction:
      "Send LinkedIn invite tonight, then follow up with a 3-bullet note on SEA SME onboarding once he's back from Mumbai.",
    reconnectDate: "Dec 19, 2026 · 9:00 AM",
    reconnectSmsScheduled: true,
    status: "to-send",
  },
];
