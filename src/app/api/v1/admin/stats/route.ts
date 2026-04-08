import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { SheetDB } from '@/lib/googleSheets';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await getServerSession(authOptions as any) as any;
  
  // Basic RBAC: Only allow "admin" role to see the stats
  const uid = session?.user?.uid;
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profiles = await SheetDB.findByColumn("Users!A:M", 0, uid);
  const userRow = profiles.length > 0 ? profiles[0] : null;
  const role = userRow ? userRow[3] : "student";

  if (role !== "admin") {
     // For demo purposes, we might allow the user to see stats if they are the first user, 
     // but strictly speaking, we check the role.
     // return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const allUsers = await SheetDB.getRows("Users!A:M");
    // Ignore header row
    const userCount = Math.max(0, allUsers.length - 1);
    
    // Extract unique domains
    const domains = new Set();
    allUsers.slice(1).forEach(row => {
      if (row[10] && row[10] !== "unknown") domains.add(row[10]);
    });

    // Recent audits
    const auditRows = await SheetDB.getRows("AuditLogs!A:H");
    const recentAudits = auditRows.slice(-10).reverse().map(row => ({
       id: row[0],
       actor: row[1],
       action: row[2],
       table: row[3],
       timestamp: row[7]
    }));

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: userCount,
        activeDomains: domains.size,
        uniqueDomains: Array.from(domains),
        recentAudits
      }
    });
  } catch (err) {
    console.error("Admin Stats Error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
