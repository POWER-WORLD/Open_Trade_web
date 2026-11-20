import { AccountRepository } from './repositories/accountRepository.js';
import { ProfileService } from './services/profileService.js';
import { ShopService } from './services/shopService.js';
import { BusinessDetailsService } from './services/businessDetailsService.js';
import { ProfileController } from './controllers/profileController.js';
import { ShopController } from './controllers/shopController.js';
import { BusinessDetailsController } from './controllers/businessDetailsController.js';

const accountRepository = new AccountRepository();

export const profileService = new ProfileService({
  accountRepository
});

export const shopService = new ShopService({
  accountRepository
});

export const businessDetailsService = new BusinessDetailsService({
  accountRepository
});

export const profileController = new ProfileController({ profileService });
export const shopController = new ShopController({ shopService });
export const businessDetailsController = new BusinessDetailsController({ businessDetailsService });
