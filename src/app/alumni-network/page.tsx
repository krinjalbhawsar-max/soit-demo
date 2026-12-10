// app/alumni-network/page.tsx
import AlumniSection from "@components/Alumni";
import { getAlumni } from "@lib/alumniFetcher";
import { alumniConfig } from "@lib/alumniConfig";

// Next.js Data Caching (seconds)
// Revalidates in the background periodically while serving cached responses.
export const revalidate = 3600;

export default async function AlumniNetworkPage() {
  try {
    console.log("📋 [AlumniNetworkPage] Starting alumni data fetch...");
    // Fetches from published Google Sheet CSV on the server, applying config filters and sorting
    const alumni = await getAlumni();
    console.log("✅ [AlumniNetworkPage] Alumni data fetched successfully. Total count:", alumni.length);

    return (
      <main className="page-wrapper">
        <AlumniSection initialAlumni={alumni} />
      </main>
    );
  } catch (error) {
    console.error("❌ [AlumniNetworkPage] Unexpected error loading alumni page:", error);
    // Graceful fallback: render section with fallback data rather than crashing
    return (
      <main className="page-wrapper">
        <AlumniSection
          initialAlumni={alumniConfig.fallbackData}
          error="Notice: Currently showing cached alumni data due to a connection timeout."
        />
      </main>
    );
  }
}