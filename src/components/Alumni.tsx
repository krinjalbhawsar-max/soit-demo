"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Award,
  X,
  Mail,
  ExternalLink,
  RotateCw,
  Check,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  GraduationCap,
  Search,
  Filter,
  Sparkles,
  Users,
  Building2,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlumniMember } from "@lib/alumniFetcher";
import { alumniConfig, PublicVerifiedAlumnus } from "@lib/alumniConfig";
import { API_CONFIG, getApiUrl } from "@lib/apiConfig";
import { FaLinkedin, FaGithub } from "react-icons/fa";

export type AlumniSectionProps = {
  initialAlumni?: AlumniMember[];
  isLoading?: boolean;
  error?: string | null;
  showRefreshButton?: boolean;
};

const benefits = [
  {
    icon: Briefcase,
    title: "Career Opportunities",
    desc: "Access referrals, industry insights, and career guidance from SOIT graduates working at leading technology organizations.",
  },
  {
    icon: Calendar,
    title: "Alumni Meets & Events",
    desc: "Reconnect at annual interactions, technical sessions, and campus meets organized in collaboration with student clubs and TNP.",
  },
  {
    icon: Award,
    title: "Mentorship & Guidance",
    desc: "Learn directly from experienced seniors across software engineering, research, entrepreneurship, and higher studies.",
  },
];

/**
 * Extracts clean 2-letter uppercase initials from an alumnus name,
 * skipping academic honorifics (Dr., Mr., Ms., Prof, etc.)
 */
function getInitials(name?: string): string {
  if (!name || typeof name !== "string") return "AL";
  const cleaned = name.replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return (name.slice(0, 2) || "AL").toUpperCase();
  if (parts.length === 1) {
    const firstWord = parts[0] || "AL";
    return firstWord.slice(0, 2).toUpperCase();
  }
  const firstLetter = parts[0]?.[0] || "A";
  const lastLetter = parts[parts.length - 1]?.[0] || "L";
  return (firstLetter + lastLetter).toUpperCase();
}

/**
 * Robust Alumni Avatar with automatic fallback to an initials avatar
 * if photo URL is missing, invalid, or fails to load.
 */
function AlumniAvatar({
  src,
  name,
  className = "",
  fill = true,
  priority = false,
}: {
  src?: string | null;
  name: string;
  className?: string;
  fill?: boolean;
  priority?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = src?.trim() ?? "";
  const hasValidSrc = Boolean(normalizedSrc && failedSrc !== normalizedSrc);

  if (!hasValidSrc) {
    return (
      <div
        className={`
          from-primary via-primary-light flex size-full flex-col items-center
          justify-center bg-linear-to-br to-slate-900 text-white select-none
          ${className}
        `}
      >
        <span className="
          font-poppins text-3xl font-bold tracking-wider text-white
          drop-shadow-sm
          md:text-4xl
        ">
          {getInitials(name)}
        </span>
        <span className="
          text-secondary mt-1.5 text-[10px] font-semibold tracking-[0.2em]
          uppercase
        ">
          SOIT RGPV
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src as string}
      alt={name}
      fill={fill}
      priority={priority}
      unoptimized
      onError={() => {
        setFailedSrc(normalizedSrc);
      }}
      className={`
        object-cover object-center
        ${className}
      `}
    />
  );
}

/**
 * Loading skeleton matching the SOIT-branded Alumni Network layout.
 */
function AlumniLoadingSkeleton() {
  return (
    <section className="
      relative overflow-hidden bg-white py-16
      md:py-24
    ">
      <div className="
        mx-auto max-w-7xl px-4
        sm:px-6
        lg:px-8
      ">
        <div className="mx-auto mb-12 max-w-4xl text-center">
          <div className="
            mx-auto mb-4 h-7 w-44 animate-pulse rounded-full bg-slate-200
          " />
          <div className="
            mx-auto mb-4 h-12 w-3/4 animate-pulse rounded-2xl bg-slate-200
          " />
          <div className="
            mx-auto mb-8 h-5 w-2/3 animate-pulse rounded-lg bg-slate-100
          " />
          <div className="
            mx-auto grid max-w-3xl grid-cols-2 gap-4
            sm:grid-cols-4
          ">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="
                  h-24 animate-pulse rounded-2xl border border-slate-200
                  bg-slate-50
                "
              />
            ))}
          </div>
        </div>

        <div className="
          mb-8 h-16 animate-pulse rounded-2xl border border-slate-200
          bg-slate-50
        " />

        <div className="
          grid grid-cols-1 gap-6
          sm:grid-cols-2
          lg:grid-cols-3
        ">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="
                h-96 animate-pulse rounded-2xl border border-slate-200
                bg-slate-50
              "
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Single source of truth for Alumni Card UI.
 * Reused for featured alumni, spreadsheet-fetched data, and dynamic verified alumni.
 */
