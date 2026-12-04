'use client';

import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Bell, BellOff, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import {
  revokeFcmToken,
  registerFcmToken,
  listNotifications,
  markNotificationRead,
} from '@/services/notifications';
import { Button } from '@/components/ui/button';
import {
  removePushToken,
  isPushConfigured,
  requestPushToken,
  getExistingPushToken,
} from '@/lib/notifications/firebase-messaging';
import { Card, CardTitle, CardHeader, CardContent, CardDescription } from '@/components/ui/card';

const PUSH_DISABLED_KEY = 'mimkat-client-push-disabled';

export function NotificationCenter() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [isPushUpdating, setIsPushUpdating] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  const configured = isPushConfigured();

  const notificationsQuery = useQuery({
    queryKey: ['notifications', page],
    queryFn: () => listNotifications({ page, limit: 10 }),
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onError: (error) => toast.error(error.message),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (!configured || Notification.permission !== 'granted') return;
    try {
      if (window.localStorage.getItem(PUSH_DISABLED_KEY) === 'true') return;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not read push preference');
      return;
    }

    let active = true;
    getExistingPushToken()
      .then(async (token) => {
        if (!token) return;
        await registerFcmToken({
          token,
          platform: 'WEB',
          deviceType: 'web',
          deviceName: navigator.userAgent.slice(0, 100),
          userAgent: navigator.userAgent.slice(0, 1024),
        });
        window.localStorage.removeItem(PUSH_DISABLED_KEY);
        if (active) setPushEnabled(true);
      })
      .catch((error: Error) => {
        if (active) toast.error(error.message);
      });

    return () => {
      active = false;
    };
  }, [configured]);

  const enablePush = async () => {
    setIsPushUpdating(true);
    try {
      const token = await requestPushToken();
      await registerFcmToken({
        token,
        platform: 'WEB',
        deviceType: 'web',
        deviceName: navigator.userAgent.slice(0, 100),
        userAgent: navigator.userAgent.slice(0, 1024),
      });
      window.localStorage.removeItem(PUSH_DISABLED_KEY);
      setPushEnabled(true);
      setPermission(Notification.permission);
      toast.success('Push notifications enabled');
    } catch (error) {
      if ('Notification' in window) setPermission(Notification.permission);
      toast.error(error instanceof Error ? error.message : 'Could not enable push notifications');
    } finally {
      setIsPushUpdating(false);
    }
  };

  const disablePush = async () => {
    setIsPushUpdating(true);
    try {
      const token = await getExistingPushToken();
      if (token) await revokeFcmToken({ token });
      window.localStorage.setItem(PUSH_DISABLED_KEY, 'true');
      setPushEnabled(false);
      if (token) await removePushToken();
      toast.success('Push notifications disabled');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not disable push notifications');
    } finally {
      setIsPushUpdating(false);
    }
  };

  const pageData = notificationsQuery.data;

  return (
    <main className="@container/main flex w-full flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        <p className="text-muted-foreground text-sm">
          Review your notifications and manage push delivery for this browser.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Push notifications</CardTitle>
          <CardDescription>
            Notifications work in this browser and in an installed Mimkat PWA.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-3">
          {!configured && (
            <p className="text-muted-foreground text-sm">
              Firebase web push is not configured for this application.
            </p>
          )}
          {permission === 'denied' && (
            <p className="text-muted-foreground text-sm">
              Notifications are blocked in browser settings. Allow them there before enabling push.
            </p>
          )}
          <Button
            type="button"
            variant={pushEnabled ? 'outline' : 'default'}
            onClick={() => void (pushEnabled ? disablePush() : enablePush())}
            disabled={isPushUpdating || !configured || permission === 'denied'}
          >
            {isPushUpdating ? (
              <Loader2 className="animate-spin" />
            ) : pushEnabled ? (
              <BellOff />
            ) : (
              <Bell />
            )}
            {isPushUpdating
              ? pushEnabled
                ? 'Disabling push...'
                : 'Enabling push...'
              : pushEnabled
                ? 'Disable push'
                : 'Enable push'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your inbox</CardTitle>
          <CardDescription>Notifications sent to your Mimkat account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {notificationsQuery.isPending && (
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <Loader2 className="size-4 animate-spin" /> Loading notifications
            </div>
          )}
          {notificationsQuery.isError && (
            <p role="alert" className="text-destructive text-sm">
              {notificationsQuery.error.message}
            </p>
          )}
          {pageData?.items.length === 0 && (
            <p className="text-muted-foreground text-sm">You have no notifications yet.</p>
          )}
          {pageData?.items.map((notification) => (
            <button
              key={notification.id}
              type="button"
              className="hover:bg-muted/50 w-full rounded-md border p-4 text-left"
              onClick={() => {
                if (!notification.readAt)
                  markReadMutation.mutate({ notificationId: notification.id });
                if (notification.url) router.push(notification.url);
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-medium">{notification.title}</span>
                {!notification.readAt && (
                  <span
                    className="bg-primary mt-1 size-2 shrink-0 rounded-full"
                    aria-label="Unread"
                  />
                )}
              </div>
              {notification.body && (
                <p className="text-muted-foreground mt-1 text-sm">{notification.body}</p>
              )}
              <time className="text-muted-foreground mt-2 block text-xs">
                {new Date(notification.createdAt).toLocaleString()}
              </time>
            </button>
          ))}
          {pageData && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm">
                Page {pageData.meta.page} of {pageData.meta.totalPages || 1}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!pageData.meta.hasPreviousPage}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!pageData.meta.hasNextPage}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
