import { NextResponse } from 'next/server';
import { SheetDB } from '@/lib/googleSheets';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // We scrape all users to associate names with profiles. This is cached/fast via Sheets API.
    const allUsers = await SheetDB.getRows("Users!A:K");
    const allPoints = await SheetDB.getRows("PointsLedger!A:E");

    // Aggregate points map { uid: totalPoints }
    const pointsMap: Record<string, number> = {};
    
    allPoints.forEach(row => {
      // Row schema: [LogID, UserID, TaskID, Source, Points]
      if (row.length > 4) {
        const uid = row[1];
        const pts = parseFloat(row[4]);
        if (!isNaN(pts)) {
          pointsMap[uid] = (pointsMap[uid] || 0) + pts;
        }
      }
    });

    // Map the users and construct the leaderboard structure
    const leaderboard = allUsers
      .filter(row => row.length > 2 && row[0]) // Basic validation of user ID
      .map(row => {
        const uid = row[0];
        return {
          id: uid,
          name: row[2] || "Unknown Nexus Operative",
          role: row[3] || "student",
          points: pointsMap[uid] || 0
        };
      })
      .sort((a, b) => b.points - a.points)
      .slice(0, 10); // Top 10

    return NextResponse.json({ success: true, leaderboard });
  } catch (error) {
    console.error("Leaderboard DB Error:", error);
    return NextResponse.json({ error: "Failed to fetch leaderboard" }, { status: 500 });
  }
}
