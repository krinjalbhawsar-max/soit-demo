import { NextResponse, NextRequest } from "next/server";
import { parseCSV, formatDriveUrl } from "@/lib/alumniFetcher";
import { alumniConfig } from "@/lib/alumniConfig";
import { API_CONFIG } from "@/lib/apiConfig";
import { withServerCache, serverCache } from "@/lib/cache";

// Force dynamic execution for route handler so server cache controls freshness
export const dynamic = "force-dynamic";

function normalizeKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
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
  profileLinks?: { platform: string; url: string }[];
  isVerified: true;
}

/**
 * Internal worker that fetches the latest CSV from Google Sheets,
 * strictly filters for verified alumni, and sanitizes private information.
 */
async function fetchVerifiedAlumniFromSheets(): Promise<PublicVerifiedAlumnus[]> {
  const sheetUrl =
    process.env.NEXT_PUBLIC_ALUMNI_SHEET_URL ||
    process.env.ALUMNI_SHEET_URL ||
    alumniConfig.sheetUrl;

  if (!sheetUrl) {
    throw new Error("Google Spreadsheet URL is not configured in server environment.");
  }

  console.log("🌐 [/api/alumni/verified] Fetching from Google Sheets URL:", sheetUrl);

  const res = await fetch(sheetUrl, {
    cache: "no-store",
    headers: {
      Accept: "text/csv, text/plain, */*",
    },
  });

  if (!res.ok) {
    throw new Error(`Google Sheets fetch failed (${res.status}: ${res.statusText})`);
  }

  const csvText = await res.text();
  if (!csvText || !csvText.trim()) {
    return [];
  }

  const rows = parseCSV(csvText);
  if (rows.length < 2) {
    return [];
  }

  const rawHeaders = rows[0] || [];
  const normalizedHeaders = rawHeaders.map((h) => normalizeKey(h));
  const dataRows = rows.slice(1);

  const findColIndex = (...candidates: string[]): number => {
    for (const cand of candidates) {
      const target = normalizeKey(cand);
      const idx = normalizedHeaders.findIndex(
        (h) => h === target || h.includes(target),
      );
      if (idx !== -1) return idx;
    }
    return -1;
  };

  // Inspect column positions from Google Sheets
  const nameIdx = findColIndex("yourname", "name", "fullname");
  const batchIdx = findColIndex("yearofgraduation", "batch", "year");
  const branchIdx = findColIndex("branch", "department");
  const photoIdx = findColIndex("photograpgh", "photograph", "photo", "image");
  const linkedInIdx = findColIndex("linkedinprofileurl", "linkedin");
  const gitHubIdx = findColIndex("githuburl", "github");
  const testimonialIdx = findColIndex("testimonial", "shareabrieftestimonial", "story", "bio");
  const statusIdx = findColIndex("currentprofessionalstatus", "professionalstatus", "role", "designation");
  const companyIdx = findColIndex("organizationcompany", "organization", "company");
  const verificationIdx = findColIndex("verfication", "verification", "status", "approved");

  const verifiedAlumni: PublicVerifiedAlumnus[] = [];

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    if (!row) continue;

    const name = nameIdx !== -1 && row[nameIdx] ? row[nameIdx].trim() : "";
    if (!name) continue;

    // Strict verification check: only TRUE, VERIFIED, 1, YES
    let isVerified = false;
    if (verificationIdx !== -1 && row[verificationIdx]) {
      const rawStatus = row[verificationIdx].trim().toLowerCase();
      isVerified =
        rawStatus === "true" ||
        rawStatus === "verified" ||
        rawStatus === "1" ||
        rawStatus === "yes" ||
        rawStatus === "approved";
    }

    if (!isVerified) {
      continue;
    }

    const batch = batchIdx !== -1 && row[batchIdx] ? row[batchIdx].trim() : "Alumnus";
    const branch = branchIdx !== -1 && row[branchIdx] ? row[branchIdx].trim() : undefined;
    const professionalStatus = statusIdx !== -1 && row[statusIdx] ? row[statusIdx].trim() : "Alumnus";
    const company = companyIdx !== -1 && row[companyIdx] ? row[companyIdx].trim() : professionalStatus;
    const role = professionalStatus;
    const rawPhoto = photoIdx !== -1 && row[photoIdx] ? row[photoIdx].trim() : "";
    const testimonial = testimonialIdx !== -1 && row[testimonialIdx] ? row[testimonialIdx].trim() : "";

    const profileLinks: { platform: string; url: string }[] = [];
    if (linkedInIdx !== -1 && row[linkedInIdx] && row[linkedInIdx].trim()) {
      const cleanUrl = row[linkedInIdx].trim();
      const formatted = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl.replace(/^https?\/\/:?/i, "")}`;
      profileLinks.push({ platform: "LinkedIn", url: formatted });
    }
    if (gitHubIdx !== -1 && row[gitHubIdx] && row[gitHubIdx].trim()) {
      const cleanUrl = row[gitHubIdx].trim();
      const formatted = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl.replace(/^https?\/\/:?/i, "")}`;
      profileLinks.push({ platform: "GitHub", url: formatted });
    }

    // Only public-safe fields returned; sensitive private data (email, phone, enrollment #) is stripped
    verifiedAlumni.push({
      id: `verified-${i + 1}`,
      name,
      batch,
      branch,
      role,
      company,
      image: formatDriveUrl(rawPhoto),
      quote: testimonial || "Proud SOIT Alumnus.",
      bio: testimonial || "",
      profileLinks,
      isVerified: true,
    });
  }

  return verifiedAlumni;
}

