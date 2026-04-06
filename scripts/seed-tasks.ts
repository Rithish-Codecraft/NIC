import { SheetDB } from "../src/lib/googleSheets";

async function populateTasks() {
  const defaultTasks = [
    ["TSK-001", "Baseline Genesis", "Complete your Nexus profile with academic and portfolio details to establish your neural node.", "50", "2026-12-31", "TRUE"],
    ["TSK-002", "Skill Audit", "Certify at least 3 core technical skills in your specialized domain for validation.", "100", "2026-12-31", "TRUE"],
    ["TSK-003", "Project Alpha", "Initialize and submit a repository link for a research or software artifact.", "250", "2026-12-31", "TRUE"]
  ];

  console.log("Injecting 3 starter missions into Tasks sheet...");
  await SheetDB.appendRow("Tasks!A:F", defaultTasks);
  console.log("Tasks initialized.");
}

populateTasks().catch(console.error);
