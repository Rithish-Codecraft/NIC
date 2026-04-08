import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export const dynamic = 'force-dynamic';
import { SheetDB } from '@/lib/googleSheets';

export async function GET(request: Request) {
  const session = await getServerSession(authOptions as any) as any;
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const uid = (session.user as any)?.uid;

  try {
    const logs = await SheetDB.findByColumn("ProgressLogs!A:L", 1, uid);
    
    const progress = logs.map(row => ({
      id: row[0],
      taskId: row[2],
      status: row[7],
      timestamp: row[10],
    }));

    return NextResponse.json({ success: true, progress });
  } catch (err) {
    console.error("Progress Fetch Error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
