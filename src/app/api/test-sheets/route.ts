// Test endpoint to debug Google Sheets connection
import { NextResponse } from 'next/server';
import { getAlumni } from "@lib/alumniFetcher";
import { alumniConfig } from "@lib/alumniConfig";

export async function GET() {
  try {
    console.log('Testing Google Sheets connection...');
    console.log('Env vars present:', {
      hasAlumniSheetUrl: !!process.env.NEXT_PUBLIC_ALUMNI_SHEET_URL,
      alumniSheetUrl: process.env.NEXT_PUBLIC_ALUMNI_SHEET_URL ? '✓ Configured' : '✗ Not set',
      configuredSheetUrl: alumniConfig.sheetUrl ? '✓ Configured' : '✗ Not set',
    });

    const alumni = await getAlumni();
    
    return NextResponse.json({
      success: true,
      count: alumni.length,
      usingFallback: !alumniConfig.sheetUrl,
      alumni: alumni,
      message: alumni.length === 0 
        ? 'No alumni found. Check published sheet or Active column.'
        : `Found ${alumni.length} alumni records`,
    });
  } catch (error) {
    console.error('Test endpoint error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    }, { status: 500 });
  }
}
