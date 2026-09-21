import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import {
  conversationPreferencesBodySchema,
  conversationPreferencesParamsSchema,
  conversationsParamsSchema,
  createInquiryBodySchema,
  inquiriesQuerySchema,
  inquiryParamsSchema,
  inquiryReplyBodySchema,
  inquiryStatusBodySchema,
  messagesHistoryParamsSchema,
  messagesHistoryQuerySchema,
  notificationParamsSchema,
  notificationsQuerySchema,
  readConversationParamsSchema,
  sendMessageBodySchema,
} from './messages.schema';
import { emitMessagesNew, emitMessagesRead } from './messages.socket';
import { messagesService, uniqueIdentifiers } from './messages.service';

function getActorAliases(req: Request): string[] {
  return uniqueIdentifiers([req.auth?.buyer_id, req.auth?.user_id]);
}

function getPrimaryActorId(req: Request): string {
  const aliases = getActorAliases(req);

  if (aliases.length === 0) {
    throw new AppError(401, 'Authorization required.');
  }

  return aliases[0] as string;
}

function parseOptionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const val = value.trim().toLowerCase();
    if (val === 'true') {
      return true;
    }
    if (val === 'false') {
      return false;
    }
  }

  throw new AppError(400, 'Boolean query params must be true or false.');
}

export async function getConversationsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = conversationsParamsSchema.parse(req.params);

    const options: {
      requestedUserId: string;
      actorAliases: string[];
      search?: string;
      unreadOnly?: boolean;
      archived?: boolean;
    } = {
      requestedUserId: params.buyer_id,
      actorAliases: getActorAliases(req),
    };

    if (typeof req.query.search === 'string' && req.query.search.trim().length > 0) {
      options.search = req.query.search;
    }

    const unreadOnly = parseOptionalBoolean(req.query.unreadOnly);
    if (unreadOnly !== undefined) {
      options.unreadOnly = unreadOnly;
    }

    const archived = parseOptionalBoolean(req.query.archived);
    if (archived !== undefined) {
      options.archived = archived;
    }

    const result = await messagesService.getConversationsForUser(options);

    sendSuccess(res, 200, 'Conversations fetched successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function getConversationHistoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = messagesHistoryParamsSchema.parse(req.params);
    const query = messagesHistoryQuerySchema.parse(req.query);

    const options: {
      conversationIdOrKey: string;
      actorAliases: string[];
      page: number;
      limit: number;
      search?: string;
    } = {
      conversationIdOrKey: params.message_conversation_id,
      actorAliases: getActorAliases(req),
      page: query.page,
      limit: query.limit,
    };

    if (query.q && query.q.trim().length > 0) {
      options.search = query.q;
    }

    const result = await messagesService.getConversationMessages(options);

    sendSuccess(res, 200, 'Messages fetched successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function sendMessageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = sendMessageBodySchema.parse(req.body);
    const result = await messagesService.sendMessage({
      payload,
      actorAliases: getActorAliases(req),
    });

    emitMessagesNew({
      participantIds: result.conversation.participants,
      conversation: result.conversation,
      message: result.message,
    });

    sendSuccess(res, 201, 'Message sent successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function markConversationReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = readConversationParamsSchema.parse(req.params);
    const result = await messagesService.markConversationRead({
      conversationIdOrKey: params.message_conversation_id,
      actorAliases: getActorAliases(req),
      readerId: getPrimaryActorId(req),
    });

    emitMessagesRead(result);

    sendSuccess(res, 200, 'Conversation marked as read.', result);
  } catch (error) {
    next(error);
  }
}

export async function deleteConversationController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = messagesHistoryParamsSchema.parse(req.params);
    const result = await messagesService.deleteConversation({
      conversationIdOrKey: params.message_conversation_id,
      actorAliases: getActorAliases(req),
    });

    sendSuccess(res, 200, 'Conversation deleted successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function updateConversationPreferencesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = conversationPreferencesParamsSchema.parse(req.params);
    const payload = conversationPreferencesBodySchema.parse(req.body);

    const result = await messagesService.updateConversationPreferences({
      conversationIdOrKey: params.message_conversation_id,
      actorAliases: getActorAliases(req),
      payload,
    });

    sendSuccess(res, 200, 'Conversation preferences updated.', result);
  } catch (error) {
    next(error);
  }
}

export async function getNotificationsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = notificationsQuerySchema.parse(req.query);
    const result = await messagesService.getNotifications({
      actorAliases: getActorAliases(req),
      query,
    });

    sendSuccess(res, 200, 'Notifications fetched successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function markNotificationReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = notificationParamsSchema.parse(req.params);
    const result = await messagesService.markNotificationRead({
      notificationId: params.notification_id,
      actorAliases: getActorAliases(req),
    });

    sendSuccess(res, 200, 'Notification marked as read.', result);
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await messagesService.markAllNotificationsRead({
      actorAliases: getActorAliases(req),
    });

    sendSuccess(res, 200, 'All notifications marked as read.', result);
  } catch (error) {
    next(error);
  }
}

export async function getInquiriesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = inquiriesQuerySchema.parse(req.query);
    const result = await messagesService.getInquiries({
      actorAliases: getActorAliases(req),
      query,
    });

    sendSuccess(res, 200, 'Inquiries fetched successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function createInquiryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = createInquiryBodySchema.parse(req.body);
    const result = await messagesService.createInquiry({
      actorAliases: getActorAliases(req),
      payload,
    });

    sendSuccess(res, 201, 'Inquiry created successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function replyInquiryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = inquiryParamsSchema.parse(req.params);
    const payload = inquiryReplyBodySchema.parse(req.body);
    const result = await messagesService.replyToInquiry({
      actorAliases: getActorAliases(req),
      inquiryId: params.inquiry_id,
      payload,
    });

    sendSuccess(res, 201, 'Inquiry reply sent successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function updateInquiryStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = inquiryParamsSchema.parse(req.params);
    const payload = inquiryStatusBodySchema.parse(req.body);
    const result = await messagesService.updateInquiryStatus({
      actorAliases: getActorAliases(req),
      inquiryId: params.inquiry_id,
      status: payload.status,
    });

    sendSuccess(res, 200, 'Inquiry status updated successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function markInquiryReadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = inquiryParamsSchema.parse(req.params);
    const result = await messagesService.markInquiryRead({
      actorAliases: getActorAliases(req),
      inquiryId: params.inquiry_id,
    });

    sendSuccess(res, 200, 'Inquiry marked as read.', result);
  } catch (error) {
    next(error);
  }
}
