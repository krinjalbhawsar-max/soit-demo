import { API_CONFIG, getApiUrl } from "./apiConfig";

export { API_CONFIG, getApiUrl };

export interface AlumniProfileLink {
  platform: string;
  url: string;
}

export interface AlumniMember {
  id: number | string;
  name: string;
  batch: string;
  branch?: string;
  role: string;
  company: string;
  image: string;
  quote: string;
  bio: string;
  achievements: string[];
  profileLinks?: AlumniProfileLink[];
  email?: string | null;
  currentRole?: string;
  impactStory?: string;
  isVerified?: boolean;
}

export interface PublicVerifiedAlumnus {
  id: string | number;
  name: string;
  batch: string;
  branch?: string;
  role: string;
  company: string;
  image: string;
  quote?: string;
  bio?: string;
  profileLinks?: AlumniProfileLink[];
  isVerified: true;
}

export interface AlumniFilters {
  /** If true, only rows with Active = TRUE / YES / 1 are returned */
  activeOnly?: boolean;
  /** Filter by graduation year or batch (e.g. "2020") */
  batch?: string;
  /** Filter by branch / department (e.g. "Information Technology") */
  branch?: string;
}

export interface AlumniConfig {
  /** Publicly published Google Sheet CSV URL */
  sheetUrl: string;
  /** Google Form submission URL for 'Join The Network' */
  formUrl?: string;
  /** Cache duration in seconds (defaults to 3600 = 1 hour) */
  revalidateSeconds: number;
  /** Default filters applied to incoming data */
  filters: AlumniFilters;
  /** Field to sort by: 'batch' | 'name' | 'company' | 'none' */
  sortBy: "batch" | "name" | "company" | "none";
  /** Sort direction: 'asc' | 'desc' */
  sortOrder: "asc" | "desc";
  /** Maximum number of records to return (0 or undefined = no limit) */
  limit: number;
  /** Fallback data served if sheet fetching encounters an error or URL is not set */
  fallbackData: AlumniMember[];
}

export interface GetAlumniOptions {
  batch?: string;
  branch?: string;
  activeOnly?: boolean;
  limit?: number;
  sortBy?: "batch" | "name" | "company" | "none";
  sortOrder?: "asc" | "desc";
  revalidate?: number;
  sheetUrl?: string;
}

/**
 * Default fallback data (used when fetch fails or sheet URL is not yet configured)
 */
