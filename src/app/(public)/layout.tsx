'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { getAccessToken } from '@/lib/auth/token-storage';

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    if (getAccessToken()) {
      router.replace('/');
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsCheckingAuth(false); // Auth is stored in browser-only storage, so this effect completes client initialization.
  }, [router]);

  if (isCheckingAuth) return null;

  return (
    <div className="flex h-dvh">
      <div className="bg-primary hidden lg:block lg:w-1/3">
        <div className="flex h-full flex-col items-center justify-center p-12 text-center">
          <div className="space-y-6">
            <div className="text-primary-foreground mx-auto flex size-12 items-center justify-center rounded-xl border border-current/30 text-2xl font-semibold">
              M
            </div>
            <div className="space-y-2">
              <h1 className="text-primary-foreground text-5xl font-light">Mimkat</h1>
              <p className="text-primary-foreground/80 text-xl">Welcome to your account</p>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-background flex w-full items-center justify-center p-6 lg:w-2/3">
        <div className="max-h-dvh w-full overflow-y-auto py-6">{children}</div>
      </div>
    </div>
  );
}
