import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../../utils/appError';
import { asyncHandler } from '../../../middlewares/async.middleware';
import {
  getPendingApplications,
  getApplicationById,
  approveDeliveryApplication,
  rejectDeliveryApplication,
  getApprovedAgents,
  getAgentByEmployeeId,
  updateDeliveryAgent,
  resetDeliveryAgentPassword,
  assignDelivery,
  getActiveDeliveries,
  getCODStatus,
  getDeliveryAnalytics,
  getActivityMonitoring,
} from './delivery-admin.service';
import {
  deliveryApplicationApprovalSchema,
  deliveryApplicationRejectionSchema,
  deliveryAgentUpdateSchema,
  deliveryAssignmentSchema,
  deliveryAgentPasswordResetSchema,
} from './delivery-admin.schema';

export const deliveryAdminRouter = Router();

// Pending Applications Routes
deliveryAdminRouter.get(
  '/applications/pending',
  asyncHandler(async (_req: Request, res: Response) => {
    const { city, state, delivery_vehicle_type, page = 1, limit = 20 } = _req.query;

    const result = await getPendingApplications({
      city: city as string,
      state: state as string,
      delivery_vehicle_type: delivery_vehicle_type as string,
      skip: ((Number(page) - 1) * Number(limit)) || 0,
      limit: Number(limit),
    });

    res.status(200).json({
      success: true,
      data: result,
      message: 'Pending applications retrieved',
    });
  }),
);

deliveryAdminRouter.get(
  '/applications/:applicationId',
  asyncHandler(async (_req: Request, res: Response) => {
    const { applicationId } = _req.params;
    const application = await getApplicationById(applicationId);

    res.status(200).json({
      success: true,
      data: application,
      message: 'Application retrieved',
    });
  }),
);

deliveryAdminRouter.patch(
  '/applications/:applicationId/approve',
  asyncHandler(async (_req: Request, res: Response) => {
    const { applicationId } = _req.params;
    const validated = deliveryApplicationApprovalSchema.parse(_req.body);

    // In production, get admin ID from authenticated session
    const admin_id = _req.headers['x-admin-id'] as string || 'admin-system';

    const result = await approveDeliveryApplication(
      { ...validated, applicationId },
      admin_id,
    );

    res.status(200).json({
      success: true,
      data: result,
      message: result.message,
    });
  }),
);

deliveryAdminRouter.patch(
  '/applications/:applicationId/reject',
  asyncHandler(async (_req: Request, res: Response) => {
    const { applicationId } = _req.params;
    const validated = deliveryApplicationRejectionSchema.parse(_req.body);

    const admin_id = _req.headers['x-admin-id'] as string || 'admin-system';

    const result = await rejectDeliveryApplication(
      { ...validated, applicationId },
      admin_id,
    );

    res.status(200).json({
      success: true,
      data: result,
      message: result.message,
    });
  }),
);

// Approved Agents Routes
deliveryAdminRouter.get(
  '/agents',
  asyncHandler(async (_req: Request, res: Response) => {
    const { region, status, page = 1, limit = 20 } = _req.query;

    const result = await getApprovedAgents({
      assignedRegion: region as string,
      status: status as string,
      skip: ((Number(page) - 1) * Number(limit)) || 0,
      limit: Number(limit),
    });

    res.status(200).json({
      success: true,
      data: result,
      message: 'Agents retrieved',
    });
  }),
);

deliveryAdminRouter.get(
  '/agents/:employeeId',
  asyncHandler(async (_req: Request, res: Response) => {
    const { employeeId } = _req.params;
    const agent = await getAgentByEmployeeId(employeeId);

    res.status(200).json({
      success: true,
      data: agent,
      message: 'Agent retrieved',
    });
  }),
);

deliveryAdminRouter.patch(
  '/agents/:employeeId',
  asyncHandler(async (_req: Request, res: Response) => {
    const { employeeId } = _req.params;
    const validated = deliveryAgentUpdateSchema.parse(_req.body);

    const admin_id = _req.headers['x-admin-id'] as string || 'admin-system';

    const result = await updateDeliveryAgent(
      { ...validated, employeeId },
      admin_id,
    );

    res.status(200).json({
      success: true,
      data: result,
      message: result.message,
    });
  }),
);

deliveryAdminRouter.post(
  '/agents/:employeeId/reset-password',
  asyncHandler(async (_req: Request, res: Response) => {
    const { employeeId } = _req.params;
    const validated = deliveryAgentPasswordResetSchema.parse(_req.body);

    const adminId = _req.headers['x-admin-id'] as string || 'admin-system';

    const result = await resetDeliveryAgentPassword(
      { employeeId, newPassword: validated.newPassword },
      adminId,
    );

    res.status(200).json({
      success: true,
      data: result,
      message: result.message,
    });
  }),
);

// Assignment Routes
deliveryAdminRouter.post(
  '/assignments',
  asyncHandler(async (_req: Request, res: Response) => {
    const validated = deliveryAssignmentSchema.parse(_req.body);
    const admin_id = _req.headers['x-admin-id'] as string || 'admin-system';

    const result = await assignDelivery(validated, admin_id);

    res.status(201).json({
      success: true,
      data: result,
      message: result.message,
    });
  }),
);

deliveryAdminRouter.get(
  '/deliveries/active',
  asyncHandler(async (_req: Request, res: Response) => {
    const { employeeId, page = 1, limit = 50 } = _req.query;

    const result = await getActiveDeliveries({
      employeeId: employeeId as string,
      skip: ((Number(page) - 1) * Number(limit)) || 0,
      limit: Number(limit),
    });

    res.status(200).json({
      success: true,
      data: result,
      message: 'Active deliveries retrieved',
    });
  }),
);

// COD Management Routes
deliveryAdminRouter.get(
  '/cod/status',
  asyncHandler(async (_req: Request, res: Response) => {
    const result = await getCODStatus();

    res.status(200).json({
      success: true,
      data: result,
      message: 'COD status retrieved',
    });
  }),
);

// Analytics Routes
deliveryAdminRouter.get(
  '/analytics',
  asyncHandler(async (_req: Request, res: Response) => {
    const result = await getDeliveryAnalytics();

    res.status(200).json({
      success: true,
      data: result,
      message: 'Analytics retrieved',
    });
  }),
);

deliveryAdminRouter.get(
  '/activity-monitoring',
  asyncHandler(async (_req: Request, res: Response) => {
    const { employeeId, page = 1, limit = 100 } = _req.query;

    const result = await getActivityMonitoring({
      employeeId: employeeId as string,
      skip: ((Number(page) - 1) * Number(limit)) || 0,
      limit: Number(limit),
    });

    res.status(200).json({
      success: true,
      data: result,
      message: 'Activity logs retrieved',
    });
  }),
);
