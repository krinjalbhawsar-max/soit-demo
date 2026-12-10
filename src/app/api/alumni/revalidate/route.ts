import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

/**
 * POST & GET /api/alumni/revalidate
 * Triggers Next.js cache revalidation for the alumni Google Sheet fetch
 * and the /alumni-network page.
 */
export async function POST() {
  try {
    // 1. Invalidate Next.js server-side fetch cache tag
    try {
      revalidateTag("alumni", "max");
    } catch (tagErr) {
      console.warn("revalidateTag warning:", tagErr);
    }

    // 2. Invalidate page cache paths
    revalidatePath("/alumni-network", "page");
    revalidatePath("/", "page");

    console.log("🔄 [/api/alumni/revalidate] Alumni cache successfully purged and revalidated.");

    return NextResponse.json({
      success: true,
      revalidated: true,
      message: "Alumni cache revalidated successfully",
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error("❌ [/api/alumni/revalidate] Revalidation error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to revalidate alumni cache",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export async function GET() {
  return POST();
}
