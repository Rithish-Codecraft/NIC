import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export const dynamic = 'force-dynamic';
import { SheetDB } from '@/lib/googleSheets';
import { evaluateSubmission } from '@/lib/ai';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions as any) as any;
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { taskId, submissionText, screenshot, links } = body;
    const userId = session?.user?.uid || "USR-demo123";

    if (!taskId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Embed the dynamic links string straight into the generic AI Evaluation wrapper
    const aggregateContext = `${submissionText}\nLinks: ${JSON.stringify(links)}\nHas Screenshot: ${screenshot ? "Yes" : "No"}`;

    // 2. Evaluate using OpenRouter AI
    const evaluation = await evaluateSubmission("Progress Report Authentication", aggregateContext);

    // 3. Log the Submission to Sheets (ProgressLogs)
    const logId = `PRG-${uuidv4().split('-')[0]}`;
    await SheetDB.appendRow("ProgressLogs!A:L", [[
      logId, 
      userId, 
      taskId, 
      "task", 
      submissionText.substring(0, 50), // store a snippet or link
      submissionText, // full link/text
      "N/A", 
      "APPROVED", 
      JSON.stringify(evaluation),
      "TRUE", // isActive
      new Date().toISOString(),
      new Date().toISOString()
    ]]);
    
    // Audit Log for Progress Report Add
    await SheetDB.logAudit(userId, "CREATE_PROGRESS", "ProgressLogs", logId, "NONE", "SUBMITTED");

    // 4. Update Points Ledger
    const ledgerId = `LDG-${uuidv4().split('-')[0]}`;
    await SheetDB.appendRow("PointsLedger!A:H", [[
      ledgerId,
      userId,
      taskId,
      "EARN",
      evaluation.score.toString(),
      "SYS-AUTO (AI)",
      `Task AI Evaluation: ${evaluation.feedback.substring(0, 30)}...`,
      new Date().toISOString()
    ]]);
    
    // Audit Log for Points Mint
    await SheetDB.logAudit("SYS-AUTO", "MINT_POINTS", "PointsLedger", ledgerId, "0", evaluation.score.toString());

    return NextResponse.json({ 
      success: true, 
      message: "Submission evaluated successfully",
      evaluation 
    });

  } catch (error: any) {
    console.error("Submit Route Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
