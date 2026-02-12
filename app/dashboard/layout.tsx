"use client";

import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import { useAuth } from "../../providers/AuthProvider";

export default function DashboardLayout({ children }) {
  const { user, loading } = useAuth();

  if (loading && !user) {
    return (
      <div className="flex h-screen bg-gray-50">
        <div className="hidden md:flex w-54 border-r border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950" />
        <div className="flex flex-col flex-1 min-w-0">
          <div className="h-16 bg-white border-b border-gray-100" />
          <main className="flex-1 overflow-y-auto p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-6 w-48 bg-gray-200 rounded" />
              <div className="h-32 w-full bg-gray-200 rounded-xl" />
              <div className="h-32 w-full bg-gray-200 rounded-xl" />
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <DashboardSidebar />

      <div className="flex flex-col flex-1 min-w-0">
        <DashboardHeader />

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
