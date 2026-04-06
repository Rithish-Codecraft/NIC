import { ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background relative selection:bg-primary/20 py-24 px-4 md:px-8 max-w-4xl mx-auto">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none"></div>
      
      <div className="relative z-10 animate-fade-in space-y-8">
        <div className="flex items-center gap-4 border-b border-white/10 pb-8">
          <div className="w-16 h-16 rounded-3xl bg-primary/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white tracking-tight">Privacy & Data Policy</h1>
            <p className="text-muted-foreground font-medium mt-1">Last Updated: April 2, 2026</p>
          </div>
        </div>

        <div className="prose prose-invert prose-headings:font-bold prose-headings:text-white max-w-none text-muted-foreground space-y-6">
          <section className="bg-card/40 border border-white/5 rounded-[2rem] p-8">
            <h2>1. Information We Collect</h2>
            <p>
              NIC Nexus uniquely integrates with your Google Workspace to provide a highly tailored, automated innovation ecosystem. 
              By logging into our service via Google OAuth, we strictly capture and monitor the following Profile fields corresponding to Standard Identity Claims:
            </p>
            <ul className="list-disc pl-6 mt-4 space-y-2 text-white/80">
              <li><strong>sub:</strong> Universal unique database ID mapping your account permanently.</li>
              <li><strong>name:</strong> Display profile metrics shown locally inside your Dashboards.</li>
              <li><strong>picture:</strong> Associated visual avatars retrieved from Google.</li>
              <li><strong>email & hd:</strong> Associated verified emails natively synced for restricted roles.</li>
            </ul>
          </section>

          <section className="bg-card/40 border border-white/5 rounded-[2rem] p-8">
            <h2>2. Cloud APIs (Calendar & Drive Scopes)</h2>
            <p>
              Because NIC Nexus operates internally with a native RPA pipeline mapping resources efficiently, our authorization request demands specific Extended Scopes to sync effectively:
            </p>
            <ul className="list-disc pl-6 mt-4 space-y-2 text-white/80">
              <li><strong>Calendar Read:</strong> Grants our system access to schedule events alongside your general calendar dynamically.</li>
              <li><strong>Drive Meta Read:</strong> Enables the submission of Drive proofs and retrieval of meta files explicitly related to your domain portfolio scopes securely natively.</li>
            </ul>
            <p className="mt-4 text-xs font-semibold text-[#EAB308] p-4 bg-[#EAB308]/10 rounded-xl border border-[#EAB308]/20">
              Note: We do not alter, mass-download, or delete items within your Drive natively. External context is strictly passed into localized sandboxes for evaluation.
            </p>
          </section>

          <section className="bg-card/40 border border-white/5 rounded-[2rem] p-8">
            <h2>3. Absolute Audit Ledger Policies</h2>
            <p>
              In alignment with academic transparency, absolutely no actions within this application are ever completely purged.
              Deletions internally flag entities as inactive and safely stash immutable payloads deep within the internal Google Sheets Database (`AuditLogs` Matrix). All session endpoints are audited eternally.
            </p>
          </section>

          <div className="pt-8">
            <Link href="/">
              <button className="px-6 py-3 rounded-full bg-primary/20 text-primary font-bold text-sm tracking-wide hover:bg-primary/30 transition-all">
                &larr; Return to Application
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
