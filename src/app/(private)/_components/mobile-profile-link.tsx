'use client';

import Link from 'next/link';
import { User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/context/current-user';

export function MobileProfileLink() {
  const { currentUser } = useCurrentUser();

  return (
    <Button asChild size="icon-sm" variant="ghost">
      <Link
        prefetch={false}
        aria-label="Profile"
        href={`/${currentUser?.username || currentUser?.id}`}
      >
        <User />
      </Link>
    </Button>
  );
}
