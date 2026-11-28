import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

import { sendSuccess } from '../../utils/response';
import { AppError } from '../../utils/appError';
import { buyerService } from './buyer.service';
import { otpService } from '../../services/email/otp.service';
import { emailService } from '../../services/email/email.service';
import { authRepository } from '../auth/auth.repository';
import { logger } from '../../config/logger';
import { requireBuyerId } from '../../middlewares/auth.middleware';
import {
  addAddressSchema,
  addCartItemSchema,
  addWishlistItemSchema,
  addressParamsSchema,
  changeBuyerPasswordSchema,
  createOrderSchema,
  createBookingSchema,
  deleteBuyerAccountSchema,
  removeItemParamsSchema,
  updateAddressSchema,
  updateBuyerPreferencesSchema,
  updateBuyerProfileSchema,
  updateCartQuantitySchema,
} from './buyer.schema';

const sendUpdateProfileOtpSchema = z
  .object({
    buyer_email: z.string().trim().email().optional(),
    buyer_phone_number: z.string().trim().regex(/^\+?[1-9]\d{9,14}$/, 'Invalid phone format.').optional(),
  })
  .refine((value) => value.buyer_email || value.buyer_phone_number, {
    message: 'Provide buyer_email or buyer_phone_number to send OTP.',
  });

export async function sendUpdateProfileOtpController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyer_id = requireBuyerId(req);
    const { buyer_email, buyer_phone_number } = sendUpdateProfileOtpSchema.parse(req.body);

    const user = await authRepository.findByBuyerId(buyer_id);
    if (!user) {
      throw new AppError(404, 'Buyer profile not found.');
    }

    if (buyer_email) {
      const isCurrentEmail = buyer_email.toLowerCase() === user.buyer_email.toLowerCase();
      if (isCurrentEmail && user.buyer_email_verified) {
        throw new AppError(400, 'Current email is already verified.');
      }
      if (!isCurrentEmail) {
        const duplicateUser = await authRepository.findByEmail(buyer_email);
        if (duplicateUser) {
          throw new AppError(409, 'A user with this email already exists.');
        }
      }

      const emailOtp = otpService.generateOtp();
      await otpService.setOtp(`update-profile:email:${buyer_id}`, emailOtp, { newEmail: buyer_email.toLowerCase() });

      logger.info(`[OTP] Generated update-profile:email verification code ${emailOtp} for buyer ${buyer_id} (${buyer_email})`);

      try {
        await emailService.sendEmail({
          to: buyer_email,
          subject: isCurrentEmail ? 'Verify your email - openedtrade' : 'Verify your new email address - openedtrade',
          text: `Your email verification code is: ${emailOtp}. This code will expire in 5 minutes.`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 500px;">
              <h2 style="color: #111;">${isCurrentEmail ? 'Verify Your Email' : 'Verify Your New Email'}</h2>
              <p>Hello,</p>
              <p>Please use the following verification code to confirm your email address:</p>
              <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center;">
                <span style="font-family: monospace; font-size: 24px; color: #EAB308; background: #1E293B; padding: 4px 12px; border-radius: 4px; letter-spacing: 2px;">${emailOtp}</span>
              </div>
              <p style="font-size: 12px; color: #666;">This code will expire in 5 minutes. If you did not request this, please ignore this email.</p>
            </div>
          `,
        });
        sendSuccess(res, 200, 'Verification code sent to email.', null);
      } catch (emailError) {
        logger.error(emailError, `Error sending email to ${buyer_email}. Logging code to console instead.`);
        sendSuccess(res, 200, 'Verification code generated. (Note: Email delivery failed. Check server console logs for the verification code).', null);
      }
      return;
    }

    if (buyer_phone_number) {
      const isCurrentPhone = buyer_phone_number === user.buyer_phone_number;
      if (isCurrentPhone && user.buyer_phone_verified) {
        throw new AppError(400, 'Current phone number is already verified.');
      }
      if (!isCurrentPhone) {
        const duplicateUser = await authRepository.findByPhone(buyer_phone_number);
        if (duplicateUser) {
          throw new AppError(409, 'A user with this phone number already exists.');
        }
      }

      const phoneOtp = otpService.generateOtp();
      await otpService.setOtp(`update-profile:phone:${buyer_id}`, phoneOtp, { newPhone: buyer_phone_number });

      logger.info(`[OTP] Generated update-profile:phone verification code ${phoneOtp} for buyer ${buyer_id}`);

      try {
        await emailService.sendEmail({
          to: user.buyer_email,
          subject: isCurrentPhone ? 'Verify your phone number - openedtrade' : 'Verify your new phone number - openedtrade',
          text: `Your phone verification code is: ${phoneOtp}. This code will expire in 5 minutes.`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 500px;">
              <h2 style="color: #111;">${isCurrentPhone ? 'Verify Your Phone' : 'Verify Your New Phone'}</h2>
              <p>Hello,</p>
              <p>Please use the following verification code to confirm your phone number <strong>${buyer_phone_number}</strong>:</p>
              <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center;">
                <span style="font-family: monospace; font-size: 24px; color: #EAB308; background: #1E293B; padding: 4px 12px; border-radius: 4px; letter-spacing: 2px;">${phoneOtp}</span>
              </div>
              <p style="font-size: 12px; color: #666;">This code will expire in 5 minutes. If you did not request this, please ignore this email.</p>
            </div>
          `,
        });
        sendSuccess(res, 200, 'Verification code sent to your email.', null);
      } catch (emailError) {
        logger.error(emailError, `Error sending phone verification email to ${user.buyer_email}. Logging code to console instead.`);
        sendSuccess(res, 200, 'Verification code generated. (Note: Email delivery failed. Check server console logs for the verification code).', null);
      }
      return;
    }
  } catch (error) {
    next(error);
  }
}

