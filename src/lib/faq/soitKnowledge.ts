import { programsData } from "@data/academics/program";
import { academicFacilities, campusAmenities } from "@data/amenities/amenity";
import { faqData } from "@data/faq";
import { facultyData } from "@data/faculty";
import { MOU_DATA } from "@data/mou";
import { newsItems } from "@data/news_and_events/news";
import { upcomingEvents } from "@data/news_and_events/upcoming_events";
import { placementStats } from "@data/placements/stats";
import { clubs } from "@data/student_life/clubs";
import { siteContact } from "@lib/siteContact";

export type KnowledgeChunk = {
  id: string;
  category: string;
  title: string;
  content: string;
  keywords: string[];
  sourceUrl?: string;
  alwaysInclude?: boolean;
};

const SYNONYMS: Record<string, string[]> = {
  course: ["program", "programs", "degree", "btech", "mtech", "phd", "curriculum", "syllabus", "branch"],
  courses: ["program", "programs", "degree", "btech", "mtech", "phd", "curriculum", "syllabus", "branch"],
  program: ["course", "btech", "mtech", "phd", "curriculum", "eligibility"],
  admission: ["admissions", "jee", "dte", "counseling", "counselling", "eligibility", "intake", "apply"],
  fee: ["fees", "installment", "scholarship", "payment"],
  job: ["placement", "placements", "package", "recruiter", "internship", "company"],
  package: ["placement", "placements", "lpa", "salary"],
  teacher: ["faculty", "professor", "director", "hod", "staff"],
  prof: ["faculty", "professor", "director"],
  hod: ["director", "faculty", "jitendra"],
  club: ["clubs", "society", "societies", "gdg", "aws", "ecell", "persona", "ieee", "council"],
  event: ["events", "news", "hackathon", "vichaar", "odyssey", "imprenditore", "deekshaarambha"],
  lab: ["labs", "laboratory", "laboratories", "infrastructure", "facilities", "library", "workshop"],
  hostel: ["campus", "amenities", "transit", "cafeteria", "sports"],
  alumni: ["alumni", "network", "graduates", "directory"],
  contact: ["email", "phone", "address", "location", "map", "support", "reach"],
};

