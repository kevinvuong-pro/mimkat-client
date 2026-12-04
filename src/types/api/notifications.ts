import type { PaginatedData, SuccessResponse } from './api-response';

type PushPlatform = 'WEB' | 'IOS' | 'ANDROID';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  createdAt: string;
  url: string | null;
  body: string | null;
  readAt: string | null;
  metadata: Record<string, unknown> | null;
}

// Requests
interface RevokeFcmTokenRequest {
  token: string;
}

interface RegisterFcmTokenRequest {
  token: string;
  userAgent?: string;
  deviceName?: string;
  deviceType?: string;
  platform: PushPlatform;
}

interface ListNotificationsRequest {
  page: number;
  limit: number;
}

interface MarkNotificationReadRequest {
  notificationId: string;
}

// Responses
type RevokeFcmTokenResponse = SuccessResponse<{ revoked: boolean }>;
type RegisterFcmTokenResponse = SuccessResponse<{
  id: string;
  createdAt: string;
  platform: PushPlatform;
}>;
type ListNotificationsResponse = SuccessResponse<PaginatedData<NotificationItem>>;
type MarkNotificationReadResponse = SuccessResponse<{ id: string; read: boolean }>;

export type {
  PushPlatform,
  NotificationItem,

  // Requests
  RevokeFcmTokenRequest,
  RegisterFcmTokenRequest,
  ListNotificationsRequest,
  MarkNotificationReadRequest,

  // Responses
  RevokeFcmTokenResponse,
  RegisterFcmTokenResponse,
  ListNotificationsResponse,
  MarkNotificationReadResponse,
};
