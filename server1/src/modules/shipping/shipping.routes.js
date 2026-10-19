import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

// Settings Zod Schemas
const updateSettingsSchema = z.object({
  free_shipping_threshold: z.number().min(0).optional(),
  flat_rate: z.number().min(0).optional(),
  handling_fee: z.number().min(0).optional(),
  origin_address: z.object({
    street: z.string().optional().default(''),
    city: z.string().optional().default(''),
    state: z.string().optional().default(''),
    country: z.string().optional().default(''),
    zip: z.string().optional().default('')
  }).optional(),
  shipping_zones: z.array(z.object({
    name: z.string().min(1),
    rate: z.number().min(0),
    estimated_days: z.string().optional().default(''),
    countries: z.array(z.string()).optional().default([])
  })).optional(),
  package_sizes: z.array(z.object({
    name: z.string().min(1),
    length: z.number().min(0),
    width: z.number().min(0),
    height: z.number().min(0),
    max_weight: z.number().min(0)
  })).optional()
});

// Partner Zod Schemas
const updatePartnerSchema = z.object({
  status: z.enum(['active', 'inactive']).optional(),
  api_key: z.string().optional(),
  base_charge: z.number().min(0).optional(),
  rate_per_kg: z.number().min(0).optional()
});

// Shipment Zod Schemas
const createShipmentSchema = z.object({
  order_id: z.string().min(1, 'order_id is required'),
  carrier_id: z.string().optional().default(''),
  carrier_name: z.string().min(1, 'carrier_name is required'),
  tracking_number: z.string().optional(),
  status: z.enum(['pending', 'pickup_requested', 'in_transit', 'out_for_delivery', 'delivered', 'failed']).optional().default('pending'),
  location: z.string().optional(),
  description: z.string().optional(),
  estimated_delivery: z.string().optional()
});

const updateShipmentStatusSchema = z.object({
  status: z.enum(['pending', 'pickup_requested', 'in_transit', 'out_for_delivery', 'delivered', 'failed']).optional(),
  location: z.string().optional(),
  description: z.string().optional(),
  tracking_number: z.string().optional()
});

// Return Zod Schemas
const createReturnRequestSchema = z.object({
  order_id: z.string().min(1, 'order_id is required'),
  customer_name: z.string().optional(),
  items: z.any().optional(),
  reason: z.string().min(1, 'reason is required'),
  refund_amount: z.number().min(0).optional(),
  restocking_fee: z.number().min(0).optional(),
  notes: z.string().optional()
});

const updateReturnStatusSchema = z.object({
  status: z.enum(['requested', 'approved', 'rejected', 'in_transit', 'received', 'refunded']).optional(),
  notes: z.string().optional(),
  refund_amount: z.number().min(0).optional(),
  return_tracking_number: z.string().optional(),
  return_carrier: z.string().optional(),
  restocking_fee: z.number().min(0).optional()
});

export function createShippingRouter({ controller }) {
  const router = Router();

  // All endpoints require seller authentication
  router.use(requireAuth);

  // Settings
  router.get('/settings', asyncHandler(controller.getSettings));
  router.put('/settings', validateBody(updateSettingsSchema), asyncHandler(controller.updateSettings));

  // Partners
  router.get('/partners', asyncHandler(controller.getPartners));
  router.put('/partners/:partner_id', validateBody(updatePartnerSchema), asyncHandler(controller.updatePartner));

  // Shipments (Tracking)
  router.get('/shipments', asyncHandler(controller.getShipments));
  router.post('/shipments', validateBody(createShipmentSchema), asyncHandler(controller.createShipment));
  router.patch('/shipments/:shipment_id/status', validateBody(updateShipmentStatusSchema), asyncHandler(controller.updateShipmentStatus));

  // Returns
  router.get('/returns', asyncHandler(controller.getReturns));
  router.post('/returns', validateBody(createReturnRequestSchema), asyncHandler(controller.createReturnRequest));
  router.patch('/returns/:return_id/status', validateBody(updateReturnStatusSchema), asyncHandler(controller.updateReturnStatus));

  return router;
}