function tokenize(text: string): string[] {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1);

  const expanded = new Set<string>(raw);
  for (const token of raw) {
    const syns = SYNONYMS[token];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

function buildCoreChunks(): KnowledgeChunk[] {
  const programLines = programsData
    .map(
      (p) =>
        `- ${p.title} (${p.level}, Duration: ${p.duration}, Eligibility: ${p.eligibility}): ${p.description}` +
        (p.syllabusLink && p.syllabusLink !== "#" ? ` | Syllabus: ${p.syllabusLink}` : "") +
        (p.schemeLink && p.schemeLink !== "#" ? ` | Scheme: ${p.schemeLink}` : "") +
        (p.ordinanceLink && p.ordinanceLink !== "#" ? ` | Ordinance: ${p.ordinanceLink}` : ""),
    )
    .join("\n");

  const facultySummary = facultyData
    .map(
      (f) =>
        `- ${f.name} — ${f.position} (Specialization: ${f.specialization}, Email: ${f.email}${f.phone ? `, Phone: ${f.phone}` : ""})`,
    )
    .join("\n");

  const clubsSummary = clubs
    .map((c) => {
      const activities = c.activities?.items?.slice(0, 3).join("; ") ?? "";
      return `- ${c.name}: ${c.description.replace(/\s+/g, " ").trim()}${activities ? ` Key activities/committees: ${activities}` : ""}`;
    })
    .join("\n");

  const amenitiesSummary = [...academicFacilities, ...campusAmenities]
    .map((a) => `- ${a.title}: ${a.description}`)
    .join("\n");

  const mouSummary = MOU_DATA.map(
    (m) => `- ${m.title} (${m.subtitle}): ${m.description}`,
  ).join("\n");

  const placementSummary = placementStats
    .map((s) => `${s.label}: ${s.value}`)
    .join(" | ");

  const recentNews = newsItems
    .slice(0, 6)
    .map((n) => `- ${n.title} (${n.date}): ${n.excerpt}`)
    .join("\n");

  const upcomingSummary = upcomingEvents
    .map((e) => `- ${e.title} (${e.date}, Venue: ${e.venue}): ${e.excerpt}${e.link ? ` (${e.link})` : ""}`)
    .join("\n");

  return [
    {
      id: "about-soit",
      category: "About SOIT RGPV",
      title: "About School of Information Technology (SOIT), RGPV Bhopal",
      content:
        "The School of Information Technology (SOIT) at Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV), Bhopal was established in 2002-03. " +
        "Vision: To be an institute of academic excellence in Digital Arena with global outreach delivering socially responsible professionals and to become an entrepreneurial hub. " +
        "Mission: Provide a lifelong learning environment strengthening core competencies, innovation, problem-solving, ethical values, and social responsibility; establish industry-institute collaborations; promote exposure to latest industry tools; and build future-ready graduates through research and cutting-edge project development.",
      keywords: ["about", "soit", "rgpv", "bhopal", "vision", "mission", "established", "2002", "overview", "history"],
      sourceUrl: "/#about",
      alwaysInclude: true,
    },
    {
      id: "contact-official-links",
      category: "Contact & Official Links",
      title: "Official Contact Information & Website Navigation",
      content:
        `Official Contact Details — Email: ${siteContact.email} | Support Email: ${siteContact.supportEmail} | Phone: ${siteContact.phoneDisplay} | Address: ${siteContact.address}. ` +
        `Socials — LinkedIn: ${siteContact.linkedInUrl} | Instagram: ${siteContact.instagramUrl} | Maps: ${siteContact.mapsUrl}. ` +
        "Official Website Pages: Home (/), Academics (/academics), Placements (/placements), Alumni Network (/alumni-network), Student Life (/student-life), Amenities (/amenities), News & Events (/news-events), MOUs (/mou), Student Achievements (/student-achievements), Academic Calendars (/calendars), Magazine (/magazine), FAQ (/faq), Contact (/contact), Credits (/credits).",
      keywords: ["contact", "email", "phone", "address", "location", "map", "link", "links", "website", "social", "linkedin", "instagram", "help"],
      sourceUrl: "/contact",
      alwaysInclude: true,
    },
    {
      id: "academics-programs",
      category: "Departments & Academic Programmes",
      title: "SOIT RGPV Academic Programmes, Curriculum & Syllabi",
      content: `SOIT RGPV offers undergraduate, postgraduate, and doctoral programmes:\n${programLines}`,
      keywords: ["program", "programs", "courses", "btech", "mtech", "phd", "aiml", "csbs", "csds", "data science", "syllabus", "scheme", "ordinance", "eligibility", "duration", "curriculum"],
      sourceUrl: "/academics",
    },
    {
      id: "faculty-directory",
      category: "Faculty & Staff",
      title: "SOIT RGPV Faculty & Leadership",
      content: `Faculty members at SOIT RGPV:\n${facultySummary}`,
      keywords: ["faculty", "professor", "director", "teacher", "staff", "jitendra", "agrawal", "sanjeev", "sharma", "nishchol", "mishra", "varsha", "yogendra", "maravi", "mahesh", "pandey", "hod"],
      sourceUrl: "/#faculty",
    },
    {
      id: "admissions-process",
      category: "Admissions",
      title: "SOIT RGPV B.Tech Admissions Process",
      content:
        "Admissions follow a 5-step process: 1. Check Eligibility (review program criteria, e.g., 10+2 with PCM for B.Tech). " +
        "2. Appear for JEE Main entrance examination as per schedule. " +
        "3. DTE Registration on the DTE MP Online portal with required documents. " +
        "4. Participate in DTE MP Counselling for seat allocation based on rank. " +
        "5. Admission Confirmation via document verification and fee payment. " +
        "Lateral entry and scholarship schemes follow governing norms and official notices for the active admission cycle.",
      keywords: ["admission", "admissions", "jee", "main", "dte", "mp", "counseling", "counselling", "eligibility", "lateral", "apply", "verification", "scholarship"],
      sourceUrl: "/#admissions",
    },
    {
      id: "placements-mou",
      category: "Placements & Industry Collaborations",
      title: "Placements Statistics & Industry MOUs",
      content:
        `Reported Placement Highlights: ${placementSummary}. ` +
        `Notable recruiters include TCS, Wipro, IBM, Accenture, Cognizant, and Capgemini. ` +
        `Industry Collaborations & MOUs:\n${mouSummary}`,
      keywords: ["placement", "placements", "internship", "internships", "package", "lpa", "salary", "recruiter", "recruiters", "company", "companies", "mou", "tcs", "cisco", "ibm", "niit"],
      sourceUrl: "/placements",
    },
    {
      id: "clubs-council",
      category: "Clubs, Student Societies & Student Council",
      title: "Student Council & Active Clubs at SOIT RGPV",
      content: `Student bodies and clubs at SOIT RGPV:\n${clubsSummary}`,
      keywords: ["club", "clubs", "society", "societies", "student council", "council", "persona", "ecell", "e-cell", "aws", "gdg", "google developers", "ieee", "committee"],
      sourceUrl: "/student-life",
    },
    {
      id: "facilities-research",
      category: "Facilities, Laboratories & Research",
      title: "Academic Facilities, Campus Amenities & Research Areas",
      content:
        "Core Research Focus Areas at SOIT: Artificial Intelligence & Machine Learning, Data Science, and Cybersecurity & Network Defense (alongside Ph.D. programmes in CSE and IT). " +
        `Campus Amenities & Academic Facilities:\n${amenitiesSummary}`,
      keywords: ["lab", "labs", "laboratory", "laboratories", "facility", "facilities", "amenities", "campus", "research", "library", "hostel", "cafeteria", "sports", "auditorium", "workshop", "bank"],
      sourceUrl: "/amenities",
    },
    {
      id: "news-events",
      category: "Notices, News & Events",
      title: "Recent News, Notices & Upcoming Events",
      content:
        `Upcoming Events:\n${upcomingSummary}\n\nRecent News & Activities:\n${recentNews}`,
      keywords: ["news", "event", "events", "notice", "notices", "announcement", "imprenditore", "odyssey", "vichaar", "sangam", "deekshaarambha", "hackathon", "sih", "exhibition"],
      sourceUrl: "/news-events",
    },
    {
      id: "alumni-network",
      category: "Alumni Network",
      title: "SOIT RGPV Alumni Network",
      content:
        "SOIT RGPV maintains a verified Alumni Network directory (/alumni-network) showcasing graduates across batches and industries, synced via the official Alumni Google Sheet and verified on the server. " +
        "Alumni also collaborate with student clubs like Persona and TNP-RGPV through Alumni Interaction sessions to mentor current students on tech career paths.",
      keywords: ["alumni", "network", "graduate", "graduates", "directory", "mentor", "interaction", "batch"],
      sourceUrl: "/alumni-network",
    },
  ];
}

function buildFaqChunks(): KnowledgeChunk[] {
  return faqData.map((item) => ({
    id: `faq-${item.id}`,
    category: `FAQ: ${item.category}`,
    title: item.question,
    content: `Q: ${item.question}\nA: ${item.answer}`,
    keywords: [
      ...tokenize(item.question),
      ...tokenize(item.category),
      ...(item.tags ?? []).map((t) => t.toLowerCase()),
    ],
    sourceUrl: "/faq",
  }));
}

let cachedKnowledgeBase: KnowledgeChunk[] | null = null;

export function getKnowledgeBase(): KnowledgeChunk[] {
  if (!cachedKnowledgeBase) {
    cachedKnowledgeBase = [...buildCoreChunks(), ...buildFaqChunks()];
  }
  return cachedKnowledgeBase;
}

export function retrieveRelevantKnowledge(
  query: string,
  history: Array<{ role: string; content: string }> = [],
  topK = 8,
): KnowledgeChunk[] {
  const kb = getKnowledgeBase();
  const lastUserTurn = [...history]
    .reverse()
    .find((h) => h.role === "user")?.content ?? "";

  const queryTokens = tokenize(query);
  const contextTokens = lastUserTurn ? tokenize(lastUserTurn) : [];

  const alwaysChunks = kb.filter((c) => c.alwaysInclude);
  const candidates = kb.filter((c) => !c.alwaysInclude);

  const scored = candidates.map((chunk) => {
    const haystack = `${chunk.category} ${chunk.title} ${chunk.content}`.toLowerCase();
    let score = 0;

    for (const token of queryTokens) {
      if (chunk.keywords.includes(token)) {
        score += 4;
      } else if (haystack.includes(token)) {
        score += 2;
      }
    }

    for (const token of contextTokens) {
      if (chunk.keywords.includes(token)) {
        score += 1;
      }
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const selected = scored
    .filter((entry) => entry.score > 0)
    .slice(0, topK)
    .map((entry) => entry.chunk);

  // If no strong keyword match, include top general chunks so Gemini can still evaluate scope accurately
  if (selected.length === 0) {
    return [
      ...alwaysChunks,
      ...candidates.slice(0, 4),
    ];
  }

  return [...alwaysChunks, ...selected];
}
