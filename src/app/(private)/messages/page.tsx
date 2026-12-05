'use client';

import { useCurrentUser } from '@/context/current-user';
import { ChatWorkspace } from '@/components/chat/chat-workspace';

export default function MessagePage() {
  const { currentUser } = useCurrentUser();
  if (!currentUser) return null;

  const canManageGroups = currentUser.roles.some(({ name }) =>
    ['admin', 'system-admin'].includes(name),
  );

  return <ChatWorkspace currentUserId={currentUser.id} canManageGroups={canManageGroups} />;
}
