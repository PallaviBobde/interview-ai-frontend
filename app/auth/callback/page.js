'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter, useSearchParams } from 'next/navigation';

export default function AuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    async function finishOAuth() {
      const code = searchParams.get('code');

      if (!code) {
        router.replace('/auth/login');
        return;
      }

      // 🔥 THIS IS THE MISSING STEP
      const { data, error } =
        await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        console.error(error);
        router.replace('/auth/login');
        return;
      }

      // session is NOW guaranteed
      router.replace('/dashboard');
    }

    finishOAuth();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center text-gray-600">
      Signing you in…
    </div>
  );
}