function AlumniCard({
  alum,
  onClick,
  priority = false,
  index = 0,
}: {
  alum: AlumniMember;
  onClick: () => void;
  priority?: boolean;
  index?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.article
      initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
      whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.24) }}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label={`View profile for ${alum.name}`}
      className="
        group
        hover:border-primary/35
        focus-visible:ring-primary/40
        flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border
        border-slate-200 bg-white shadow-sm transition-all duration-300
        hover:-translate-y-1 hover:shadow-lg
        focus-visible:ring-2 focus-visible:outline-none
      "
    >
      {/* Portrait Image Frame */}
      <div className="relative h-60 w-full overflow-hidden bg-slate-100">
        <AlumniAvatar
          src={alum.image}
          name={alum.name}
          priority={priority}
          className="
            transition-transform duration-500
            group-hover:scale-105
          "
        />
        <div className="
          pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/75
          via-slate-950/15 to-transparent
        " />

        {/* Top Badges */}
        <div className="
          absolute inset-x-3 top-3 flex items-center justify-between gap-2
        ">
          <span className="
            text-primary inline-flex items-center gap-1 rounded-full bg-white/95
            px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-xs
          ">
            <GraduationCap className="text-accent size-3.5" aria-hidden="true" />
            {alum.batch ? `Class of ${alum.batch}` : "SOIT Alumnus"}
          </span>

          {alum.isVerified && (
            <span className="
              inline-flex items-center gap-1 rounded-full border
              border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-[11px]
              font-bold text-emerald-700 shadow-xs
            ">
              <Check className="size-3" aria-hidden="true" />
              Verified
            </span>
          )}
        </div>

        {/* Bottom Overlay Name & Role */}
        <div className="absolute inset-x-4 bottom-3.5 text-white">
          <h3 className="
            font-poppins text-lg/snug font-bold tracking-tight text-white
            drop-shadow-xs
          ">
            {alum.name}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-xs font-medium text-white/90">
            {alum.role}
            {alum.company ? ` • ${alum.company}` : ""}
          </p>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-3">
          <div className="
            flex flex-wrap items-center gap-2 text-xs text-slate-600
          ">
            {alum.branch && (
              <span className="
                inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5
                py-1 font-medium text-slate-700
              ">
                <Building2 className="text-primary size-3.5" aria-hidden="true" />
                {alum.branch}
              </span>
            )}
          </div>

          {alum.quote ? (
            <p className="
              border-accent line-clamp-3 border-l-2 pl-3 text-sm/relaxed
              text-slate-600 italic
            ">
              &ldquo;{alum.quote}&rdquo;
            </p>
          ) : alum.bio ? (
            <p className="line-clamp-3 text-sm/relaxed text-slate-600">
              {alum.bio}
            </p>
          ) : null}
        </div>

        {/* Card Footer */}
        <div className="
          mt-5 flex items-center justify-between border-t border-slate-100
          pt-3.5
        ">
          <div className="flex items-center gap-1.5">
            {alum.profileLinks?.slice(0, 2).map((link, idx) => (
              <a
                key={idx}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`${alum.name} on ${link.platform}`}
                title={link.platform}
                className="
                  hover:border-primary/30 hover:bg-primary/5 hover:text-primary
                  inline-flex size-8 items-center justify-center rounded-lg
                  border border-slate-200 bg-slate-50 text-slate-600
                  transition-colors
                "
              >
                {link.platform.toLowerCase().includes("linkedin") ? (
                  <FaLinkedin className="size-3.5 text-[#0077b5]" />
                ) : link.platform.toLowerCase().includes("github") ? (
                  <FaGithub className="size-3.5 text-slate-800" />
                ) : (
                  <ExternalLink className="size-3.5" />
                )}
              </a>
            ))}
          </div>

          <span className="
            text-primary
            group-hover:text-accent
            inline-flex items-center gap-1.5 text-xs font-semibold
            transition-colors
          ">
            View Profile
            <ArrowRight
              className="
                size-3.5 transition-transform duration-200
                group-hover:translate-x-0.5
              "
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </motion.article>
  );
}

/**
 * Responsive Alumni Grid container.
 */
function AlumniGrid({
  items,
  onSelectAlumni,
}: {
  items: AlumniMember[];
  onSelectAlumni: (alumni: AlumniMember) => void;
}) {
  return (
    <div className="
      grid grid-cols-1 gap-6
      sm:grid-cols-2
      lg:grid-cols-3
    ">
      {items.map((alum, index) => (
        <AlumniCard
          key={alum.id ?? `${alum.name}-${index}`}
          alum={alum}
          index={index}
          onClick={() => onSelectAlumni(alum)}
          priority={index < 3}
        />
      ))}
    </div>
  );
}

