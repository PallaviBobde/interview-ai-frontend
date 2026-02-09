import { Suspense } from "react";
import SignupClient from "./SignupClient";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-gray-500">Loading signup…</div>}>
      <SignupClient />
    </Suspense>
  );
}
