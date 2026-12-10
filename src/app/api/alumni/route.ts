import { NextResponse } from "next/server";
import { getAlumni, GetAlumniOptions } from "@/lib/alumniFetcher";

/**
 * GET /api/alumni
 * Server route handler to fetch alumni records with optional query filtering and sorting.
 * 
 * Query parameters supported:
 * - batch: e.g. "2020"
 * - branch: e.g. "Information Technology"
 * - limit: number of records (e.g. "10")
 * - sortBy: "batch" | "name" | "company" | "none"
 * - sortOrder: "asc" | "desc"
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const options: GetAlumniOptions = {};

    const batch = searchParams.get("batch");
    if (batch) options.batch = batch;

    const branch = searchParams.get("branch");
    if (branch) options.branch = branch;

    const limit = searchParams.get("limit");
    if (limit) {
      const parsedLimit = parseInt(limit, 10);
      if (!isNaN(parsedLimit) && parsedLimit > 0) {
        options.limit = parsedLimit;
      }
    }

    const sortBy = searchParams.get("sortBy") as GetAlumniOptions["sortBy"];
    if (sortBy && ["batch", "name", "company", "none"].includes(sortBy)) {
      options.sortBy = sortBy;
    }

    const sortOrder = searchParams.get("sortOrder") as GetAlumniOptions["sortOrder"];
    if (sortOrder && ["asc", "desc"].includes(sortOrder)) {
      options.sortOrder = sortOrder;
    }

    const alumni = await getAlumni(options);

    return NextResponse.json({
      success: true,
      count: alumni.length,
      data: alumni,
    });
  } catch (error) {
    console.error("❌ [/api/alumni] Error fetching alumni:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load alumni records",
      },
      { status: 500 },
    );
  }
}
