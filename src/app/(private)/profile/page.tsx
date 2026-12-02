'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { useCurrentUser } from '@/context/current-user';

export default function ProfilePage() {
  const router = useRouter();
  const { currentUser } = useCurrentUser();

  useEffect(() => {
    if (!currentUser) return;
    router.replace(`/${currentUser.username || currentUser.id}`);
  }, [currentUser, router]);

  return null;
}
