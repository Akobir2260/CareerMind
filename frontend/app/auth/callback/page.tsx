'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '../../../lib/store';
import api from '../../../lib/api';

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const code = searchParams.get('code');
    if (!code) { router.replace('/auth/login'); return; }

    api.post('/auth/oauth/exchange', { code })
      .then(({ data }) => {
        // Fetch full user profile after getting token
        return api.get('/users/me', {
          headers: { Authorization: `Bearer ${data.accessToken}` },
        }).then(({ data: user }) => {
          setAuth(user, data.accessToken);
          router.replace('/dashboard');
        });
      })
      .catch(() => router.replace('/auth/login?error=oauth_failed'));
  }, [searchParams, router, setAuth]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F0F1A] via-[#1a0a2e] to-[#0F0F1A] flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 rounded-full border-2 border-purple-400/30 border-t-purple-400 animate-spin mx-auto mb-4" />
        <p className="text-gray-400 text-sm">Kirish amalga oshirilmoqda...</p>
      </div>
    </div>
  );
}

export default function CallbackPage() {
  return (
    <Suspense>
      <CallbackHandler />
    </Suspense>
  );
}
