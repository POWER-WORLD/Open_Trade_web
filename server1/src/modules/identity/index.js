import { createSellerId, createShopId, createUserId } from '../../shared/utils/idGenerator.js';
import { SELLER_CATEGORIES_SET, SELLER_SUBCATEGORIES_SET } from '../catalog/entities/sellerTaxonomy.js';
import { OtpCode } from './entities/OtpCodeEntity.js';
import { IdentityRepository } from './repositories/identityRepository.js';
import { TokenService } from './services/tokenService.js';
import { OtpService } from './services/otpService.js';
import { PendingRegistrationService } from './services/pendingRegistrationService.js';
import { EmailService } from './services/emailService.js';
import { AuthService } from './services/authService.js';
import { AuthController } from './controllers/authController.js';
import { createRequireAuth } from './interfaces/authGuard.js';

const identityRepository = new IdentityRepository();
const tokenService = new TokenService();
const otpService = new OtpService({ otpCodeModel: OtpCode });
const pendingRegistrationService = new PendingRegistrationService();
const emailService = new EmailService();

const authService = new AuthService({
  identityRepository,
  otpService,
  pendingRegistrationService,
  tokenService,
  emailService,
  idGenerator: { createUserId, createSellerId, createShopId },
  sellerCategoriesSet: SELLER_CATEGORIES_SET,
  sellerSubcategoriesSet: SELLER_SUBCATEGORIES_SET
});

const authController = new AuthController({ authService });
const requireAuth = createRequireAuth({ tokenService });

export { authService, authController, requireAuth, pendingRegistrationService };
