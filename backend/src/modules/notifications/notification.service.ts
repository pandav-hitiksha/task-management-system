import type { NotificationType } from '../../constants/enums.js';
import {
  NotificationModel,
  type INotification,
} from '../../models/notification.model.js';
import { UserModel } from '../../models/user.model.js';
import { SocketEvent } from '../../realtime/events.js';
import { emitToUser } from '../../realtime/socket.js';
import { AppError } from '../../utils/AppError.js';

export interface NotificationActorSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  boardId: string | null;
  taskId: string | null;
  actor: NotificationActorSummary | null;
  readAt: string | null;
  createdAt: string;
}

async function hydrateActors(
  actorIds: (string | null | undefined)[],
): Promise<Map<string, NotificationActorSummary>> {
  const uniqueIds = [...new Set(actorIds.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, NotificationActorSummary>();
  if (uniqueIds.length === 0) return map;

  const users = await UserModel.find({ _id: { $in: uniqueIds } })
    .select('name avatarUrl')
    .lean();
  for (const u of users) {
    map.set(u._id.toString(), {
      id: u._id.toString(),
      name: u.name,
      avatarUrl: u.avatarUrl ?? null,
    });
  }
  return map;
}

function toNotificationDto(
  doc: INotification,
  actorMap: Map<string, NotificationActorSummary>,
): NotificationDto {
  const actorId = doc.actorId ? doc.actorId.toString() : null;
  return {
    id: doc._id.toString(),
    type: doc.type,
    title: doc.title,
    message: doc.message ?? '',
    boardId: doc.boardId ? doc.boardId.toString() : null,
    taskId: doc.taskId ? doc.taskId.toString() : null,
    actor: actorId ? (actorMap.get(actorId) ?? null) : null,
    readAt: doc.readAt ? doc.readAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function createNotifications(input: {
  recipientIds: string[];
  actorId?: string | null;
  type: NotificationType;
  title: string;
  message?: string;
  boardId?: string | null;
  taskId?: string | null;
}): Promise<NotificationDto[]> {
  // Never notify the actor about their own action.
  const uniqueRecipients = [...new Set(input.recipientIds)].filter(
    (id) => Boolean(id) && id !== input.actorId,
  );
  if (uniqueRecipients.length === 0) return [];

  const docs = await NotificationModel.insertMany(
    uniqueRecipients.map((recipientId) => ({
      recipientId,
      actorId: input.actorId ?? null,
      type: input.type,
      title: input.title,
      message: input.message ?? '',
      boardId: input.boardId ?? null,
      taskId: input.taskId ?? null,
      readAt: null,
    })),
  );

  const actorMap = await hydrateActors([input.actorId]);
  const dtos = docs.map((doc) => toNotificationDto(doc as unknown as INotification, actorMap));

  for (let i = 0; i < uniqueRecipients.length; i += 1) {
    emitToUser(uniqueRecipients[i], SocketEvent.NOTIFICATION_NEW, {
      notification: dtos[i],
    });
  }
  return dtos;
}

export async function listNotifications(
  userId: string,
  limit = 20,
): Promise<{ notifications: NotificationDto[]; unreadCount: number }> {
  const [docs, unreadCount] = await Promise.all([
    NotificationModel.find({ recipientId: userId })
      .sort({ createdAt: -1 })
      .limit(limit),
    NotificationModel.countDocuments({ recipientId: userId, readAt: null }),
  ]);

  const actorMap = await hydrateActors(docs.map((d) => d.actorId?.toString()));
  return {
    notifications: docs.map((doc) => toNotificationDto(doc, actorMap)),
    unreadCount,
  };
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
): Promise<NotificationDto> {
  const doc = await NotificationModel.findOne({
    _id: notificationId,
    recipientId: userId,
  });
  if (!doc) throw AppError.notFound('Notification not found');

  if (!doc.readAt) {
    doc.readAt = new Date();
    await doc.save();
  }
  const actorMap = await hydrateActors([doc.actorId?.toString()]);
  return toNotificationDto(doc, actorMap);
}

export async function markAllNotificationsRead(
  userId: string,
): Promise<{ updatedCount: number }> {
  const result = await NotificationModel.updateMany(
    { recipientId: userId, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return { updatedCount: result.modifiedCount };
}
