import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { SheetDB } from '@/lib/googleSheets';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await getServerSession(authOptions as any) as any;
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = await SheetDB.getRows("Tasks!A:F");
    const headers = rows[0];
    const data = rows.slice(1);

    const tasks = data
      .filter(row => row[5] === "TRUE") // Only active tasks
      .map(row => ({
        id: row[0],
        title: row[1],
        description: row[2],
        points: parseInt(row[3] || "0"),
        dueDate: row[4],
      }));

    return NextResponse.json({ success: true, tasks });
  } catch (err) {
    console.error("Tasks Fetch Error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
