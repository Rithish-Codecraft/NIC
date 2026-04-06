// Server-side AI evaluation using OpenRouter

export interface EvaluationResult {
  score: number;
  feedback: string;
}

export async function evaluateSubmission(
  taskDescription: string,
  userSubmission: string
): Promise<EvaluationResult> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  
  if (!apiKey || apiKey === "demo-key") {
    // Fallback if no real key is provided during setup
    console.log("Using Mock AI Evaluation");
    return {
      score: Math.floor(Math.random() * 20) + 80, // Random score between 80-100
      feedback: "This is a mock AI response. Please ensure OPENROUTER_API_KEY is set in your environment variables for real evaluation. Great effort on your submission!"
    };
  }

  const prompt = `
    You are an expert technical evaluator for NIC Nexus, an Innovation Center OS.
    Evaluate the following student submission based on the task description.
    
    Task Description: ${taskDescription}
    Student Submission: ${userSubmission}
    
    Requirements:
    1. Score from 0 to 100 on how well they completed the task.
    2. Provide 2-3 sentences of constructive feedback.
    
    Your output MUST be strictly valid JSON in the following format, with no markdown wrappers:
    {
      "score": <number>,
      "feedback": "<string>"
    }
  `;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo", // You can configure this to preferred model (e.g. gpt-4o, claude-3, etc)
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      throw new Error(`OpenRouter error! status: ${response.status}`);
    }

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);
    
    return {
      score: result.score || 0,
      feedback: result.feedback || "AI evaluation failed to generate feedback."
    };
  } catch (error) {
    console.error("AI Evaluation error:", error);
    return {
      score: 50,
      feedback: "Error contacting AI evaluation service. Submission recorded for manual review."
    };
  }
}