export async function getBuyerProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const profile = await buyerService.getProfile(requireBuyerId(req));
    sendSuccess(res, 200, 'Buyer profile fetched successfully.', { profile });
  } catch (error) {
    next(error);
  }
}

export async function updateBuyerProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = updateBuyerProfileSchema.parse(req.body);
    const profile = await buyerService.updateProfile(requireBuyerId(req), payload);

    sendSuccess(res, 200, 'Buyer profile updated successfully.', { profile });
  } catch (error) {
    next(error);
  }
}

export async function changeBuyerPasswordController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = changeBuyerPasswordSchema.parse(req.body);
    await buyerService.changePassword(requireBuyerId(req), payload);

    sendSuccess(res, 200, 'Password changed successfully.', { updated: true });
  } catch (error) {
    next(error);
  }
}

export async function updateBuyerPreferencesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = updateBuyerPreferencesSchema.parse(req.body);
    const preferences = await buyerService.updatePreferences(requireBuyerId(req), payload);

    sendSuccess(res, 200, 'Buyer preferences updated successfully.', { preferences });
  } catch (error) {
    next(error);
  }
}

export async function deleteBuyerAccountController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = deleteBuyerAccountSchema.parse(req.body);
    const result = await buyerService.deleteAccount(requireBuyerId(req), payload);

    sendSuccess(res, 200, result.message, result);
  } catch (error) {
    next(error);
  }
}

export async function getBuyerCartController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cart = await buyerService.getCart(requireBuyerId(req));
    sendSuccess(res, 200, 'Cart fetched successfully.', cart);
  } catch (error) {
    next(error);
  }
}

export async function addBuyerCartItemController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = addCartItemSchema.parse(req.body);
    const item = await buyerService.addCartItem(requireBuyerId(req), payload);

    sendSuccess(res, 201, 'Item added to cart.', { item });
  } catch (error) {
    next(error);
  }
}

export async function updateBuyerCartItemQuantityController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = removeItemParamsSchema.parse(req.params);
    const payload = updateCartQuantitySchema.parse(req.body);
    const item = await buyerService.updateCartItemQuantity(requireBuyerId(req), params.item_id, payload);

    sendSuccess(res, 200, 'Cart item quantity updated.', { item });
  } catch (error) {
    next(error);
  }
}

export async function removeBuyerCartItemController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = removeItemParamsSchema.parse(req.params);
    await buyerService.removeCartItem(requireBuyerId(req), params.item_id);

    sendSuccess(res, 200, 'Cart item removed.', { item_id: params.item_id });
  } catch (error) {
    next(error);
  }
}

export async function clearUnavailableCartItemsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await buyerService.clearUnavailableCartItems(requireBuyerId(req));
    sendSuccess(res, 200, `Removed ${result.removed_count} unavailable items from cart.`, result);
  } catch (error) {
    next(error);
  }
}

export async function getBuyerWishlistController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const wishlist = await buyerService.getWishlist(requireBuyerId(req));
    sendSuccess(res, 200, 'Wishlist fetched successfully.', wishlist);
  } catch (error) {
    next(error);
  }
}

export async function addBuyerWishlistItemController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = addWishlistItemSchema.parse(req.body);
    const item = await buyerService.addWishlistItem(requireBuyerId(req), payload);

    sendSuccess(res, 201, 'Item added to wishlist.', { item });
  } catch (error) {
    next(error);
  }
}

export async function removeBuyerWishlistItemController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = removeItemParamsSchema.parse(req.params);
    await buyerService.removeWishlistItem(requireBuyerId(req), params.item_id);

    sendSuccess(res, 200, 'Wishlist item removed.', { item_id: params.item_id });
  } catch (error) {
    next(error);
  }
}

export async function moveBuyerWatchlistItemToCartController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = removeItemParamsSchema.parse(req.params);
    const item = await buyerService.moveWatchlistItemToCart(requireBuyerId(req), params.item_id);

    sendSuccess(res, 200, 'Watchlist item moved to cart.', { item });
  } catch (error) {
    next(error);
  }
}

