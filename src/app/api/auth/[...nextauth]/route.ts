import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { SheetDB } from "@/lib/googleSheets";

const NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || Math.random().toString(36).substring(2);

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: "openid email profile https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/drive.file",
          prompt: "consent",
        }
      }
    }),
  ],
  secret: NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user, account, profile }: any) {
      try {
        if (!user.email || !user.id) return true;

        const now = new Date().toISOString();
        // Extract email domain (e.g. "student@nic.ac.in" → "nic.ac.in")
        const domain = user.email.includes("@") ? user.email.split("@")[1] : "unknown";

        // Build AuthData capturing everything from the OAuth token
        const authData = JSON.stringify({
          provider: account?.provider,
          providerAccountId: account?.providerAccountId,
          picture: user.image || profile?.picture || "",
          locale: (profile as any)?.locale || "en",
          email_verified: (profile as any)?.email_verified ?? true,
        });

        const existingUsers = await SheetDB.findByColumn("Users!A:M", 0, user.id);

        if (existingUsers.length === 0) {
          // First-time sign-in — create full row
          // Columns: ID, Email, Name, Role, Phone, SocialMedia, Address, GeoCoords, AuthData, IsActive, Domain, LastLogin, CreatedAt
          await SheetDB.appendRow("Users!A:M", [[
            user.id,
            user.email,
            user.name || profile?.name || "Unknown",
            "student",           // Phone — filled later via ProfileManager
            "Not Provided",
            "Not Provided",      // SocialMedia
            "Not Provided",      // Address
            "Not Provided",      // GeoCoords — filled on location sync
            authData,
            "TRUE",
            domain,              // Domain extracted from email
            now,                 // LastLogin
            now,                 // CreatedAt
          ]]);

          await SheetDB.logAudit(user.id, "SIGN_UP", "Users", user.id, "NEW_USER", "REGISTERED");
        } else {
          // Returning user — update LastLogin (column L = index 11, sheet row = index + 1)
          const rows = await SheetDB.getRows("Users!A:M");
          const rowIndex = rows.findIndex(r => r[0] === user.id);
          if (rowIndex !== -1) {
            const sheetRow = rowIndex + 1;
            // Update AuthData (col I=9→sheet col I) and LastLogin (col L=12→sheet col L)
            await SheetDB.updateRow(`Users!I${sheetRow}:L${sheetRow}`, [[
              authData,
              "TRUE",
              domain,
              now, // LastLogin
            ]]);
          }
          await SheetDB.logAudit(user.id, "SIGN_IN", "Users", user.id, "RETURNING_USER", now);
        }
      } catch (error) {
        console.error("NextAuth Google Sheets Binding Error:", error);
      }
      return true;
    },
    async jwt({ token, account, profile }: any) {
      if (account) {
        token.accessToken = account.access_token;
      }
      // Persist picture from Google profile into token
      if (profile?.picture) {
        token.picture = profile.picture;
      }
      return token;
    },
    async session({ session, token }: any) {
      session.accessToken = token.accessToken;
      if (session.user) {
        (session.user as any).uid = token.sub;
        // Ensure full-res profile photo is passed to client
        if (token.picture) {
          session.user.image = token.picture;
        }
      }
      return session;
    }
  }
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
