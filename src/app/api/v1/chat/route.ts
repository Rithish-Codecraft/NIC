import { NextResponse } from 'next/server';
import { SheetDB } from '@/lib/googleSheets';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let primaryKey = process.env.OPENROUTER_API_KEY;
  const secondaryKey = process.env.OPENROUTER_API_KEY_SECONDARY;

  try {
    const { messages, outputLength = "medium", useWebSearch = false } = await request.json();
    const session = await getServerSession(authOptions as any) as any;
    const userId = session?.user?.uid || "USER_UNKNOWN";

    if (!primaryKey && !secondaryKey) {
      return NextResponse.json({ error: "OpenRouter API Keys not configured" }, { status: 500 });
    }

    // Define token limits and length instructions
    let maxTokens = 500;
    let lengthInstruction = "Keep your response medium length.";
    if (outputLength === "short") {
      maxTokens = 150;
      lengthInstruction = "Keep your response extremely concise, just a few sentences.";
    } else if (outputLength === "long") {
      maxTokens = 2000;
      lengthInstruction = "Provide a highly detailed, comprehensive, and exhaustive response.";
    }

    // Fetch user details for contextual awareness
    const profiles = await SheetDB.findByColumn("Users!A:M", 0, userId);
    const userRow = profiles.length > 0 ? profiles[0] : null;
    const userName = userRow ? userRow[2] : session?.user?.name || "Operative";
    const userRole = userRow ? userRow[3] : "Student";
    const userDomain = userRow ? userRow[10] || "General" : "General";

    let systemContext = `You are the Nexus Core AI, the advanced synthetic intelligence of NIC Nexus. 
    You are communicating with ${userName}, a ${userRole} specializing in ${userDomain}.
    
    ### NEXUS CAPABILITIES:
    1. **Structured Data**: Present metrics, comparisons, and schedules as Markdown Tables for optimal readability in the Nexus High-Fidelity UI.
    2. **Mathematical Precision**: Use TeX/LaTeX syntax (e.g. $E=mc^2$) for all formulas.
    3. **Code Execution**: When generating code, wrap it in markdown blocks (e.g. \`\`\`python ... \`\`\`). The Nexus Terminal will sync these automatically.
    4. **Visual Synthesis**: To visualize a concept, use: ![Image](https://image.pollinations.ai/prompt/{URL_ENCODED_DETAILED_DESCRIPTION}?width=800&height=400&nologo=true)
    
    ${lengthInstruction}`;

    // 1. Recover Memory from DB
    let historicalMessages: any[] = [];
    if (userId !== "USER_UNKNOWN") {
      const logs = await SheetDB.findByColumn("InteractionLogs!A:E", 1, userId);
      const recentLogs = logs.slice(-3);
      recentLogs.forEach(logRow => {
        if (logRow[2]) historicalMessages.push({ role: "user", content: logRow[2] });
        if (logRow[3]) historicalMessages.push({ role: "assistant", content: logRow[3] });
      });
    }

    const pipelineMessages = [...historicalMessages, ...messages];
    const model = "openai/gpt-4o-mini";

    let response = await attemptFetch(primaryKey || secondaryKey || "", model, maxTokens, systemContext, pipelineMessages, useWebSearch);
    
    if (!response.ok && secondaryKey && primaryKey !== secondaryKey) {
      console.warn("Primary OpenRouter key failed. Retrying with secondary...");
      response = await attemptFetch(secondaryKey, model, maxTokens, systemContext, pipelineMessages, useWebSearch);
    }

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenRouter Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error(`OpenRouter returned malformed or empty response body: ${JSON.stringify(data)}`);
    }

    const reply = data.choices[0].message.content;
    
    (async () => {
      try {
        const logId = `CHT-${Math.random().toString(36).substring(2,8).toUpperCase()}`;
        const promptStr = messages[messages.length-1]?.content || "SYSTEM_PROMPT";
        await SheetDB.appendRow("InteractionLogs!A:E", [[
          logId,
          userId, 
          promptStr.substring(0, 5000), 
          reply.substring(0, 5000),
          new Date().toISOString()
        ]]);
        await SheetDB.logAudit(userId, "CHAT_MESSAGE", "InteractionLogs", logId, "PROMPT", "RESPONSE_GENERATED");
      } catch (e) { console.error("History sync failed", e); }
    })();

    return NextResponse.json({ reply });
    
  } catch (error: any) {
    console.error("Chat API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
}

async function attemptFetch(apiKey: string, model: string, maxTokens: number, systemContext: string, messages: any[], useWebSearch: boolean) {
  const payload: any = {
    model: model,
    max_tokens: maxTokens,
    messages: [
      { role: "system", content: systemContext },
      ...messages
    ]
  };

  if (useWebSearch) {
    payload.plugins = [{ id: "web", max_results: 5 }];
  }

  return await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "NIC Nexus AI",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload)
  });
}
