import { mapSellerPayload } from '../../shared/utils/mappers.js';
import { createSellerId, createShopId, createUserId } from '../../shared/utils/idGenerator.js';
import { SELLER_CATEGORY_SET, SELLER_SUBCATEGORY_SET } from '../catalog/entities/sellerTaxonomy.js';
import { OtpCode } from './entities/OtpCodeEntity.js';
import { IdentityRepository } from './repositories/identityRepository.js';
import { TokenService } from './services/tokenService.js';
import { OtpService } from './services/otpService.js';
import { EmailService } from './services/emailService.js';
import { AuthService } from './services/authService.js';
import { AuthController } from './controllers/authController.js';
import { createRequireAuth } from './interfaces/authGuard.js';

const identityRepository = new IdentityRepository();
const tokenService = new TokenService();
const otpService = new OtpService({ otpCodeModel: OtpCode });
const emailService = new EmailService();

const authService = new AuthService({
  identityRepository,
  otpService,
  tokenService,
  emailService,
  idGenerator: { createUserId, createSellerId, createShopId },
  mappers: { mapSellerPayload },
  sellerCategorySet: SELLER_CATEGORY_SET,
  sellerSubcategorySet: SELLER_SUBCATEGORY_SET
});

const authController = new AuthController({ authService });
const requireAuth = createRequireAuth({ tokenService });

export { authController, requireAuth };
