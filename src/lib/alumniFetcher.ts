import {
  alumniConfig,
  AlumniMember,
  GetAlumniOptions,
  fallbackData as defaultFallbackData,
} from "./alumniConfig";

export type { AlumniMember, GetAlumniOptions };

/**
 * Robust RFC 4180 compliant CSV parser.
 * Correctly handles:
 * - Quoted fields containing commas
 * - Quoted fields containing newlines
 * - Escaped double quotes ("")
 * - Empty cells
 * - Trailing newlines / CRLF
 * - UTF-8 Byte Order Mark (BOM)
 */
export function parseCSV(csvText: string): string[][] {
  if (!csvText || typeof csvText !== "string") {
    return [];
  }

  // Remove potential UTF-8 BOM that Google Sheets may include
  const cleanText = csvText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentVal = "";
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentVal += '"';
        i++; // Skip the escaped quote
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentVal += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        currentRow.push(currentVal.trim());
        currentVal = "";
      } else if (char === "\r") {
        if (nextChar === "\n") i++; // handle CRLF
        currentRow.push(currentVal.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentVal = "";
      } else if (char === "\n") {
        currentRow.push(currentVal.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentVal = "";
      } else {
        currentVal += char;
      }
    }
  }

  // Push any pending last field/row
  currentRow.push(currentVal.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

/**
 * Normalizes column header keys to lowercase alphanumeric only for resilient matching.
 */
function normalizeKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Converts Google Drive sharing/view links to direct Googleusercontent CDN URLs.
 * Leaves standard web URLs unchanged.
 */
export function formatDriveUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  // If already a standard direct URL or placeholder, return it
  if (!trimmed.includes("drive.google.com") && !trimmed.includes("docs.google.com")) {
    return trimmed;
  }

  // Extract Drive File ID (typically 25+ alphanumeric characters with dashes/underscores)
  const idMatch = trimmed.match(/[-\w]{25,}/);
  return idMatch ? `https://lh3.googleusercontent.com/d/${idMatch[0]}` : trimmed;
}

/**
 * Parses raw CSV text into typed AlumniMember objects with column mapping,
 * required field checks, and Active status validation.
 */
