/**
 * NIC Nexus - Google Sheets DB Health Check Script
 * Run locally: npx ts-node --project tsconfig.json scripts/check-db.ts
 * Or via: npx tsx scripts/check-db.ts
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { google } from "googleapis";

const SPREADSHEET_ID = process.env.GOOGLE_SPREADSHEET_ID;
const B64 = process.env.GOOGLE_SERVICE_ACCOUNT_BASE64;

const REQUIRED_TABS = ["Users", "ProgressLogs", "PointsLedger", "AuditLogs", "InteractionLogs", "Tasks"];

async function main() {
  console.log("\n=== NIC Nexus DB Health Check ===\n");

  // 1. Env Check
  if (!B64) { console.error("❌  GOOGLE_SERVICE_ACCOUNT_BASE64 is MISSING in .env.local"); process.exit(1); }
  if (!SPREADSHEET_ID) { console.error("❌  GOOGLE_SPREADSHEET_ID is MISSING in .env.local"); process.exit(1); }
  console.log("✅  Env vars present");
  console.log(`    SPREADSHEET_ID = ${SPREADSHEET_ID}`);

  // 2. Decode service account
  let creds: any;
  try {
    creds = JSON.parse(Buffer.from(B64, "base64").toString("utf8"));
    console.log(`✅  Service account decoded: ${creds.client_email}`);
  } catch (e) {
    console.error("❌  Failed to decode GOOGLE_SERVICE_ACCOUNT_BASE64. Invalid base64 or JSON.");
    process.exit(1);
  }

  // 3. Auth
  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: creds.client_email, private_key: creds.private_key },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const sheets = google.sheets({ version: "v4", auth });
  console.log("✅  Google Auth client initialized\n");

  // 4. Fetch sheet metadata to check tab existence
  let meta: any;
  try {
    meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
    console.log(`✅  Connected to spreadsheet: "${meta.data.properties?.title}"`);
  } catch (e: any) {
    console.error("❌  FAILED to connect to spreadsheet.");
    console.error("    Error:", e.message);
    console.error("    → Make sure the service account email above has EDITOR access to the sheet.");
    process.exit(1);
  }

  const existingTabs = (meta.data.sheets || []).map((s: any) => s.properties?.title);
  console.log(`\n    Tabs found (${existingTabs.length}): ${existingTabs.join(", ")}\n`);

  // 5. Check each required tab
  let allOk = true;
  for (const tab of REQUIRED_TABS) {
    if (existingTabs.includes(tab)) {
      // Try to read first row
      try {
        const res = await sheets.spreadsheets.values.get({
          spreadsheetId: SPREADSHEET_ID!,
          range: `${tab}!A1:Z1`,
        });
        const headers = res.data.values?.[0] || [];
        console.log(`✅  ${tab.padEnd(18)} → ${headers.length} header columns: [${headers.join(", ")}]`);
      } catch (e: any) {
        console.log(`⚠️  ${tab.padEnd(18)} → exists but read failed: ${e.message}`);
        allOk = false;
      }
    } else {
      console.log(`❌  ${tab.padEnd(18)} → TAB MISSING`);
      allOk = false;
    }
  }

  // 6. Write diagnostic row to AuditLogs
  console.log("\n--- Testing write access (appending to AuditLogs) ---");
  try {
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID!,
      range: "AuditLogs!A:H",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[
          `AUD-HEALTHCHECK`,
          "SYSTEM",
          "DB_HEALTH_CHECK",
          "AuditLogs",
          "N/A",
          "N/A",
          "PASS",
          new Date().toISOString()
        ]]
      }
    });
    console.log("✅  Write test to AuditLogs PASSED");
  } catch (e: any) {
    console.error("❌  Write test FAILED:", e.message);
    allOk = false;
  }

  // 7. Summary
  console.log("\n=================================");
  if (allOk) {
    console.log("🟢  ALL CHECKS PASSED — DB is healthy and connected!\n");
  } else {
    console.log("🔴  SOME CHECKS FAILED — see issues above.\n");
  }
}

main().catch(console.error);
