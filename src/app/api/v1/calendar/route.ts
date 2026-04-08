import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { google } from 'googleapis';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions as any) as any;
    if (!session?.user || !session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized or missing Google Access Token" }, { status: 401 });
    }

    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: session.accessToken });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    
    // Fetch upcoming 10 events
    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: new Date().toISOString(),
      maxResults: 10,
      singleEvents: true,
      orderBy: 'startTime',
    });

    return NextResponse.json({ success: true, events: response.data.items });
  } catch (error: any) {
    console.error("Calendar API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
