import { Suspense } from "react";
import LoginClient from "./LoginClient";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-gray-500">Loading login…</div>}>
      <LoginClient />
    </Suspense>
  );
}
