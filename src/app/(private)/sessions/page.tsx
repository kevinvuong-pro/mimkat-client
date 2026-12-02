'use client';

import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useRef, useState, useEffect } from 'react';
import { useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { LogOut, MapPin, Tablet, Loader2, Monitor, Smartphone, CalendarDays } from 'lucide-react';

import {
  Card,
  CardTitle,
  CardAction,
  CardHeader,
  CardContent,
  CardDescription,
} from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogTitle,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog';
import { useI18n } from '@/context/i18n';
import { Session } from '@/types/session';
import { Button } from '@/components/ui/button';
import { getSessions } from '@/services/sessions';
import { Skeleton } from '@/components/ui/skeleton';
import { logoutDevice, logoutAllDevices } from '@/services/users';
import { formatDate as formatLocaleDate } from '@/lib/formatting/formatters';
import { SessionLocationMap } from '@/components/session-location/session-location-map';

export default function SessionsPage() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();

  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [issDialogOpen, setIsDialogOpen] = useState({ all: false, single: false });

  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryFn: ({ pageParam }) => getSessions({ limit: 10, page: pageParam }),
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
    queryKey: ['getSessions'],
    initialPageParam: 1,
  });

  const totalSessions = data?.pages[0]?.meta.total ?? 0;
  const sessions = data?.pages.flatMap((page) => page.items) ?? [];

  useEffect(() => {
    const loadMore = loadMoreRef.current;

    if (!loadMore || !hasNextPage) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: '0px 0px 120px 0px' },
    );

    observer.observe(loadMore);

    return () => observer.disconnect();
  }, [hasNextPage, fetchNextPage, isFetchingNextPage]);

  const { mutate: logoutDeviceMutation, isPending: isLogoutDevicePending } = useMutation({
    onError: (error) => toast.error(error.message),
    onSuccess: () => {
      setSelectedSessionId('');
      toast.success(t.sessions.logoutSuccess);
      setIsDialogOpen((prev) => ({ ...prev, single: false }));

      queryClient.invalidateQueries({ queryKey: ['getSessions'] });
    },
    mutationFn: (sessionId: string) => logoutDevice({ tokenId: sessionId }),
  });

  const { mutate: logoutAllDevicesMutation, isPending: isLogoutAllDevicesPending } = useMutation({
    mutationFn: logoutAllDevices,
    onError: (error) => toast.error(error.message),
    onSuccess: () => {
      toast.success(t.sessions.logoutAllSuccess);
      setIsDialogOpen((prev) => ({ ...prev, all: false }));

      setTimeout(() => router.push('/login'), 3000);
    },
  });

  const openLogoutDialog = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setIsDialogOpen((prev) => ({ ...prev, single: true }));
  };

  const getDeviceIcon = (deviceType: string) => {
    const type = deviceType.toLowerCase();

    if (type.includes('mobile') || type.includes('phone')) {
      return <Smartphone className="h-5 w-5" />;
    }

    if (type.includes('tablet')) {
      return <Tablet className="h-5 w-5" />;
    }

    return <Monitor className="h-5 w-5" />;
  };

  const formatDate = (dateString: string) => {
    return formatLocaleDate(dateString, locale);
  };

  if (isLoading) {
    return (
      <Card className="max-w-full min-w-0 pb-3">
        <CardHeader>
          <CardTitle>{t.sessions.title}</CardTitle>
          <CardDescription>{t.sessions.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 rounded-md border p-4">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <main className="@container/main flex w-full max-w-full min-w-0 flex-col gap-6">
        <Card className="max-w-full min-w-0">
          <CardHeader className="px-4 sm:px-6">
            <CardTitle>{t.sessions.title}</CardTitle>
            <CardDescription>{t.sessions.description}</CardDescription>
            {totalSessions > 1 && (
              <CardAction>
                <Button
                  variant="destructive"
                  size="sm"
                  aria-label={t.sessions.logoutAll}
                  onClick={() => setIsDialogOpen((prev) => ({ ...prev, all: true }))}
                >
                  <LogOut />
                  <span className="hidden sm:inline">{t.sessions.logoutAll}</span>
                </Button>
              </CardAction>
            )}
          </CardHeader>
          <CardContent className="max-w-full min-w-0 px-4 sm:px-6">
            <div className="w-full">
              <div className="space-y-3">
                {sessions.map((session: Session) => (
                  <article
                    key={session.id}
                    className={`min-w-0 rounded-xl border p-4 transition-colors sm:p-5 ${
                      session.isCurrent
                        ? 'border-primary/50 bg-primary/[0.03]'
                        : 'bg-card hover:bg-muted/30'
                    }`}
                  >
                    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,3.5fr)_minmax(0,1fr)] lg:items-center">
                      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                        <div className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded-xl sm:size-12">
                          {getDeviceIcon(session.deviceType)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <h3 className="min-w-0 text-sm font-semibold break-words sm:text-base">
                              {session.deviceName}
                            </h3>
                          </div>
                          <div className="text-muted-foreground mt-1 flex min-w-0 flex-wrap items-center gap-x-2 text-xs">
                            <span>{session.deviceType}</span>
                            <span aria-hidden="true" className="text-border">
                              |
                            </span>
                            <span className="break-all">{session.ipAddress}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid min-w-0 gap-3 border-t pt-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:border-0 lg:pt-0">
                        <div className="min-w-0">
                          <p className="text-muted-foreground flex items-center gap-2.5 text-xs">
                            <MapPin className="size-4 shrink-0" />
                            {t.sessions.location}
                          </p>
                          <div className="mt-1 min-w-0 text-sm font-medium break-words">
                            <SessionLocationMap session={session} />
                          </div>
                        </div>
                        <div className="min-w-0">
                          <p className="text-muted-foreground flex items-center gap-2.5 text-xs">
                            <CalendarDays className="size-4 shrink-0" />
                            {t.sessions.createdAt}
                          </p>
                          <p className="mt-1 text-sm font-medium break-words">
                            {formatDate(session.createdAt)}
                          </p>
                        </div>
                      </div>

                      {session.isCurrent ? (
                        <span className="bg-primary/10 text-primary inline-flex min-h-9 w-fit shrink-0 items-center justify-self-end rounded-md px-3 text-xs font-medium">
                          {t.sessions.currentDevice}
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={t.sessions.logoutDevice}
                          title={t.sessions.logoutDevice}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive w-fit justify-self-end"
                          onClick={() => openLogoutDialog(session.id)}
                        >
                          <LogOut className="size-4" />
                          <span>{t.sessions.logoutDevice}</span>
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
                <div ref={loadMoreRef} className="flex h-2 items-center justify-center">
                  {isFetchingNextPage && <Loader2 className="text-primary h-5 w-5 animate-spin" />}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <AlertDialog
        open={issDialogOpen.single}
        onOpenChange={(open) => setIsDialogOpen((prev) => ({ ...prev, single: open }))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">
              {t.sessions.logoutDeviceConfirmTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t.sessions.logoutDeviceConfirmDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.sessions.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (selectedSessionId) {
                  logoutDeviceMutation(selectedSessionId);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLogoutDevicePending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                t.sessions.confirm
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={issDialogOpen.all}
        onOpenChange={(open) => setIsDialogOpen((prev) => ({ ...prev, all: open }))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">
              {t.sessions.logoutAllConfirmTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t.sessions.logoutAllConfirmDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.sessions.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={logoutAllDevicesMutation}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLogoutAllDevicesPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                t.sessions.confirm
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
