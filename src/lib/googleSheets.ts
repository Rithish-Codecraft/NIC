import { google } from "googleapis";

// This is a server-side only utility.
// Ensure NEXT_PUBLIC prefix is NOT used for sensitive credentials.

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

export const getGoogleSheetsClient = async () => {
  const credentialsBase64 = process.env.GOOGLE_SERVICE_ACCOUNT_BASE64;
  
  let auth;
  if (credentialsBase64) {
    const defaultCredentials = JSON.parse(Buffer.from(credentialsBase64, 'base64').toString('utf8'));
    auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: defaultCredentials.client_email,
        private_key: defaultCredentials.private_key,
      },
      scopes: SCOPES,
    });
  } else {
    // Fallback for development without credentials
    auth = new google.auth.GoogleAuth({
      scopes: SCOPES,
    });
  }

  const sheets = google.sheets({ version: "v4", auth });
  return sheets;
};

// Helper for caching and batch fetches
export class SheetDB {
  static spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;

  static async getRows(range: string) {
    if (!this.spreadsheetId) return [];
    try {
      const sheets = await getGoogleSheetsClient();
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range,
      });
      return response.data.values || [];
    } catch (e) {
      console.error("Sheets GET Error:", e);
      return [];
    }
  }

  static async appendRow(range: string, values: any[][]) {
    if (!this.spreadsheetId) return;
    try {
      const sheets = await getGoogleSheetsClient();
      await sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range,
        valueInputOption: "USER_ENTERED",
        requestBody: { values },
      });
    } catch (e) {
      console.error("Sheets APPEND Error:", e);
    }
  }

  static async updateRow(range: string, values: any[][]) {
    if (!this.spreadsheetId) return;
    try {
      const sheets = await getGoogleSheetsClient();
      await sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range,
        valueInputOption: "USER_ENTERED",
        requestBody: { values },
      });
    } catch (e) {
      console.error("Sheets UPDATE Error:", e);
    }
  }

  // Soft Delete implementation ensuring eternal history
  static async softDeleteRow(sheetName: string, rowNumber: number, activeColLetter: string, actorId: string, recordId: string) {
    if (!this.spreadsheetId) return;
    // 1. Mark as Inactive (Soft Delete - Removes from UI)
    await this.updateRow(`${sheetName}!${activeColLetter}${rowNumber}`, [["FALSE"]]);
    
    // 2. Append to AuditLogs safely preserving history independently
    await this.logAudit(actorId, "SOFT_DELETE", sheetName, recordId, "TRUE", "FALSE");
  }

    // Full history audit logger to track EVERY modification payload permanently
  static async logAudit(actorId: string, action: string, tableName: string, recordId: string, oldValue: string, newValue: string) {
    const logId = `AUD-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    await this.appendRow("AuditLogs!A:H", [[
      logId, 
      actorId, 
      action, 
      tableName, 
      recordId, 
      oldValue, 
      newValue, 
      new Date().toISOString()
    ]]);
  }

  // Find rows where a specific column matches a value (0-indexed column)
  static async findByColumn(range: string, columnIndex: number, value: string): Promise<any[][]> {
    const rows = await this.getRows(range);
    if (!rows || rows.length === 0) return [];
    
    // Header might be row 0, but we just filter everything matching
    return rows.filter(row => row.length > columnIndex && row[columnIndex] === value);
  }

  // Aggregate sums of a numeric column where a filter column matches a value
  static async aggregateSum(range: string, filterColumnIndex: number, filterValue: string, sumColumnIndex: number): Promise<number> {
    const matches = await this.findByColumn(range, filterColumnIndex, filterValue);
    let total = 0;
    for (const row of matches) {
      if (row.length > sumColumnIndex) {
        const val = parseFloat(row[sumColumnIndex]);
        if (!isNaN(val)) total += val;
      }
    }
    return total;
  }
} 
