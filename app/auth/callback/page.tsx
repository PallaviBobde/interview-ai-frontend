import { Suspense } from "react";
import AuthCallbackClient from "./AuthCallbackClient";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-gray-500">Signing you in…</div>}>
      <AuthCallbackClient />
    </Suspense>
  );
}