export const fallbackData: AlumniMember[] = [
  {
    id: 1,
    name: "Dr. Deepak Tomar",
    batch: "2008",
    branch: "Information Technology",
    role: "Professor and HOD",
    company: "MANIT Bhopal",
    image: "https://pbs.twimg.com/media/G6dpB9JaAAA2wDS?format=png&name=small",
    quote: "The foundation built here motivated me to be the best.",
    bio: "Dr. Deepak Tomar is a distinguished faculty member and Head of Department at MANIT Bhopal. He has contributed significantly to technical education and research in India, mentoring numerous students and researchers.",
    achievements: [
      "Head of Department, MANIT Bhopal",
      "Published 50+ research papers in international journals",
      "Guided 15+ PhD candidates",
      "Senior Member of IEEE",
      "Recipient of Best Faculty Award 2021",
    ],
    currentRole: "Professor and HOD",
    impactStory:
      "From SOIT alumnus to leading academic administrator, Dr. Tomar exemplifies how quality education transforms careers. He actively collaborates with SOIT for curriculum development and mentors junior faculty.",
    profileLinks: [{ platform: "LinkedIn", url: "https://linkedin.com" }],
    email: "deepak.tomar@manit.ac.in",
  },
  {
    id: 2,
    name: "Mr. Krishna Kumar Sharma",
    batch: "2017",
    branch: "Information Technology",
    role: "Vodafone Europe Head",
    company: "VI",
    image: "https://pbs.twimg.com/media/G6dpEiebIAEHrOS?format=jpg&name=small",
    quote: "World-class mentorship changed my life.",
    bio: "Krishna Kumar Sharma is a strategic leader in the telecommunications industry, currently heading operations for Vodafone Europe. His career trajectory demonstrates the global opportunities available to SOIT graduates.",
    achievements: [
      "Head of Vodafone Europe Operations",
      "Led digital transformation initiatives across 12 countries",
      "Managed team of 500+ professionals",
      "Increased operational efficiency by 35%",
      "Recognized as Young Leader in Telecom Industry 2023",
    ],
    currentRole: "VP Operations, Vodafone Europe",
    impactStory:
      "From a SOIT graduate to leading international operations, Krishna's journey showcases the value of ethical leadership and continuous learning. He actively recruits from SOIT for his team.",
    profileLinks: [{ platform: "LinkedIn", url: "https://linkedin.com" }],
    email: "krishna.sharma@vodafone.com",
  },
  {
    id: 3,
    name: "Mr. Manoj Yadav",
    batch: "2016",
    branch: "Information Technology",
    role: "Vice President",
    company: "OAK NORTH GLOBAL PVT. LTD.",
    image: "https://pbs.twimg.com/media/G6dpGJZbsAEg1tp?format=png&name=small",
    quote: "The network I gained was invaluable.",
    bio: "Manoj Yadav is a visionary entrepreneur and senior executive at Oak North Global, a company specializing in AI-driven business solutions. He bridges the gap between academia and industry innovation.",
    achievements: [
      "Vice President, Oak North Global",
      "Founded 2 successful startups",
      "Patents in AI and Machine Learning",
      "Advisor to 5+ emerging tech companies",
      "Speaker at international tech conferences",
    ],
    currentRole: "Vice President, Strategy & Innovation",
    impactStory:
      "Manoj exemplifies entrepreneurial spirit fostered at SOIT. His initiatives have created 200+ jobs and he remains actively involved in mentoring startup founders from the institution.",
    profileLinks: [{ platform: "LinkedIn", url: "https://linkedin.com" }],
    email: "manoj.yadav@oaknorth.com",
  },
  {
    id: 4,
    name: "Dr. Rupesh Dewang",
    batch: "2018",
    branch: "Information Technology",
    role: "HOD",
    company: "MNNIT ALLAHABAD",
    image: "https://pbs.twimg.com/media/G6dpHzVbkAERJI3?format=png&name=small",
    quote: "Prepared me for cutting-edge research.",
    bio: "Dr. Rupesh Dewang is Head of Department at MNNIT Allahabad and a renowned researcher in computer networks and cybersecurity. He continues the legacy of academic excellence started at SOIT.",
    achievements: [
      "Head of CSE Department, MNNIT Allahabad",
      "PhD in Computer Networks with distinction",
      "30+ publications in Scopus indexed journals",
      "Principal Investigator of 3 research projects",
      "Technical Review Committee Member, AICTE",
    ],
    currentRole: "Associate Professor & HOD",
    impactStory:
      "Dr. Dewang's research contributions have been cited 500+ times. He actively collaborates with SOIT for research initiatives and provides internship opportunities to students.",
    profileLinks: [{ platform: "LinkedIn", url: "https://linkedin.com" }],
    email: "rupesh@mnnit.ac.in",
  },
  {
    id: 5,
    name: "Yash Ketan Agnihotri",
    batch: "2019",
    branch: "Information Technology",
    role: "SDE II",
    company: "Cisco Systems",
    image: "https://pbs.twimg.com/media/G6dpKpcbgAAj7ce?format=png&name=small",
    quote: "Where creativity meets discipline.",
    bio: "Yash Ketan Agnihotri is a Software Development Engineer II at Cisco Systems, working on cloud infrastructure and distributed systems. He represents the new generation of SOIT alumni driving innovation at global tech companies.",
    achievements: [
      "SDE II, Cisco Systems (Cloud Infrastructure)",
      "Multiple patents in cloud technologies",
      "Led team that improved system reliability by 99.99%",
      "Open source contributor (500+ GitHub stars)",
      "Speaker at tech conferences on scalability",
    ],
    currentRole: "Senior Software Engineer",
    impactStory:
      "Yash exemplifies how SOIT's curriculum aligns with industry needs. His contributions to Cisco's critical infrastructure impact millions of users globally.",
    profileLinks: [
      { platform: "GitHub", url: "https://github.com" },
      { platform: "LinkedIn", url: "https://linkedin.com" },
    ],
    email: "yash@cisco.com",
  },
  {
    id: 6,
    name: "Dr. Lokesh Chouhan",
    batch: "2020",
    branch: "Information Technology",
    role: "Professor (Dean Academic)",
    company: "National Forensic Sciences University",
    image: "https://pbs.twimg.com/media/G6dpNYzawAAniIt?format=png&name=small",
    quote: "I learned to build for the future.",
    bio: "Dr. Lokesh Chouhan serves as Dean Academic at National Forensic Sciences University, pioneering programs at the intersection of technology and forensics. His academic leadership shapes the future of digital forensics.",
    achievements: [
      "Dean of Academic Affairs, NFSU",
      "Pioneered Digital Forensics program in India",
      "25+ research papers in cybersecurity and forensics",
      "Consultant to Indian law enforcement agencies",
      "Recipient of National Teaching Excellence Award",
    ],
    currentRole: "Professor & Dean Academic",
    impactStory:
      "Dr. Chouhan's vision has transformed NFSU into a leader in digital forensics. He collaborates with SOIT to develop curriculum and conducts workshops on emerging technologies.",
    profileLinks: [{ platform: "LinkedIn", url: "https://linkedin.com" }],
    email: "lokesh.chouhan@nfsu.ac.in",
  },
  {
    id: 7,
    name: "Dr. Amitesh Rajput",
    batch: "2021",
    branch: "Information Technology",
    role: "City Mission Manager",
    company: "MP Rural Development",
    image: "https://pbs.twimg.com/media/G6dpPilbcAAH3jU?format=jpg&name=small",
    quote: "Design thinking starts here.",
    bio: "Dr. Amitesh Rajput applies technology for social impact as City Mission Manager at MP Rural Development. He demonstrates how technology education can be leveraged for community development and sustainable growth.",
    achievements: [
      "City Mission Manager, MP Rural Development",
      "Implemented tech solutions impacting 100,000+ people",
      "Led digital literacy program in 50 villages",
      "Patent in IoT-based agricultural monitoring",
      "Speaker on technology for social good",
    ],
    currentRole: "City Mission Manager & Tech Lead",
    impactStory:
      "Amitesh embodies SOIT's mission of creating socially responsible technologists. His projects have brought digital transformation to underserved communities across Madhya Pradesh.",
    profileLinks: [{ platform: "LinkedIn", url: "https://linkedin.com" }],
    email: "amitesh.rajput@mprural.in",
  },
];

