import { z } from 'zod';

const PHONE_REGEX = /^\+?[1-9]\d{9,14}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

export const addCartItemSchema = z.object({
  item_type: z.enum(['product', 'service']),
  item_id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(180).optional(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  unit_price: z.coerce.number().min(0).optional(),
  currency: z
    .string()
    .trim()
    .min(3)
    .max(3)
    .transform((value) => value.toUpperCase())
    .optional(),
  thumbnail: z.string().trim().max(1024).optional(),
});

export const addWishlistItemSchema = z.object({
  item_type: z.enum(['product', 'service', 'shop', 'provider']),
  item_id: z.string().trim().min(1),
  product_or_service: z.enum(['product', 'service']).optional(),
  title: z.string().trim().min(1).max(180).optional(),
  thumbnail: z.string().trim().max(1024).optional(),
});

export const updateCartQuantitySchema = z.object({
  quantity: z.coerce.number().int().min(1).max(99),
});

export const addAddressSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  address_line_1: z.string().trim().min(5).max(255).optional(),
  address_line: z.string().trim().min(5).max(255).optional(),
  city: z.string().trim().min(2).max(120),
  state: z.string().trim().min(2).max(120),
  address_pin_code: z.string().trim().min(3).max(20).optional(),
  shop_pin_code: z.string().trim().min(3).max(20).optional(),
  pincode: z.string().trim().min(3).max(20).optional(),
  country: z.string().trim().min(2).max(80),
  is_default: z.coerce.boolean().optional(),
}).refine(data => Boolean(data.address_line_1 || data.address_line), {
  message: 'address_line_1 is required',
}).refine(data => Boolean(data.address_pin_code || data.shop_pin_code || data.pincode), {
  message: 'address_pin_code is required',
});

export const updateAddressSchema = z
  .object({
    full_name: z.string().trim().min(2).max(120).optional(),
    address_line_1: z.string().trim().min(5).max(255).optional(),
    address_line: z.string().trim().min(5).max(255).optional(),
    city: z.string().trim().min(2).max(120).optional(),
    state: z.string().trim().min(2).max(120).optional(),
    address_pin_code: z.string().trim().min(3).max(20).optional(),
    shop_pin_code: z.string().trim().min(3).max(20).optional(),
    pincode: z.string().trim().min(3).max(20).optional(),
    country: z.string().trim().min(2).max(80).optional(),
    is_default: z.coerce.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one address field is required.',
  });

export const createOrderSchema = z.object({
  address_id: z.string().trim().min(1),
  seller_id: z.string().trim().min(1),
  shop_id: z.string().trim().optional(),
  payment_method: z.enum(['card', 'upi', 'net_banking', 'wallet', 'cod']).default('card'),
  cart_item_ids: z.array(z.string().trim()).optional(),
  // Optional: direct buy-now item (skip cart lookup)
  buy_now_item: z
    .object({
      item_id: z.string().trim().min(1),
      item_type: z.enum(['product', 'service']).default('product'),
      title: z.string().trim().max(255).optional(),
      thumbnail: z.string().trim().max(1024).optional(),
      quantity: z.coerce.number().int().min(1).max(99).default(1),
      unit_price: z.coerce.number().min(0),
      currency: z
        .string()
        .trim()
        .length(3)
        .transform((v) => v.toUpperCase())
        .optional(),
    })
    .optional(),
});

export const cancelOrderSchema = z.object({
  orderId: z.string().trim().min(1),
});

export const createBookingSchema = z.object({
  provider_id: z.string().trim().min(1),
  service_id: z.string().trim().min(1),
  booking_date: z.string().trim().min(1).refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid date' }),
  time_slot: z.string().trim().min(1),
  price: z.coerce.number().min(0),
  notes: z.string().optional(),
});

export const updateBuyerProfileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Phone must be in a valid international format.'),
  email_otp: z.string().trim().optional(),
  phone_otp: z.string().trim().optional(),
});

export const changeBuyerPasswordSchema = z
  .object({
    current_password: z.string().trim().min(8).max(128),
    new_password: z.string().regex(
      PASSWORD_REGEX,
      'Password must be 8-128 chars and include upper, lower, number, and special character.',
    ),
  })
  .superRefine((value, ctx) => {
    if (value.current_password === value.new_password) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'New password must be different from current password.',
        path: ['new_password'],
      });
    }
  });

export const removeItemParamsSchema = z.object({
  itemId: z.string().trim().min(1),
});

export const addressParamsSchema = z.object({
  addressId: z.string().trim().min(1),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type AddWishlistItemInput = z.infer<typeof addWishlistItemSchema>;
export type UpdateCartQuantityInput = z.infer<typeof updateCartQuantitySchema>;
export type AddAddressInput = z.infer<typeof addAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type UpdateBuyerProfileInput = z.infer<typeof updateBuyerProfileSchema>;
export type ChangeBuyerPasswordInput = z.infer<typeof changeBuyerPasswordSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;