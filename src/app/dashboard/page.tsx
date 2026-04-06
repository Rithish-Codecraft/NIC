"use client";

import { useUserStore } from "@/lib/store";
import AdminDashboard from "@/components/dashboards/AdminDashboard";
import StudentDashboard from "@/components/dashboards/StudentDashboard";

export default function DashboardPage() {
  const { profile } = useUserStore();
  
  // Example dummy role assignment since we don't have DB fetch yet.
  // We'll mimic the logged in user as 'admin' if they don't have a profile yet (for testing UI).
  const isStudent = profile?.roleId?.includes("student");

  return (
    <div className="animate-fade-in pb-12">
      {isStudent ? <StudentDashboard /> : <AdminDashboard />}
    </div>
  );
}
