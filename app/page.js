import { Suspense } from "react";
import LandingClient from "./LandingClient";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-gray-500">Loading…</div>}>
      <LandingClient />
    </Suspense>
  );
}
