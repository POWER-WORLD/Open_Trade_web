import { z } from 'zod';

const PHONE_REGEX = /^\+?[1-9]\d{9,14}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

export const addCartItemSchema = z.object({
  item_type: z.enum(['product', 'service']),
  item_id: z.string().trim().min(1),
  order_item_name: z.string().trim().min(1).max(180).optional(),
  order_item_quantity: z.coerce.number().int().min(1).max(99).default(1),
  order_item_price: z.coerce.number().min(0).optional(),
  order_item_currency: z
    .string()
    .trim()
    .min(3)
    .max(3)
    .transform((value) => value.toUpperCase())
    .optional(),
  order_item_thumbnail: z.string().trim().max(1024).optional(),
});

export const addWishlistItemSchema = z.object({
  item_type: z.enum(['product', 'service', 'shop', 'provider']),
  item_id: z.string().trim().min(1),
  product_or_service: z.enum(['product', 'service']).optional(),
  order_item_name: z.string().trim().min(1).max(180).optional(),
  order_item_thumbnail: z.string().trim().max(1024).optional(),
});

export const updateCartQuantitySchema = z.object({
  order_item_quantity: z.coerce.number().int().min(1).max(99),
});

export const addAddressSchema = z.object({
  address_recipient_name: z.string().trim().min(2).max(120),
  address_phone_number: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Phone must be in a valid international format.'),
  address_line_1: z.string().trim().min(5).max(255),
  address_line_2: z.string().trim().max(255).optional(),
  address_city: z.string().trim().min(2).max(120),
  address_state: z.string().trim().min(2).max(120),
  address_pin_code: z.string().trim().min(3).max(20),
  address_country: z.string().trim().min(2).max(80),
  address_is_default: z.coerce.boolean().optional(),
});

export const updateAddressSchema = z
  .object({
    address_recipient_name: z.string().trim().min(2).max(120).optional(),
    address_phone_number: z
      .string()
      .trim()
      .regex(PHONE_REGEX, 'Phone must be in a valid international format.')
      .optional(),
    address_line_1: z.string().trim().min(5).max(255).optional(),
    address_line_2: z.string().trim().max(255).optional(),
    address_city: z.string().trim().min(2).max(120).optional(),
    address_state: z.string().trim().min(2).max(120).optional(),
    address_pin_code: z.string().trim().min(3).max(20).optional(),
    address_country: z.string().trim().min(2).max(80).optional(),
    address_is_default: z.coerce.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one address field is required.',
  });

export const createOrderSchema = z.object({
  address_id: z.string().trim().min(1),
  seller_id: z.string().trim().min(1),
  shop_id: z.string().trim().optional(),
  idempotency_key: z.string().trim().max(100).optional(),
  order_payment_method: z.enum(['card', 'upi', 'net_banking', 'wallet', 'cod']).default('card'),
  cart_item_ids: z.array(z.string().trim()).optional(),
  // Optional: direct buy-now item (skip cart lookup)
  buy_now_item: z
    .object({
      item_id: z.string().trim().min(1),
      item_type: z.enum(['product', 'service']).default('product'),
      order_item_name: z.string().trim().max(255).optional(),
      order_item_thumbnail: z.string().trim().max(1024).optional(),
      order_item_quantity: z.coerce.number().int().min(1).max(99).default(1),
      order_item_price: z.coerce.number().min(0),
      order_item_currency: z
        .string()
        .trim()
        .length(3)
        .transform((v) => v.toUpperCase())
        .optional(),
    })
    .optional(),
});

export const cancelOrderSchema = z.object({
  order_id: z.string().trim().min(1),
});

export const createBookingSchema = z.object({
  provider_id: z.string().trim().min(1),
  service_id: z.string().trim().min(1),
  booking_date: z.string().trim().min(1).refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid date' }),
  time_slot: z.string().trim().min(1),
  price: z.coerce.number().min(0),
  payment_method: z.enum(['pending', 'cod', 'onsite', 'pay_after_service', 'prepaid', 'card']).optional(),
  service_address: z.record(z.string(), z.any()).optional(),
  notes: z.string().optional(),
});

export const updateBuyerPreferencesSchema = z
  .object({
    theme: z.enum(['light', 'dark', 'system']).optional(),
    language: z.string().trim().min(2).max(10).optional(),
    notifications: z
      .object({
        email: z.boolean().optional(),
        push: z.boolean().optional(),
        sms: z.boolean().optional(),
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one preference setting must be provided.',
  });

export const updateBuyerProfileSchema = z
  .object({
    buyer_full_name: z.string().trim().min(2).max(120).optional(),
    buyer_email: z.string().trim().email().transform((value) => value.toLowerCase()).optional(),
    buyer_phone_number: z
      .string()
      .trim()
      .regex(PHONE_REGEX, 'Phone must be in a valid international format.')
      .optional(),
    buyer_profile_image: z.string().trim().url().optional().nullable().or(z.literal('')),
    buyer_email_otp: z.string().trim().optional(),
    buyer_phone_otp: z.string().trim().optional(),
    preferences: z
      .object({
        theme: z.enum(['light', 'dark', 'system']).optional(),
        language: z.string().trim().min(2).max(10).optional(),
        notifications: z
          .object({
            email: z.boolean().optional(),
            push: z.boolean().optional(),
            sms: z.boolean().optional(),
          })
          .optional(),
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required to update profile.',
  });

export const deleteBuyerAccountSchema = z.object({
  current_password: z.string().min(1, 'Current password is required to delete your account.'),
  confirmation_phrase: z.string().trim().optional(),
  reason: z.string().trim().max(500).optional(),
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
  item_id: z.string().trim().min(1),
});

export const addressParamsSchema = z.object({
  address_id: z.string().trim().min(1),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type AddWishlistItemInput = z.infer<typeof addWishlistItemSchema>;
export type UpdateCartQuantityInput = z.infer<typeof updateCartQuantitySchema>;
export type AddAddressInput = z.infer<typeof addAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type UpdateBuyerProfileInput = z.infer<typeof updateBuyerProfileSchema>;
export type UpdateBuyerPreferencesInput = z.infer<typeof updateBuyerPreferencesSchema>;
export type DeleteBuyerAccountInput = z.infer<typeof deleteBuyerAccountSchema>;
export type ChangeBuyerPasswordInput = z.infer<typeof changeBuyerPasswordSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;