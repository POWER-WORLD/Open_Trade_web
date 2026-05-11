import { CommunicationController } from './communication.controller.js';
import { CommunicationService } from './communication.service.js';
import {
  createInquiriesRouter,
  createMessagesRouter,
  createNotificationsRouter
} from './communication.routes.js';

const communicationService = new CommunicationService();
const communicationController = new CommunicationController({
  communicationService
});

export const messagesRoutes = createMessagesRouter({
  controller: communicationController
});

export const notificationsRoutes = createNotificationsRouter({
  controller: communicationController
});

export const inquiriesRoutes = createInquiriesRouter({
  controller: communicationController
});