const AlumniSection = ({
  initialAlumni,
  isLoading = false,
  error: initialError = null,
  showRefreshButton = true,
}: AlumniSectionProps) => {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  // Local state for manually refreshed alumni list
  const [manualAlumni, setManualAlumni] = useState<AlumniMember[] | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const alumni = useMemo(() => {
    if (manualAlumni && manualAlumni.length > 0) {
      return manualAlumni;
    }
    if (initialAlumni && initialAlumni.length > 0) {
      return initialAlumni;
    }
    return alumniConfig.fallbackData;
  }, [manualAlumni, initialAlumni]);

  const errorMessage =
    refreshError ??
    (initialAlumni && initialAlumni.length > 0 ? null : initialError);

  const [selectedAlumni, setSelectedAlumni] = useState<AlumniMember | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [refreshSuccess, setRefreshSuccess] = useState<boolean>(false);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedBatch, setSelectedBatch] = useState<string>("all");
  const [selectedBranch, setSelectedBranch] = useState<string>("all");

  // Dynamic Verified Alumni State
  const [verifiedAlumni, setVerifiedAlumni] = useState<AlumniMember[] | null>(null);
  const [isFetchingVerified, setIsFetchingVerified] = useState<boolean>(false);
  const [verifiedFetchResult, setVerifiedFetchResult] = useState<{
    status: "idle" | "loading" | "success" | "empty" | "error";
    count: number;
    message?: string;
    cacheMeta?: {
      isCached: boolean;
      isStale: boolean;
      ageSeconds: number;
      ttlSeconds: number;
    };
  }>({ status: "idle", count: 0 });

  // Extract unique filter options across active directories
  const combinedPool = useMemo(() => {
    return verifiedAlumni ? [...verifiedAlumni, ...alumni] : alumni;
  }, [alumni, verifiedAlumni]);

  const availableBatches = useMemo(() => {
    const batches = new Set(
      combinedPool.map((a) => a.batch?.trim()).filter(Boolean) as string[],
    );
    return Array.from(batches).sort((a, b) => b.localeCompare(a));
  }, [combinedPool]);

  const availableBranches = useMemo(() => {
    const branches = new Set(
      combinedPool.map((a) => a.branch?.trim()).filter(Boolean) as string[],
    );
    return Array.from(branches).sort((a, b) => a.localeCompare(b));
  }, [combinedPool]);

  const filterMembers = useCallback(
    (list: AlumniMember[]) => {
      const q = searchQuery.trim().toLowerCase();
      return list.filter((item) => {
        if (selectedBatch !== "all" && item.batch?.trim() !== selectedBatch) {
          return false;
        }
        if (selectedBranch !== "all" && item.branch?.trim() !== selectedBranch) {
          return false;
        }
        if (!q) return true;
        const searchable = [
          item.name,
          item.role,
          item.company,
          item.batch,
          item.branch,
          item.quote,
          item.bio,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return searchable.includes(q);
      });
    },
    [searchQuery, selectedBatch, selectedBranch],
  );

  const filteredAlumni = useMemo(
    () => filterMembers(alumni),
    [alumni, filterMembers],
  );

  const filteredVerifiedAlumni = useMemo(
    () => (verifiedAlumni ? filterMembers(verifiedAlumni) : null),
    [verifiedAlumni, filterMembers],
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedBatch !== "all" ||
    selectedBranch !== "all";

  function clearFilters() {
    setSearchQuery("");
    setSelectedBatch("all");
    setSelectedBranch("all");
  }

  // Dynamic stats calculated from active alumni data
  const dynamicStats = [
    { value: alumni.length.toString(), label: "Alumni Directory" },
    {
      value: new Set(alumni.map((a) => a.company).filter(Boolean)).size.toString(),
      label: "Organizations",
    },
    {
      value: availableBatches.length > 0 ? availableBatches.length.toString() : "1+",
      label: "Graduating Batches",
    },
    {
      value:
        verifiedAlumni !== null
          ? verifiedAlumni.length.toString()
          : alumni.filter((a) => a.achievements && a.achievements.length > 0).length.toString(),
      label: verifiedAlumni !== null ? "Live Verified" : "Featured Stories",
    },
  ];

  // Dynamic Fetch Verified Alumni Handler using centralized API_CONFIG
  const handleFetchVerified = useCallback(
    async (forceRefresh = false) => {
      if (isFetchingVerified) return;
      setIsFetchingVerified(true);
      setVerifiedFetchResult({ status: "loading", count: 0 });

      try {
        const baseUrl = getApiUrl(API_CONFIG.endpoints.alumni.verified);
        let requestUrl = baseUrl;
        const headers: Record<string, string> = {};

        if (forceRefresh) {
          const secret = API_CONFIG.auth.adminSecret;
          requestUrl = `${baseUrl}?refresh=true${secret ? `&secret=${encodeURIComponent(secret)}` : ""}`;
          if (secret) {
            headers["x-admin-key"] = secret;
          }
        }

        console.log(`🔍 [AlumniSection] Calling centralized verified endpoint: ${requestUrl}`);
        const res = await fetch(requestUrl, {
          cache: "no-store",
          headers,
        });

        if (!res.ok) {
          throw new Error(`Server returned status ${res.status}: ${res.statusText}`);
        }

        const json = await res.json();
        if (!json.success) {
          throw new Error(json.error || "Failed to retrieve verified alumni data.");
        }

        const list: PublicVerifiedAlumnus[] = Array.isArray(json.data) ? json.data : [];
        const normalizedList: AlumniMember[] = list.map((item, idx) => ({
          id: item.id || `verified-${idx + 1}`,
          name: item.name || "Alumnus",
          batch: item.batch || "Alumnus",
          branch: item.branch,
          role: item.role || item.company || "Alumnus",
          company: item.company || item.role || "SOIT Alumni",
          image: item.image || "",
          quote: item.quote || item.bio || "Proud SOIT Alumnus.",
          bio: item.bio || item.quote || "",
          achievements: [],
          profileLinks: item.profileLinks || [],
          isVerified: true,
        }));
        setVerifiedAlumni(normalizedList);

        setVerifiedFetchResult({
          status: list.length > 0 ? "success" : "empty",
          count: list.length,
          message:
            list.length > 0
              ? `Successfully retrieved ${list.length} verified alumnus record${list.length === 1 ? "" : "s"}!`
              : "Spreadsheet connected! No alumni currently have 'VERFICATION' marked as TRUE. In your Google Sheet, check the 'VERFICATION' box to TRUE for approved alumni, then click this button to show them instantly.",
          cacheMeta: json.cache,
        });
      } catch (err) {
        console.error("❌ [AlumniSection] Failed to fetch verified alumni:", err);
        setVerifiedFetchResult({
          status: "error",
          count: 0,
          message:
            err instanceof Error
              ? err.message
              : "Could not reach the backend API. Please verify network connection or server status.",
        });
      } finally {
        setIsFetchingVerified(false);
      }
    },
    [isFetchingVerified],
  );

  // Manual General Revalidation Handler using centralized API_CONFIG
  const handleRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshError(null);
    setRefreshSuccess(false);

    try {
      const revalidateUrl = getApiUrl(API_CONFIG.endpoints.alumni.revalidate);
      console.log(`🔄 [AlumniSection] Triggering cache revalidation at ${revalidateUrl}...`);
      const revalidateRes = await fetch(revalidateUrl, {
        method: "POST",
      });

      if (!revalidateRes.ok) {
        throw new Error(`Revalidation failed with status ${revalidateRes.status}`);
      }

      const allAlumniUrl = getApiUrl(API_CONFIG.endpoints.alumni.all);
      const alumniRes = await fetch(allAlumniUrl, {
        cache: "no-store",
      });

      if (alumniRes.ok) {
        const json = await alumniRes.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setManualAlumni(json.data);
        }
      }

      router.refresh();

      setRefreshSuccess(true);
      setTimeout(() => {
        setRefreshSuccess(false);
      }, 2500);
    } catch (err) {
      console.error("❌ [AlumniSection] Manual refresh failed:", err);
      setRefreshError("Could not refresh from Google Sheet. Showing cached records.");
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, router]);

  if (isLoading) {
    return <AlumniLoadingSkeleton />;
  }

  return (
    <section className="relative overflow-hidden bg-white pb-20">
      {/* Hero Banner */}
      <div className="
        border-b border-slate-200 bg-linear-to-b from-slate-50 via-white
        to-white pt-10 pb-14
        md:pt-14 md:pb-16
      ">
        <div className="
          mx-auto max-w-7xl px-4
          sm:px-6
          lg:px-8
        ">
          {/* Error / Fallback State Banner */}
          {errorMessage && (
            <div className="
              mx-auto mb-8 flex max-w-3xl items-center justify-between gap-3
              rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm
              text-amber-900 shadow-xs
            ">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="size-5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              {showRefreshButton && (
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="
                    inline-flex shrink-0 items-center gap-1.5 rounded-lg
                    bg-amber-200/70 px-3 py-1.5 text-xs font-semibold
                    text-amber-900 transition-colors
                    hover:bg-amber-200
                  "
                >
                  <RotateCw className={`
                    size-3.5
                    ${isRefreshing ? "animate-spin" : ""}
                  `} />
                  Retry
                </button>
              )}
            </div>
          )}

          <motion.div
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto max-w-4xl text-center"
          >
            {/* Eyebrow & Sync Pill */}
            <div className="
              mb-5 flex flex-wrap items-center justify-center gap-3
            ">
              <span className="
                border-primary/15 bg-primary/5 text-primary inline-flex
                items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs
                font-semibold tracking-[0.14em] uppercase
              ">
                <Sparkles className="text-secondary size-3.5" aria-hidden="true" />
                SOIT RGPV • Alumni Community
              </span>

              {showRefreshButton && (
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  aria-label="Refresh alumni records from Google Sheet"
                  title="Sync with published Google Sheet"
                  className={`
                    inline-flex items-center gap-1.5 rounded-full border px-3.5
                    py-1.5 text-xs font-semibold transition-all
                    ${
                    refreshSuccess
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : isRefreshing
                        ? `
                          border-primary/20 bg-primary/5 text-primary
                          cursor-not-allowed
                        `
                        : `
                          hover:border-primary/30 hover:bg-primary/5
                          hover:text-primary
                          border-slate-200 bg-white text-slate-600
                        `
                  }
                  `}
                >
                  {refreshSuccess ? (
                    <>
                      <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Cache Updated!</span>
                    </>
                  ) : (
                    <>
                      <RotateCw
                        className={`
                          size-3.5
                          ${
                          isRefreshing ? "text-primary animate-spin" : `
                            text-slate-500
                          `
                        }
                        `}
                        aria-hidden="true"
                      />
                      <span>{isRefreshing ? "Syncing..." : "Sync Cache"}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <h1 className="
              font-poppins text-primary text-3xl font-bold tracking-tight
              sm:text-5xl
              lg:text-6xl
            ">
              SOIT RGPV Alumni Network
            </h1>

            <div className="bg-accent mx-auto mt-4 h-1 w-20" />

            <p className="
              mx-auto mt-5 max-w-2xl text-base/relaxed text-slate-600
              sm:text-lg
            ">
              Connecting graduates of the School of Information Technology across
              industry, research, and entrepreneurship worldwide.
            </p>

            {/* Primary Actions */}
            <div className="
              mt-8 flex flex-wrap items-center justify-center gap-3.5
            ">
              <a
                href={alumniConfig.formUrl}
                target="_blank"
                rel="noreferrer"
                className="
                  bg-primary
                  hover:bg-primary-light
                  focus-visible:ring-primary/40
                  inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm
                  font-semibold text-white shadow-sm transition-all
                  hover:-translate-y-0.5 hover:shadow-md
                  focus-visible:ring-2 focus-visible:outline-none
                  sm:text-base
                "
              >
                <Mail className="size-4" aria-hidden="true" />
                <span>Join The Network</span>
              </a>

              <button
                type="button"
                onClick={() => handleFetchVerified(false)}
                disabled={isFetchingVerified}
                aria-label="Fetch verified alumni from Google Spreadsheet"
                className="
                  text-primary
                  hover:border-primary/40
                  inline-flex items-center gap-2 rounded-xl border
                  border-slate-200 bg-white px-6 py-3 text-sm font-semibold
                  shadow-sm transition-all
                  hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-md
                  disabled:cursor-not-allowed disabled:opacity-70
                  sm:text-base
                "
              >
                {isFetchingVerified ? (
                  <>
                    <RotateCw className="text-primary size-4 animate-spin" aria-hidden="true" />
                    <span>Fetching Verified Alumni...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="size-4 text-emerald-600" aria-hidden="true" />
                    <span>Fetch Verified Alumni</span>
                  </>
                )}
              </button>
            </div>

            {/* Dynamic Stats Row */}
            <div className="
              mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3.5
              sm:grid-cols-4
            ">
              {dynamicStats.map((stat, idx) => (
                <div
                  key={idx}
                  className="
                    rounded-2xl border border-slate-200 bg-white p-4 shadow-xs
                    transition-shadow
                    hover:shadow-sm
                  "
                >
                  <div className="
                    font-poppins text-primary text-2xl font-bold
                    md:text-3xl
                  ">
                    {stat.value}
                  </div>
                  <div className="
                    mt-1 text-[11px] font-semibold tracking-wider text-slate-500
                    uppercase
                  ">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Real-time Status / Feedback after clicking "Fetch Verified Alumni" */}
          {verifiedFetchResult.status === "loading" && (
            <div className="
              mx-auto mt-6 flex max-w-xl animate-pulse items-center
              justify-center gap-3 rounded-2xl border border-emerald-200
              bg-emerald-50 p-4 text-sm text-emerald-900
            ">
              <RotateCw className="size-4 animate-spin text-emerald-600" aria-hidden="true" />
              <span>Contacting Google Spreadsheet to retrieve approved alumni...</span>
            </div>
          )}

          {verifiedFetchResult.status === "success" && (
            <div className="
              mx-auto mt-6 flex max-w-3xl flex-col items-center justify-between
              gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4
              text-sm text-emerald-900 shadow-xs
              sm:flex-row
            ">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-hidden="true" />
                <span className="font-medium">{verifiedFetchResult.message}</span>
              </div>
              <div className="flex items-center gap-2">
                {verifiedFetchResult.cacheMeta && (
                  <span className="
                    rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px]
                    font-semibold text-emerald-800
                  ">
                    {verifiedFetchResult.cacheMeta.isStale
                      ? "Stale Cache"
                      : verifiedFetchResult.cacheMeta.isCached
                        ? `Cache (${verifiedFetchResult.cacheMeta.ageSeconds}s old)`
                        : "Fresh Network"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleFetchVerified(true)}
                  disabled={isFetchingVerified}
                  title="Bypass server cache and fetch fresh data from Google Sheets"
                  className="
                    inline-flex items-center gap-1 rounded-lg border
                    border-emerald-300 bg-white px-2.5 py-1 text-xs
                    font-semibold text-emerald-800 transition-colors
                    hover:bg-emerald-100
                  "
                >
                  <RotateCw className={`
                    size-3
                    ${isFetchingVerified ? `animate-spin` : ""}
                  `} />
                  <span>Force Refresh</span>
                </button>
              </div>
            </div>
          )}

          {verifiedFetchResult.status === "empty" && (
            <div className="
              mx-auto mt-6 max-w-3xl rounded-2xl border border-amber-200
              bg-amber-50 p-5 text-left text-sm text-amber-900 shadow-xs
            ">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div className="flex-1">
                  <div className="
                    flex flex-wrap items-center justify-between gap-2
                  ">
                    <h4 className="font-poppins font-semibold text-amber-950">
                      Spreadsheet Connected — No Approved Records Yet
                    </h4>
                    {verifiedFetchResult.cacheMeta && (
                      <span className="
                        rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px]
                        font-bold text-amber-900
                      ">
                        {verifiedFetchResult.cacheMeta.isCached
                          ? `Server Cache (${verifiedFetchResult.cacheMeta.ageSeconds}s old)`
                          : "Fresh Fetch"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 leading-relaxed text-amber-800">
                    The backend successfully connected to the Google Spreadsheet. However, all existing rows currently have{" "}
                    <code className="
                      rounded-sm bg-amber-200/60 px-1.5 py-0.5 font-mono text-xs
                      font-bold
                    ">
                      VERFICATION = FALSE
                    </code>
                    .
                  </p>
                  <div className="
                    mt-3 flex flex-wrap items-center justify-between gap-3 pt-1
                  ">
                    <p className="text-xs text-amber-800">
                      <strong>To approve an alumnus:</strong> Open your Google Sheet and mark the{" "}
                      <strong>VERFICATION</strong> column as <strong>TRUE</strong> for that row.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleFetchVerified(true)}
                      disabled={isFetchingVerified}
                      className="
                        inline-flex items-center gap-1.5 rounded-lg border
                        border-amber-300 bg-white px-3 py-1.5 text-xs
                        font-semibold text-amber-900 transition-colors
                        hover:bg-amber-100
                      "
                    >
                      <RotateCw className={`
                        size-3
                        ${isFetchingVerified ? `animate-spin` : ""}
                      `} />
                      <span>Re-check Sheet Now</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {verifiedFetchResult.status === "error" && (
            <div className="
              mx-auto mt-6 flex max-w-2xl items-center justify-between gap-3
              rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm
              text-rose-900 shadow-xs
            ">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="size-5 shrink-0 text-rose-600" aria-hidden="true" />
                <span>{verifiedFetchResult.message}</span>
              </div>
              <button
                type="button"
                onClick={() => handleFetchVerified(true)}
                className="
                  shrink-0 rounded-lg bg-rose-200 px-3 py-1.5 text-xs
                  font-semibold text-rose-900
                  hover:bg-rose-300
                "
              >
                Retry
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Directory Content */}
      <div className="
        mx-auto mt-10 max-w-7xl px-4
        sm:px-6
        lg:px-8
      ">
        {/* Search & Filter Toolbar */}
        <div className="
          mb-10 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-xs
          sm:p-5
        ">
          <div className="
            grid grid-cols-1 gap-3
            md:grid-cols-12
          ">
            <div className="
              relative
              md:col-span-6
            ">
              <Search
                className="
                  pointer-events-none absolute top-1/2 left-3.5 size-4
                  -translate-y-1/2 text-slate-400
                "
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search alumni by name, company, role, or batch..."
                aria-label="Search alumni"
                className="
                  focus:border-primary focus:ring-primary/20
                  h-11 w-full rounded-xl border border-slate-200 bg-white pr-9
                  pl-10 text-sm text-slate-800 transition outline-none
                  focus:ring-2
                "
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="
                    absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1
                    text-slate-400
                    hover:bg-slate-100 hover:text-slate-600
                  "
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-3">
              <div className="relative">
                <GraduationCap
                  className="
                    pointer-events-none absolute top-1/2 left-3 size-4
                    -translate-y-1/2 text-slate-400
                  "
                  aria-hidden="true"
                />
                <select
                  value={selectedBatch}
                  onChange={(e) => setSelectedBatch(e.target.value)}
                  aria-label="Filter by graduation batch"
                  className="
                    focus:border-primary focus:ring-primary/20
                    h-11 w-full rounded-xl border border-slate-200 bg-white pr-3
                    pl-9 text-sm text-slate-700 transition outline-none
                    focus:ring-2
                  "
                >
                  <option value="all">All Batches</option>
                  {availableBatches.map((batch) => (
                    <option key={batch} value={batch}>
                      Batch of {batch}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-3">
              <div className="relative">
                <Filter
                  className="
                    pointer-events-none absolute top-1/2 left-3 size-4
                    -translate-y-1/2 text-slate-400
                  "
                  aria-hidden="true"
                />
                <select
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  aria-label="Filter by department"
                  className="
                    focus:border-primary focus:ring-primary/20
                    h-11 w-full rounded-xl border border-slate-200 bg-white pr-3
                    pl-9 text-sm text-slate-700 transition outline-none
                    focus:ring-2
                  "
                >
                  <option value="all">All Departments</option>
                  {availableBranches.map((branch) => (
                    <option key={branch} value={branch}>
                      {branch}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="
              mt-3 flex flex-wrap items-center justify-between gap-2 border-t
              border-slate-200/80 pt-3 text-xs text-slate-600
            ">
              <span>
                Showing <strong>{filteredAlumni.length}</strong> matching alumni record
                {filteredAlumni.length === 1 ? "" : "s"}
                {filteredVerifiedAlumni !== null
                  ? ` (+ ${filteredVerifiedAlumni.length} verified)`
                  : ""}
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="
                  text-primary
                  hover:text-accent
                  inline-flex items-center gap-1 rounded-lg font-semibold
                "
              >
                <X className="size-3.5" aria-hidden="true" />
                Clear filters
              </button>
            </div>
          )}
        </div>

        {/* Dynamic Verified Alumni Section (when fetched and > 0) */}
        {filteredVerifiedAlumni && verifiedAlumni && verifiedAlumni.length > 0 && (
          <div className="mb-16">
            <div className="
              mb-6 flex flex-wrap items-center justify-between gap-4 border-b
              border-slate-200 pb-4
            ">
              <div className="flex items-center gap-3">
                <div className="
                  flex size-10 items-center justify-center rounded-xl
                  bg-emerald-50 text-emerald-600
                ">
                  <ShieldCheck className="size-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="
                    font-poppins text-xl font-bold text-slate-900
                    sm:text-2xl
                  ">
                    Verified Alumni Directory
                  </h2>
                  <p className="text-xs text-slate-500">
                    Live records verified from the SOIT RGPV Google Spreadsheet
                  </p>
                </div>
              </div>
              <span className="
                inline-flex items-center gap-1.5 rounded-full border
                border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs
                font-semibold text-emerald-700
              ">
                <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
                {filteredVerifiedAlumni.length} Verified Alumnus
                {filteredVerifiedAlumni.length === 1 ? "" : "es"}
              </span>
            </div>

            {filteredVerifiedAlumni.length > 0 ? (
              <AlumniGrid
                items={filteredVerifiedAlumni}
                onSelectAlumni={setSelectedAlumni}
              />
            ) : (
              <div className="
                rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center
                text-sm text-slate-600
              ">
                No verified alumni match your active search or filters.
              </div>
            )}
          </div>
        )}

        {/* Main Alumni Directory */}
        <div className="mb-16">
          <div className="
            mb-6 flex flex-wrap items-center justify-between gap-4 border-b
            border-slate-200 pb-4
          ">
            <div className="flex items-center gap-3">
              <div className="
                bg-primary/8 text-primary flex size-10 items-center
                justify-center rounded-xl
              ">
                <Users className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="
                  font-poppins text-xl font-bold text-slate-900
                  sm:text-2xl
                ">
                  Distinguished Alumni
                </h2>
                <p className="text-xs text-slate-500">
                  Explore profiles, career journeys, and achievements of SOIT graduates
                </p>
              </div>
            </div>

            <span className="
              rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1
              text-xs font-semibold text-slate-600
            ">
              {filteredAlumni.length} Profile{filteredAlumni.length === 1 ? "" : "s"}
            </span>
          </div>

          {filteredAlumni.length > 0 ? (
            <AlumniGrid
              items={filteredAlumni}
              onSelectAlumni={setSelectedAlumni}
            />
          ) : (
            <div className="
              rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center
            ">
              <p className="font-poppins text-base font-semibold text-slate-800">
                No matching alumni found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search keywords, batch year, or department filter.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="
                    bg-primary
                    hover:bg-primary-light
                    mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2
                    text-xs font-semibold text-white transition-colors
                  "
                >
                  Reset Filters
                </button>
              )}
            </div>
          )}
        </div>

        {/* Benefits Section */}
        <div className="
          rounded-3xl border border-slate-200 bg-slate-50 p-6
          sm:p-10
          md:p-12
        ">
          <div className="mb-8 text-center">
            <h2 className="
              font-poppins text-primary text-2xl font-bold
              sm:text-3xl
            ">
              Why Join the SOIT Alumni Network?
            </h2>
            <div className="bg-accent mx-auto mt-3 h-1 w-16" />
          </div>

          <div className="
            grid gap-6
            md:grid-cols-3
          ">
            {benefits.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="
                    hover:border-primary/30
                    rounded-2xl border border-slate-200 bg-white p-7 shadow-xs
                    transition-all duration-300
                    hover:-translate-y-0.5 hover:shadow-md
                  "
                >
                  <div className="
                    bg-primary/8 text-primary mb-5 inline-flex size-12
                    items-center justify-center rounded-xl
                  ">
                    <Icon className="size-6" aria-hidden="true" />
                  </div>
                  <h3 className="
                    font-poppins mb-2.5 text-lg font-bold text-slate-900
                  ">
                    {item.title}
                  </h3>
                  <p className="text-sm/relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <a
              href={alumniConfig.formUrl}
              target="_blank"
              rel="noreferrer"
              className="
                bg-primary
                hover:bg-primary-light
                inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-base
                font-semibold text-white shadow-sm transition-all
                hover:-translate-y-0.5 hover:shadow-md
              "
            >
              <Mail className="size-4" aria-hidden="true" />
              <span>Register as an SOIT Alumnus</span>
            </a>
          </div>
        </div>
      </div>

      {/* Alumni Detail Modal */}
      <AnimatePresence>
        {selectedAlumni && (
          <AlumniModal
            alumni={selectedAlumni}
            onClose={() => setSelectedAlumni(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
};

// Sub-Component: Alumni Modal
function AlumniModal({
  alumni,
  onClose,
}: {
  alumni: AlumniMember;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="
        fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4
        backdrop-blur-xs
      "
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${alumni.name} profile details`}
    >
      <motion.div
        className="
          relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden
          rounded-2xl border border-slate-200 bg-white shadow-2xl
          md:flex-row
        "
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="
            absolute top-4 right-4 z-20 inline-flex size-9 items-center
            justify-center rounded-full bg-slate-900/60 text-white
            transition-colors
            hover:bg-slate-900
          "
        >
          <X className="size-5" />
        </button>

        <div className="
          relative h-64 w-full shrink-0 bg-slate-100
          md:h-auto md:w-2/5
        ">
          <AlumniAvatar
            src={alumni.image}
            name={alumni.name}
            className="object-cover"
          />
        </div>

        <div className="
          w-full overflow-y-auto p-6
          sm:p-8
          md:w-3/5
        ">
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-2.5 pr-8">
              <h3 className="
                font-poppins text-2xl font-bold text-slate-900
                sm:text-3xl
              ">
                {alumni.name}
              </h3>
              {alumni.isVerified && (
                <span className="
                  inline-flex shrink-0 items-center gap-1 rounded-full border
                  border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px]
                  font-bold text-emerald-700
                ">
                  <Check className="size-3" aria-hidden="true" />
                  Verified
                </span>
              )}
            </div>
            <p className="text-primary mt-1 text-base font-semibold">{alumni.role}</p>
            <div className="
              mt-2 flex flex-wrap items-center gap-2 text-xs font-medium
              text-slate-500
              sm:text-sm
            ">
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="text-accent size-4" aria-hidden="true" />
                Class of {alumni.batch}
              </span>
              {alumni.branch && (
                <>
                  <span>•</span>
                  <span>{alumni.branch}</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="
              border-primary/15 bg-primary/5 flex items-center gap-3.5
              rounded-xl border p-4
            ">
              <div className="
                text-primary flex size-10 shrink-0 items-center justify-center
                rounded-lg bg-white shadow-2xs
              ">
                <Briefcase className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Organization</p>
                <p className="font-poppins font-bold text-slate-900">{alumni.company}</p>
              </div>
            </div>

            {alumni.bio && (
              <div>
                <h4 className="
                  font-poppins mb-1.5 text-sm font-semibold text-slate-900
                ">
                  Biography / Testimonial
                </h4>
                <p className="text-sm/relaxed text-slate-600">{alumni.bio}</p>
              </div>
            )}

            {alumni.achievements && alumni.achievements.length > 0 && (
              <div>
                <h4 className="
                  font-poppins mb-2.5 text-sm font-semibold text-slate-900
                ">
                  Professional Highlights
                </h4>
                <ul className="space-y-2">
                  {alumni.achievements.map((item, i) => (
                    <li key={i} className="flex gap-2.5 text-sm text-slate-600">
                      <Award className="text-accent mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {alumni.impactStory && (
              <div className="
                border-accent rounded-r-xl border-l-4 bg-slate-50 p-4 text-sm
                text-slate-700 italic
              ">
                &ldquo;{alumni.impactStory}&rdquo;
              </div>
            )}

            {alumni.profileLinks && alumni.profileLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {alumni.profileLinks.map((link, i) => (
                  <a
                    key={i}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="
                      hover:border-primary/30 hover:bg-primary/5
                      hover:text-primary
                      inline-flex items-center gap-2 rounded-xl border
                      border-slate-200 bg-slate-50 px-4 py-2 text-xs
                      font-semibold text-slate-700 transition-colors
                    "
                  >
                    {link.platform.toLowerCase().includes("linkedin") ? (
                      <FaLinkedin className="size-4 text-[#0077b5]" />
                    ) : link.platform.toLowerCase().includes("github") ? (
                      <FaGithub className="size-4 text-slate-800" />
                    ) : (
                      <ExternalLink className="size-3.5 text-slate-600" />
                    )}
                    <span>{link.platform}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default AlumniSection;
