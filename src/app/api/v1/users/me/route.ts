import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export const dynamic = 'force-dynamic';
import { SheetDB } from '@/lib/googleSheets';

// Column indices in Users sheet (0-based):
// 0:ID  1:Email  2:Name  3:Role  4:Phone  5:SocialMedia  6:Address  7:GeoCoords  8:AuthData  
// 9:IsActive  10:Domain  11:LastLogin  12:CreatedAt
// --- NEW ---
// 13:Department  14:Year  15:RegisterNumber  16:Gender  17:DOB  18:Skills  19:Experiences
// 20:ExtraCurricular  21:Hackathons  22:Projects  23:SpecializedDomain

export async function GET(request: Request) {
  const session = await getServerSession(authOptions as any) as any;
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const uid = (session.user as any)?.uid || "USER_UNKNOWN";

  const profiles = await SheetDB.findByColumn("Users!A:X", 0, uid);
  const row = profiles.length > 0 ? profiles[0] : null;

  // Parse JSON fields safely
  const safeParseJSON = (str: string, fallback: any = []) => {
    try {
      return str ? JSON.parse(str) : fallback;
    } catch {
      return fallback;
    }
  };

  // Parse AuthData for picture / locale
  let authData: any = safeParseJSON(row?.[8] || "{}", {});

  const totalPoints = await SheetDB.aggregateSum("PointsLedger!A:E", 1, uid, 4);

  const profile = {
    user_id:      uid,
    email:        row?.[1]  ?? session.user.email,
    name:         row?.[2]  ?? session.user.name,
    role:         row?.[3]  ?? "student",
    phone:        row?.[4]  || "-",
    socialMedia:  row?.[5]  || "-",
    address:      row?.[6]  || "-",
    geoCoords:    row?.[7]  || "-",
    picture:      authData.picture ?? session.user.image ?? "",
    locale:       authData.locale  ?? "en",
    emailVerified:authData.email_verified ?? true,
    isActive:     row?.[9]  ?? "TRUE",
    domain:       row?.[10] ?? (session.user.email?.split("@")[1] ?? ""),
    lastLogin:    row?.[11] ?? "-",
    createdAt:    row?.[12] ?? "-",
    totalPoints:  totalPoints || 0,
    
    // Academic fields
    department:   row?.[13] || "-",
    year:         row?.[14] || "-",
    registerNo:   row?.[15] || "-",
    gender:       row?.[16] || "-",
    dob:          row?.[17] || "-",
    
    // Portfolio (Parsed JSON)
    skills:       safeParseJSON(row?.[18]),
    experiences:  safeParseJSON(row?.[19]),
    extraCurricular: safeParseJSON(row?.[20]),
    hackathons:   safeParseJSON(row?.[21]),
    projects:     safeParseJSON(row?.[22]),
    specializedDomain: row?.[23] || "-",
  };

  return NextResponse.json({ success: true, profile });
}

export async function PUT(request: Request) {
  const session = await getServerSession(authOptions as any) as any;
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const uid = (session.user as any)?.uid;
  const body = await request.json();

  try {
    const rows = await SheetDB.getRows("Users!A:X");
    const rowIndex = rows.findIndex(r => r[0] === uid);

    if (rowIndex === -1) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const existing = rows[rowIndex];
    const sheetRow = rowIndex + 1;

    // Helper to stringify JSON fields
    const safeStr = (val: any) => typeof val === 'object' ? JSON.stringify(val) : val;

    const updatePayload = [
      body.phone        ?? existing[4]  ?? "-",
      body.socialMedia  ?? existing[5]  ?? "-",
      body.address      ?? existing[6]  ?? "-",
      body.geoCoords    ?? existing[7]  ?? "-",
      existing[8]                       ?? "{}", 
      existing[9]                       ?? "TRUE", 
      existing[10]                      ?? (session.user.email?.split("@")[1] ?? ""), 
      new Date().toISOString(),                  
      existing[12]                      ?? new Date().toISOString(), 
      
      // New Academic Info
      body.department   ?? existing[13] ?? "-",
      body.year         ?? existing[14] ?? "-",
      body.registerNo   ?? existing[15] ?? "-",
      body.gender       ?? existing[16] ?? "-",
      body.dob          ?? existing[17] ?? "-",
      
      // JSON Portfolio fields
      safeStr(body.skills          ?? existing[18] ?? []),
      safeStr(body.experiences     ?? existing[19] ?? []),
      safeStr(body.extraCurricular ?? existing[20] ?? []),
      safeStr(body.hackathons      ?? existing[21] ?? []),
      safeStr(body.projects        ?? existing[22] ?? []),
      body.specializedDomain       ?? existing[23] ?? "-",
    ];

    await SheetDB.updateRow(`Users!E${sheetRow}:X${sheetRow}`, [updatePayload]);
    await SheetDB.logAudit(uid, "PROFILE_UPDATE_STANDARDIZED", "Users", uid, "FULL", JSON.stringify(body));

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Profile Update Error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
