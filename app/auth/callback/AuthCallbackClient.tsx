"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";

export default function AuthCallbackClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const finishOAuth = async () => {
      const code = searchParams.get("code");

      if (!code) {
        router.replace("/auth/login");
        return;
      }

      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        console.error(error);
        router.replace("/auth/login");
        return;
      }

      router.replace("/dashboard");
    };

    finishOAuth();
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center text-gray-600">
      Signing you in…
    </div>
  );
}
