'use client';

import { useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const router = useRouter();

  useEffect(() => {
    async function init() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return router.push('/auth/login');

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.session.user.id)
        .single();

      router.push(`/dashboard/${profile.role}`);
    }

    init();
  }, [router]);

  return <p className="p-6">Redirecting...</p>;
}