export async function getBuyerAddressesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const addresses = await buyerService.getAddresses(requireBuyerId(req));
    sendSuccess(res, 200, 'Addresses fetched successfully.', addresses);
  } catch (error) {
    next(error);
  }
}

export async function addBuyerAddressController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = addAddressSchema.parse(req.body);
    const address = await buyerService.addAddress(requireBuyerId(req), payload);

    sendSuccess(res, 201, 'Address added successfully.', { address });
  } catch (error) {
    next(error);
  }
}

export async function updateBuyerAddressController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = addressParamsSchema.parse(req.params);
    const payload = updateAddressSchema.parse(req.body);
    const address = await buyerService.updateAddress(requireBuyerId(req), params.address_id, payload);

    sendSuccess(res, 200, 'Address updated successfully.', { address });
  } catch (error) {
    next(error);
  }
}

export async function deleteBuyerAddressController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = addressParamsSchema.parse(req.params);
    await buyerService.deleteAddress(requireBuyerId(req), params.address_id);

    sendSuccess(res, 200, 'Address deleted successfully.', { address_id: params.address_id });
  } catch (error) {
    next(error);
  }
}

export async function setDefaultBuyerAddressController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = addressParamsSchema.parse(req.params);
    const address = await buyerService.setDefaultAddress(requireBuyerId(req), params.address_id);

    sendSuccess(res, 200, 'Default address updated successfully.', { address });
  } catch (error) {
    next(error);
  }
}

export async function getBuyerOrdersController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = typeof req.query.page === 'string' ? Number.parseInt(req.query.page, 10) : undefined;
    const limit = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : undefined;
    const paginationOptions: { page?: number; limit?: number } = {};
    if (page !== undefined && Number.isFinite(page) && page > 0) paginationOptions.page = page;
    if (limit !== undefined && Number.isFinite(limit) && limit > 0) paginationOptions.limit = limit;

    const orders = await buyerService.getOrders(requireBuyerId(req), paginationOptions);
    sendSuccess(res, 200, 'Orders fetched successfully.', orders);
  } catch (error) {
    next(error);
  }
}

export async function createBuyerOrderController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawHeaderKey = req.headers['x-idempotency-key'] || req.headers['idempotency-key'];
    const headerIdempotencyKey = typeof rawHeaderKey === 'string' ? rawHeaderKey.trim() : undefined;

    const payload = createOrderSchema.parse({
      ...req.body,
      idempotency_key: req.body?.idempotency_key || headerIdempotencyKey,
    });

    const order = await buyerService.createOrder(requireBuyerId(req), payload);

    sendSuccess(res, 201, 'Order created successfully.', { order });
  } catch (error) {
    next(error);
  }
}

export async function getOrderByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const order_id = String(req.params.order_id || '');
    if (!order_id) throw new AppError(400, 'Order ID is required.');
    const order = await buyerService.getOrderById(requireBuyerId(req), order_id);
    sendSuccess(res, 200, 'Order fetched successfully.', { order });
  } catch (error) {
    next(error);
  }
}

export async function getOrderTrackingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const order_id = String(req.params.order_id || '');
    if (!order_id) throw new AppError(400, 'Order ID is required.');
    const tracking = await buyerService.getOrderTracking(requireBuyerId(req), order_id);
    sendSuccess(res, 200, 'Order tracking fetched successfully.', tracking);
  } catch (error) {
    next(error);
  }
}

export async function cancelOrderController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const order_id = String(req.params.order_id || '');
    if (!order_id) throw new AppError(400, 'Order ID is required.');
    const order = await buyerService.cancelOrder(requireBuyerId(req), order_id);
    sendSuccess(res, 200, 'Order cancelled successfully.', { order });
  } catch (error) {
    next(error);
  }
}

export async function getBuyerBookingsController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = typeof req.query.page === 'string' ? Number.parseInt(req.query.page, 10) : undefined;
    const limit = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : undefined;
    const paginationOptions: { page?: number; limit?: number } = {};
    if (page !== undefined && Number.isFinite(page) && page > 0) paginationOptions.page = page;
    if (limit !== undefined && Number.isFinite(limit) && limit > 0) paginationOptions.limit = limit;

    const bookings = await buyerService.getBookings(requireBuyerId(req), paginationOptions);
    sendSuccess(res, 200, 'Bookings fetched successfully.', bookings);
  } catch (error) {
    next(error);
  }
}

export async function createBuyerBookingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = createBookingSchema.parse(req.body);
    const booking = await buyerService.createBooking(requireBuyerId(req), payload);

    sendSuccess(res, 201, 'Booking created successfully.', { booking });
  } catch (error) {
    next(error);
  }
}

export async function cancelBuyerBookingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const booking_id = String(req.params.booking_id || '');
    if (!booking_id) throw new AppError(400, 'Booking ID is required.');
    const booking = await buyerService.cancelBooking(requireBuyerId(req), booking_id);
    sendSuccess(res, 200, 'Booking cancelled successfully.', { booking });
  } catch (error) {
    next(error);
  }
}