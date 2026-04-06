import { google } from "googleapis";
import * as dotenv from "dotenv";

// Load environment variables from .env.local
dotenv.config({ path: ".env.local" });

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];
const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;

async function getAuthClient() {
  const credentialsBase64 = process.env.GOOGLE_SERVICE_ACCOUNT_BASE64;
  if (!credentialsBase64) {
    throw new Error("Missing GOOGLE_SERVICE_ACCOUNT_BASE64 in .env.local");
  }
  const defaultCredentials = JSON.parse(Buffer.from(credentialsBase64, 'base64').toString('utf8'));
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: defaultCredentials.client_email,
      private_key: defaultCredentials.private_key,
    },
    scopes: SCOPES,
  });
}

const schemas = [
  {
    range: "Users!A1:X1",
    values: [["ID", "Email", "Name", "Role", "Phone", "SocialMedia", "Address", "GeoCoords", "AuthData", "IsActive", "Domain", "LastLogin", "CreatedAt", "Department", "Year", "RegisterNumber", "Gender", "DOB", "Skills", "Experiences", "ExtraCurricular", "Hackathons", "Projects", "SpecializedDomain"]]
  },
  {
    range: "ProgressLogs!A1:L1",
    values: [["LogID", "UserID", "TaskID", "Type", "DescriptionSnippet", "SubmissionContent", "ReviewerFeedback", "Status", "AIEvaluationData", "IsActive", "CreatedAt", "UpdatedAt"]]
  },
  {
    range: "PointsLedger!A1:H1",
    values: [["LedgerID", "UserID", "TaskID", "TransactionType", "Points", "Issuer", "Memo", "CreatedAt"]]
  },
  {
    range: "AuditLogs!A1:H1",
    values: [["LogID", "ActorID", "Action", "TableName", "RecordID", "OldValue", "NewValue", "Timestamp"]]
  },
  {
    range: "InteractionLogs!A1:E1",
    values: [["LogID", "UserID", "Prompt", "Response", "Timestamp"]]
  },
  {
    range: "Tasks!A1:F1",
    values: [["TaskID", "Title", "Description", "Points", "DueDate", "IsActive"]]
  }
];

async function initializeDatabase() {
  if (!spreadsheetId) throw new Error("Missing GOOGLE_SPREADSHEET_ID");
  
  const auth = await getAuthClient();
  const sheets = google.sheets({ version: "v4", auth });

  console.log("Connected to Google Sheets via Service Account.");

  // 1. Fetch metadata to check existing sheets
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existingTitles = meta.data.sheets?.map(s => s.properties?.title) || [];
  console.log("Existing Sheets in Workbook:", existingTitles.join(", "));

  // 2. Identify missing sheets and create them
  const requiredTitles = ["Users", "ProgressLogs", "PointsLedger", "AuditLogs", "InteractionLogs", "Tasks"];
  const addSheetRequests = requiredTitles
    .filter(title => !existingTitles.includes(title))
    .map(title => ({
      addSheet: { properties: { title } }
    }));

  if (addSheetRequests.length > 0) {
    console.log(`Creating ${addSheetRequests.length} missing sheet tabs...`);
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: addSheetRequests },
    });
    console.log("Missing tabs created successfully.");
  } else {
    console.log("All required tabs already exist!");
  }

  // 3. Format the tables
  console.log("Injecting Headers...");
  for (const schema of schemas) {
    try {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: schema.range,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: schema.values },
      });
      console.log(`✅ Formatted headers for [${schema.range}]`);
    } catch (e: any) {
      console.error(`❌ Failed to format headers for [${schema.range}]. Error: ${e.message}`);
    }
  }

  console.log("Database perfectly initialized and configured autonomously!");
}

initializeDatabase().catch(console.error);