export function parseAlumniCSV(csvText: string, activeOnly = true): AlumniMember[] {
  const rows = parseCSV(csvText);
  if (rows.length < 2) {
    return [];
  }

  const rawHeaders = rows[0] || [];
  const normalizedHeaders = rawHeaders.map((h) => normalizeKey(h));
  const dataRows = rows.slice(1);

  // Helper to find a column by several candidate names
  const getCol = (row: string[], ...matchers: string[]): string => {
    for (const matcher of matchers) {
      const target = normalizeKey(matcher);
      const idx = normalizedHeaders.findIndex(
        (h) => h === target || h.includes(target),
      );
      if (idx !== -1 && row[idx] !== undefined) {
        return row[idx].trim();
      }
    }
    return "";
  };

  const hasActiveColumn = normalizedHeaders.some(
    (h) => h === "active" || h === "isactive" || h === "published" || h === "activestatus",
  );

  const alumni: AlumniMember[] = [];

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    if (!row) continue;

    // Direct mapping to published Google Form Responses sheet headers:
    // Timestamp, Email Address, Your Name, Enrollment Number, Contact Number,
    // Branch, Year of Graduation, Public: Photograpgh, Public: LinkedIn Profile URL,
    // Public: GitHub URL, Public: Share a brief testimonial..., Current Professional Status, VERFICATION
    const name = getCol(row, "yourname", "fullname", "name", "alumniname");
    // Skip row if name is missing
    if (!name) {
      continue;
    }

    const batch =
      getCol(
        row,
        "yearofgraduation",
        "yearofgraduationbatch",
        "batchyear",
        "batch",
        "year",
        "graduationyear",
      ) || "Alumnus";

    const branch = getCol(row, "branch", "department", "stream");
    const professionalStatus = getCol(
      row,
      "currentprofessionalstatus",
      "professionalstatus",
    );
    const rawCompany = getCol(
      row,
      "organizationcompany",
      "company",
      "organization",
      "currentcompany",
      "currentorganization",
    );
    const company = rawCompany || professionalStatus || "SOIT Alumni";

    const rawDesignation = getCol(
      row,
      "currentroledesignation",
      "designation",
      "role",
      "currentdesignation",
      "currentrole",
    );
    const designation = rawDesignation || professionalStatus || "Alumnus";

    const photoUrl = getCol(
      row,
      "photograpgh",
      "photograph",
      "photo",
      "photourl",
      "image",
      "imageurl",
      "picture",
    );
    const story = getCol(
      row,
      "shareabrieftestimonial",
      "testimonial",
      "alumnistory",
      "story",
      "bio",
      "memory",
      "experience",
    );
    const rawQuote = getCol(row, "quotetagline", "quote", "tagline", "motto");
    const quote = rawQuote || story || "Proud SOIT Alumnus.";
    const bio = story || rawQuote || "";

    const rawAchievements = getCol(
      row,
      "keyachievements",
      "achievements",
      "highlights",
    );
    const linkedInUrl = getCol(
      row,
      "linkedinprofileurl",
      "linkedin",
      "linkedinurl",
      "linkedinprofile",
      "profileurl",
    );
    const githubUrl = getCol(row, "githuburl", "github", "git");
    const portfolioUrl = getCol(row, "portfoliowebsite", "portfolio", "website");
    const twitterUrl = getCol(row, "xtwitter", "twitter", "x");
    const activeStr = getCol(row, "activestatus", "isactive", "published");
    const verificationStr = getCol(
      row,
      "verfication",
      "verification",
      "verified",
      "approved",
    );

    const cleanVerif = verificationStr.trim().toLowerCase();
    const isVerified =
      cleanVerif === "true" ||
      cleanVerif === "yes" ||
      cleanVerif === "1" ||
      cleanVerif === "verified" ||
      cleanVerif === "approved";

    // Validate Active status ONLY if the sheet actually contains an Active/Published column
    if (activeOnly && hasActiveColumn) {
      const cleanActive = activeStr.trim().toLowerCase();
      const isActive =
        cleanActive === "true" ||
        cleanActive === "yes" ||
        cleanActive === "1" ||
        cleanActive === "approved" ||
        cleanActive === "published";

      if (!isActive) {
        console.info(
          `[AlumniFetcher] Skipping row ${i + 2} (${name}): Active is "${activeStr}" (expected TRUE)`,
        );
        continue;
      }
    }

    // Process profile links (LinkedIn, GitHub, Portfolio, Twitter/X)
    const profileLinks: { platform: string; url: string }[] = [];
    if (linkedInUrl) {
      const clean = linkedInUrl.replace(/^https?\/\/:?/i, "");
      const formatted = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
      profileLinks.push({ platform: "LinkedIn", url: formatted });
    }
    if (githubUrl) {
      const clean = githubUrl.replace(/^https?\/\/:?/i, "");
      const formatted = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
      profileLinks.push({ platform: "GitHub", url: formatted });
    }
    if (portfolioUrl) {
      const formatted = /^https?:\/\//i.test(portfolioUrl) ? portfolioUrl : `https://${portfolioUrl}`;
      profileLinks.push({ platform: "Portfolio", url: formatted });
    }
    if (twitterUrl) {
      const formatted = /^https?:\/\//i.test(twitterUrl) ? twitterUrl : `https://${twitterUrl}`;
      profileLinks.push({ platform: "X", url: formatted });
    }

    // Format drive URL or image URL
    const formattedImage = formatDriveUrl(photoUrl);

    // Achievements split by newline, bullet, or semicolon
    const achievements = rawAchievements
      ? rawAchievements
          .split(/[\n;]/)
          .map((a) => a.replace(/^[•\-\*]\s*/, "").trim())
          .filter(Boolean)
      : [];

    alumni.push({
      id: i + 1,
      name,
      batch,
      branch: branch || undefined,
      role: designation,
      currentRole: designation,
      company,
      image: formattedImage,
      quote,
      bio,
      achievements,
      profileLinks,
      email: getCol(row, "emailaddress", "email") || null,
      impactStory: story || "",
      isVerified,
    });
  }

  return alumni;
}

/**
 * Applies optional filters, sorting, and limit to an alumni array.
 */