/**
 * Main Alumni Configuration Object
 */
export const alumniConfig: AlumniConfig = {
  // Read public sheet URL from environment variable or default to the verified responses CSV
  sheetUrl:
    process.env.NEXT_PUBLIC_ALUMNI_SHEET_URL ||
    process.env.ALUMNI_SHEET_URL ||
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vRfAVnNns2Au5pRcqbmIvm7KE5alyaokRAPj86O-KEjtJc2raZ57j-u41hCJuM3WAtvccbgGlnnBaYv/pub?gid=551467105&single=true&output=csv",

  // URL for the 'Join The Network' button where alumni submit details
  formUrl:
    process.env.NEXT_PUBLIC_ALUMNI_FORM_URL ||
    "https://docs.google.com/forms/d/e/1FAIpQLSdCTlcmqLcRLsZotZSw-sx4TKtEF9ojCufdSltgtJUuZgki7A/viewform?usp=header",

  // Default cache duration in seconds (3600 = 1 hour)
  revalidateSeconds: 3600,

  // Global filters
  filters: {
    activeOnly: true, // Only rows where Active === "TRUE"
    batch: "",        // Optional default batch filter (e.g. "2021"), empty = all
    branch: "",       // Optional default branch filter (e.g. "Information Technology"), empty = all
  },

  // Sorting
  sortBy: "batch",    // 'batch' | 'name' | 'company' | 'none'
  sortOrder: "desc",  // 'desc' | 'asc'

  // Limits
  limit: 0,           // 0 means no limit (return all)

  // Fallback data if sheet fails or URL is not set
  fallbackData,
};

export default alumniConfig;
