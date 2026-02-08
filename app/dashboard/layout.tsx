"use client";

import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import { useAuth } from "../../providers/AuthProvider";
import Loader from "../components/common/Loader";

export default function DashboardLayout({ children }) {
  const { user } = useAuth();

  if (!user) {
    return <Loader fullScreen text="Loading..." />;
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