export function filterAndSortAlumni(
  alumni: AlumniMember[],
  options?: GetAlumniOptions,
): AlumniMember[] {
  let list = [...alumni];

  // 1. Batch filter
  if (options?.batch && options.batch.trim()) {
    const targetBatch = options.batch.trim().toLowerCase();
    list = list.filter((a) => a.batch.toLowerCase().includes(targetBatch));
  }

  // 2. Branch filter
  if (options?.branch && options.branch.trim()) {
    const targetBranch = options.branch.trim().toLowerCase();
    list = list.filter((a) =>
      (a.branch || "").toLowerCase().includes(targetBranch),
    );
  }

  // 3. Sorting
  const sortBy = options?.sortBy || alumniConfig.sortBy;
  const sortOrder = options?.sortOrder || alumniConfig.sortOrder;

  if (sortBy !== "none") {
    list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === "batch") {
        // Extract numeric year if possible
        const yearA = parseInt(a.batch.replace(/\D/g, ""), 10) || 0;
        const yearB = parseInt(b.batch.replace(/\D/g, ""), 10) || 0;
        comparison = yearA - yearB;
      } else if (sortBy === "name") {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === "company") {
        comparison = a.company.localeCompare(b.company);
      }

      return sortOrder === "desc" ? -comparison : comparison;
    });
  }

  // 4. Limit
  const limit = options?.limit ?? alumniConfig.limit;
  if (limit && limit > 0) {
    list = list.slice(0, limit);
  }

  return list;
}

/**
 * Main server-side fetcher for Alumni data.
 * Accepts overrides e.g. getAlumni({ batch, branch, limit, revalidate })
 * Falls back safely to alumniConfig.fallbackData if anything fails.
 */
export async function getAlumni(
  options?: GetAlumniOptions,
): Promise<AlumniMember[]> {
  const sheetUrl = options?.sheetUrl || alumniConfig.sheetUrl;
  const revalidateSeconds =
    options?.revalidate ?? alumniConfig.revalidateSeconds;
  const activeOnly = options?.activeOnly ?? alumniConfig.filters.activeOnly;

  // If no published Google Sheet URL is configured, use fallback data
  if (!sheetUrl || !sheetUrl.trim()) {
    console.warn(
      "⚠️ [AlumniFetcher] NEXT_PUBLIC_ALUMNI_SHEET_URL is not set. Serving configured fallback data.",
    );
    return filterAndSortAlumni(defaultFallbackData, options);
  }

  try {
    console.log(`🔍 [AlumniFetcher] Fetching published CSV from: ${sheetUrl}`);

    const res = await fetch(sheetUrl, {
      next: {
        revalidate: revalidateSeconds,
        tags: ["alumni"],
      },
      headers: {
        Accept: "text/csv, text/plain, */*",
      },
    });

    if (!res.ok) {
      console.warn(
        `⚠️ [AlumniFetcher] Failed to fetch CSV (status ${res.status}: ${res.statusText}). Serving fallback data.`,
      );
      return filterAndSortAlumni(defaultFallbackData, options);
    }

    const csvText = await res.text();
    if (!csvText || !csvText.trim()) {
      console.warn(
        "⚠️ [AlumniFetcher] Received empty CSV content. Serving fallback data.",
      );
      return filterAndSortAlumni(defaultFallbackData, options);
    }

    const parsedAlumni = parseAlumniCSV(csvText, activeOnly);
    console.log(
      `✅ [AlumniFetcher] Parsed ${parsedAlumni.length} valid active alumni from Google Sheets.`,
    );

    if (parsedAlumni.length === 0) {
      console.warn(
        "⚠️ [AlumniFetcher] No valid active alumni found in CSV rows. Check Active column & required fields. Serving fallback data.",
      );
      return filterAndSortAlumni(defaultFallbackData, options);
    }

    return filterAndSortAlumni(parsedAlumni, options);
  } catch (error) {
    console.error(
      "❌ [AlumniFetcher] Network error or failure fetching alumni CSV. Serving fallback data:",
      error,
    );
    return filterAndSortAlumni(defaultFallbackData, options);
  }
}

/**
 * Backward compatibility alias for existing code calling getAlumniData().
 */
export async function getAlumniData(): Promise<AlumniMember[]> {
  return getAlumni();
}