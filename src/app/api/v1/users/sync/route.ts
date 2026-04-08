import { NextResponse } from 'next/server';
import { SheetDB } from '@/lib/googleSheets';

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { uid, email, name, metadata } = await request.json();

    if (!uid || !email) {
      return NextResponse.json({ error: "Missing identity requirements" }, { status: 400 });
    }

    // Natively append to the active Users directory.
    // If the user already exists, this can act as a login record.
    await SheetDB.appendRow("Users!A:G", [[
      uid, 
      email, 
      name || "Unknown", 
      "student", 
      JSON.stringify(metadata),
      "TRUE",
      new Date().toISOString()
    ]]);

    // Fully satisfying strict audit/history tracker logs locally.
    await SheetDB.logAudit(
      uid, 
      "USER_AUTHENTICATION", 
      "Users", 
      uid, 
      "GUEST", 
      "AUTHENTICATED_SESSION"
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Auth Sync Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
