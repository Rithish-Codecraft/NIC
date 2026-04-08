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

    const drive = google.drive({ version: 'v3', auth: oauth2Client });
    
    // Fetch last 10 modified files the user has access to
    const response = await drive.files.list({
      pageSize: 10,
      fields: 'files(id, name, mimeType, modifiedTime, webViewLink, iconLink)',
      orderBy: 'modifiedTime desc'
    });

    return NextResponse.json({ success: true, files: response.data.files });
  } catch (error: any) {
    console.error("Drive API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions as any) as any;
    if (!session?.user || !session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: session.accessToken });
    const drive = google.drive({ version: 'v3', auth: oauth2Client });

    // Node.js robust chunking for ArrayBuffer to Stream proxy
    const buffer = Buffer.from(await file.arrayBuffer());
    
    // We import 'stream' safely here to construct a readable buffer native to Node
    const stream = require('stream');
    const bufferStream = new stream.PassThrough();
    bufferStream.end(buffer);

    const driveRes = await drive.files.create({
      requestBody: {
        name: `NIC_Upload_${Date.now()}_${file.name}`,
        mimeType: file.type || 'application/octet-stream',
      },
      media: {
        mimeType: file.type || 'application/octet-stream',
        body: bufferStream,
      },
      fields: 'id, webViewLink'
    });

    return NextResponse.json({ success: true, webViewLink: driveRes.data.webViewLink, id: driveRes.data.id });
  } catch (error: any) {
    console.error("Drive Upload Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