/**
 * Checks optional admin authorization for manual cache invalidation
 */
function isAuthorizedForRefresh(req: NextRequest): boolean {
  const secret = process.env.ADMIN_REVALIDATE_SECRET;
  if (!secret || !secret.trim()) {
    // If no admin secret is configured in environment, allow safe refresh
    return true;
  }

  const authHeader = req.headers.get("authorization") || "";
  const adminKey = req.headers.get("x-admin-key") || req.headers.get("x-admin-token") || "";
  const querySecret = req.nextUrl.searchParams.get("secret") || "";

  if (authHeader.startsWith("Bearer ") && authHeader.slice(7) === secret) {
    return true;
  }
  if (adminKey === secret || querySecret === secret) {
    return true;
  }

  return false;
}

/**
 * GET /api/alumni/verified
 * Supports server-side caching (TTL configured by ALUMNI_CACHE_TTL_SECONDS, default 60s),
 * in-flight request deduplication, and optional manual refresh (?refresh=true).
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const forceRefresh = searchParams.get("refresh") === "true";

    // If manual cache refresh requested, verify authorization if configured
    if (forceRefresh && !isAuthorizedForRefresh(req)) {
      console.warn("🔒 [/api/alumni/verified] Unauthorized attempt to force-refresh server cache.");
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Invalid or missing admin credentials to force-refresh cache.",
        },
        { status: 401 },
      );
    }

    const ttlSeconds = API_CONFIG.cache.verifiedAlumniTtlSeconds;
    const cacheKey = "alumni:verified:records";

    // Perform cached fetch with server-side TTL, in-flight deduplication, and stale fallback
    const { data: verifiedAlumni, isCached, isStale, ageSeconds } =
      await withServerCache(
        cacheKey,
        () => fetchVerifiedAlumniFromSheets(),
        ttlSeconds,
        {
          forceRefresh,
          allowStaleOnError: true,
        },
      );

    return NextResponse.json({
      success: true,
      count: verifiedAlumni.length,
      data: verifiedAlumni,
      cache: {
        isCached,
        isStale,
        ageSeconds,
        ttlSeconds,
      },
      message:
        verifiedAlumni.length === 0
          ? "No records with 'VERFICATION' = TRUE were found in the spreadsheet."
          : `Found ${verifiedAlumni.length} verified alumni records.`,
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ [/api/alumni/verified] Error serving verified alumni:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to retrieve verified alumni data.",
        count: 0,
        data: [],
      },
      { status: 500 },
    );
  }
}

/**
 * POST /api/alumni/verified
 * Direct endpoint for admin cache invalidation / refresh
 */
export async function POST(req: NextRequest) {
  if (!isAuthorizedForRefresh(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Invalid admin credentials." },
      { status: 401 },
    );
  }

  serverCache.delete("alumni:verified:records");
  console.log("🔄 [/api/alumni/verified] Server cache invalidated via POST.");

  return GET(req);
}
