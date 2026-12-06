import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.REDIS_URL = '';

const { SELLER_CATEGORIES } = await import('../src/modules/catalog/entities/sellerTaxonomy.js');
const { updateProfileSchema } = await import('../src/modules/account/dtos/profileSchemas.js');
const { updateShopSchema } = await import('../src/modules/account/dtos/shopSchemas.js');
const { upsertBusinessDetailsSchema } = await import('../src/modules/account/dtos/businessDetailsSchemas.js');
const { ProfileService } = await import('../src/modules/account/services/profileService.js');
const { ShopService } = await import('../src/modules/account/services/shopService.js');
const { BusinessDetailsService } = await import('../src/modules/account/services/businessDetailsService.js');
const {
  CATEGORY_COMPLIANCE_MAP,
  COMPLIANCE_REGISTRY,
  SUBCATEGORY_COMPLIANCE_OVERRIDES,
  computeComplianceCompleteness,
  resolveComplianceProfile
} = await import('../src/modules/account/config/complianceMatrix.js');

test('Profile schemas & ProfileService separate personal seller fields and support image, nationality, gender, and DOB', async () => {
  const parsed = updateProfileSchema.parse({
    seller_full_name: 'Ananya Verma',
    seller_profile_image: 'https://res.cloudinary.com/demo/image/upload/ananya.png',
    seller_nationality: 'Indian',
    seller_gender: 'female',
    seller_date_of_birth: '1994-08-15T00:00:00.000Z',
    seller_short_bio: 'Handloom artisan from Varanasi',
    seller_alternate_contact_number: '',
    personal_social_links: [
      { name: 'Instagram', url: 'https://instagram.com/ananya.artisan' }
    ],
    seller_personal_address: {
      address_country: 'India',
      address_state: 'Uttar Pradesh',
      address_city: 'Varanasi',
      address_pin_code: '221001',
      address_line_1: 'Lane 4, Dashashwamedh'
    }
  });

  assert.equal(parsed.seller_profile_image, 'https://res.cloudinary.com/demo/image/upload/ananya.png');
  assert.equal(parsed.seller_nationality, 'Indian');
  assert.equal(parsed.seller_gender, 'female');
  assert.equal(parsed.seller_date_of_birth, '1994-08-15');
  assert.equal(updateProfileSchema.parse({ seller_profile_image: null }).seller_profile_image, null);
  assert.equal(updateProfileSchema.parse({ seller_nationality: '', seller_gender: '', seller_date_of_birth: '' }).seller_date_of_birth, '');
  assert.throws(() => updateProfileSchema.parse({ seller_date_of_birth: '2999-01-01' }));
  assert.throws(() => updateProfileSchema.parse({ seller_date_of_birth: '2025-02-30' }));
  assert.equal(parsed.seller_short_bio, 'Handloom artisan from Varanasi');
  assert.equal(parsed.seller_alternate_contact_number, '');
  assert.equal(parsed.personal_social_links.length, 1);
  assert.equal(parsed.seller_social_media_links.length, 1);

  const mockUser = {
    user_id: 'UR-1',
    seller_id: 'USR-1',
    seller_full_name: 'Ananya Verma',
    seller_profile_image: 'https://res.cloudinary.com/demo/image/upload/ananya.png',
    seller_email: 'ananya@gmail.com',
    seller_phone_number: '+919876543210',
    date_of_birth: new Date('1994-08-15T00:00:00.000Z'),
    gender: 'female',
    nationality: 'Indian',
    alternate_contact_number: null,
    short_bio: 'Handloom artisan from Varanasi',
    social_media_links: [{ name: 'Instagram', url: 'https://instagram.com/ananya.artisan' }],
    personal_address: { address_city: 'Varanasi' },
    email_verified: true,
    phone_verified: true
  };

  const service = new ProfileService({
    accountRepository: {
      async findUserByOwner() {
        return mockUser;
      }
    }
  });

  const { profile } = await service.getMyProfile({ user_id: 'UR-1', seller_id: 'USR-1' });
  assert.equal(profile.seller_full_name, 'Ananya Verma');
  assert.equal(profile.seller_profile_image, 'https://res.cloudinary.com/demo/image/upload/ananya.png');
  assert.equal(profile.seller_date_of_birth, '1994-08-15');
  assert.equal(profile.seller_gender, 'female');
  assert.equal(profile.seller_nationality, 'Indian');
  assert.equal(profile.seller_email, 'ananya@gmail.com');
  assert.equal(profile.seller_short_bio, 'Handloom artisan from Varanasi');
  assert.equal(profile.seller_alternate_contact_number, '');
  assert.deepEqual(profile.personal_social_links, [
    { name: 'Instagram', url: 'https://instagram.com/ananya.artisan' }
  ]);
  assert.equal(profile.shop_name, undefined);
  assert.equal(profile.shop_logo_url, undefined);
  assert.equal(profile.shop_banner_url, undefined);
  assert.equal(profile.business_email, undefined);
});

test('Shop schemas & ShopService support gallery, distinct business contacts, customer_support_numbers, and business_social_links', async () => {
  const parsed = updateShopSchema.parse({
    shop_name: 'Kashi Loom Collective',
    shop_logo_url: 'https://res.cloudinary.com/demo/image/upload/logo.png',
    shop_banner_url: 'https://res.cloudinary.com/demo/image/upload/banner.png',
    shop_images: ['https://res.cloudinary.com/demo/image/upload/gallery1.png'],
    business_email: 'support@kashiloom.in',
    business_phone: '+919900112233',
    alternate_business_phone: '+919900112244',
    customer_support_numbers: [
      { label: 'Orders', number: '+919900112255' },
      '+919900112266'
    ],
    business_social_links: [
      { name: 'YouTube', url: 'https://youtube.com/@kashiloom' }
    ]
  });

  assert.equal(parsed.business_email, 'support@kashiloom.in');
  assert.equal(parsed.alternate_business_phone, '+919900112244');
  assert.equal(parsed.customer_support_numbers.length, 2);
  assert.equal(parsed.business_social_links.length, 1);

  const service = new ShopService({
    accountRepository: {
      async findShopByUserId() {
        return {
          shop_id: 'SHP-1',
          seller_id: 'USR-1',
          shop_name: 'Kashi Loom Collective',
          shop_type: 'goods',
          shop_logo_url: 'https://res.cloudinary.com/demo/image/upload/logo.png',
          shop_banner_url: 'https://res.cloudinary.com/demo/image/upload/banner.png',
          shop_images: ['https://res.cloudinary.com/demo/image/upload/gallery1.png'],
          business_email: 'support@kashiloom.in',
          business_phone: '+919900112233',
          alternate_business_phone: '+919900112244',
          customer_support_numbers: [
            { label: 'Orders', number: '+919900112255' },
            { label: '', number: '+919900112266' }
          ],
          business_social_links: [{ name: 'YouTube', url: 'https://youtube.com/@kashiloom' }],
          categories: ['fashion_apparel'],
          subcategories: ['ethnic_wear']
        };
      }
    }
  });

  const { shop } = await service.getMyShop({ user_id: 'UR-1', seller_id: 'USR-1' });
  assert.equal(shop.shop_name, 'Kashi Loom Collective');
  assert.equal(shop.business_email, 'support@kashiloom.in');
  assert.equal(shop.alternate_business_phone, '+919900112244');
  assert.equal(shop.customer_support_number, '+919900112255');
  assert.equal(shop.customer_support_numbers.length, 2);
  assert.deepEqual(shop.business_social_links, [{ name: 'YouTube', url: 'https://youtube.com/@kashiloom' }]);
  assert.equal(shop.platform_joined_date, null);

  // Verify platform_joined_date from shop.createdAt and fallback to user.created_at
  const shopWithCreatedAt = new ShopService({
    accountRepository: {
      async findShopByUserId() {
        return {
          shop_id: 'SHP-2',
          seller_id: 'USR-2',
          shop_name: 'Joined Shop',
          createdAt: new Date('2025-11-15T10:30:00.000Z')
        };
      }
    }
  });
  const resWithCreatedAt = await shopWithCreatedAt.getMyShop({ user_id: 'UR-2', seller_id: 'USR-2' });
  assert.equal(resWithCreatedAt.shop.platform_joined_date, '2025-11-15T10:30:00.000Z');
  assert.equal(resWithCreatedAt.shop.createdAt, '2025-11-15T10:30:00.000Z');

  const shopWithUserFallback = new ShopService({
    accountRepository: {
      async findShopByUserId() {
        return {
          shop_id: 'SHP-3',
          seller_id: 'USR-3',
          shop_name: 'Fallback Shop'
        };
      },
      async findUserByOwner() {
        return {
          user_id: 'UR-3',
          created_at: new Date('2025-09-01T08:00:00.000Z')
        };
      }
    }
  });
  const resWithFallback = await shopWithUserFallback.getMyShop({ user_id: 'UR-3', seller_id: 'USR-3' });
  assert.equal(resWithFallback.shop.platform_joined_date, '2025-09-01T08:00:00.000Z');
});

test('Compliance matrix covers all Sellertypes categories and valid registry codes', () => {
  for (const cat of SELLER_CATEGORIES) {
    assert.ok(CATEGORY_COMPLIANCE_MAP[cat], `Missing compliance mapping for category "${cat}"`);
    for (const code of CATEGORY_COMPLIANCE_MAP[cat].required) {
      assert.ok(COMPLIANCE_REGISTRY[code], `Unknown required compliance code "${code}" for category "${cat}"`);
    }
    for (const code of CATEGORY_COMPLIANCE_MAP[cat].recommended) {
      assert.ok(COMPLIANCE_REGISTRY[code], `Unknown recommended compliance code "${code}" for category "${cat}"`);
    }
  }

  for (const [sub, rule] of Object.entries(SUBCATEGORY_COMPLIANCE_OVERRIDES)) {
    for (const code of rule.required) {
      assert.ok(COMPLIANCE_REGISTRY[code], `Unknown required code "${code}" for subcategory "${sub}"`);
    }
    for (const code of rule.recommended) {
      assert.ok(COMPLIANCE_REGISTRY[code], `Unknown recommended code "${code}" for subcategory "${sub}"`);
    }
  }
});

test('resolveComplianceProfile handles hybrid union, subcategory overrides, custom keywords, and non-IN jurisdictions', () => {
  const hybrid = resolveComplianceProfile({
    countryCode: 'IN',
    spaceType: 'hybrid_seller',
    categories: ['groceries_food', 'events_wedding_services', 'handmade_organic_tea'],
    subcategories: ['catering_hospitality', 'dj_sound_lighting', 'bespoke_woodcraft'],
    entityType: 'private_limited',
    gstStatus: 'registered'
  });

  const reqCodes = hybrid.requiredItems.map((i) => i.code);
  assert.ok(reqCodes.includes('FSSAI_LICENSE'));
  assert.ok(reqCodes.includes('IPRS_PPL_MUSIC_LICENSE'));
  assert.equal(
    hybrid.requiredItems.filter((i) => i.code === 'FSSAI_LICENSE').length,
    1,
    'Hybrid union must deduplicate FSSAI_LICENSE across groceries_food, catering_hospitality, and custom keyword match'
  );

  const fssai = hybrid.requiredItems.find((i) => i.code === 'FSSAI_LICENSE');
  assert.ok(fssai.triggeredBy.includes('category:groceries_food'));
  assert.ok(fssai.triggeredBy.includes('subcategory:catering_hospitality'));
  assert.ok(fssai.triggeredBy.includes('custom_category:handmade_organic_tea'));

  assert.ok(
    hybrid.unmappedCustomTerms.some((item) => item.term === 'bespoke_woodcraft' && item.scope === 'subcategory')
  );

  const coreKeys = hybrid.coreFields.map((f) => f.key);
  assert.ok(coreKeys.includes('cinOrLlpinOrRegNumber'));
  assert.ok(coreKeys.includes('authorizedSignatoryName'));
  assert.ok(coreKeys.includes('gstin'));

  const usProfile = resolveComplianceProfile({
    countryCode: 'US',
    spaceType: 'goods',
    categories: ['electronics_gadgets'],
    subcategories: ['laptops_computers']
  });
  assert.equal(usProfile.jurisdictionProfile.taxIdLabel, 'EIN / SSN-TIN');
});

test('BusinessDetailsService validates IDs/licenses, computes completeness, and strips sharedData', async () => {
  const stored = {};
  const service = new BusinessDetailsService({
    accountRepository: {
      async findUserByOwner() {
        return {
          user_id: 'UR-1',
          seller_id: 'USR-1',
          seller_full_name: 'Rohan Kulkarni',
          seller_email: 'rohan@gmail.com',
          seller_phone_number: '+919800001111',
          personal_address: { address_country: 'India', address_city: 'Pune' }
        };
      },
      async findShopByUserId() {
        return {
          shop_id: 'SHP-1',
          seller_id: 'USR-1',
          shop_name: 'Sahyadri Foods',
          shop_type: 'goods',
          categories: ['groceries_food'],
          subcategories: ['packaged_food'],
          business_email: 'orders@sahyadrifoods.in',
          business_phone: '+919800002222',
          store_address: { country: 'India', full_address: 'Pune, MH' }
        };
      },
      async findBusinessDetailsBySellerId() {
        return { business_detail: stored.data || {} };
      },
      async upsertBusinessDetails(_sellerId, detail) {
        stored.data = { ...(stored.data || {}), ...detail };
        return { business_detail: stored.data };
      }
    }
  });

  const payload = upsertBusinessDetailsSchema.parse({
    entityType: 'individual_sole_proprietor',
    legalEntityName: 'Rohan Kulkarni',
    dateOfIncorporationOrBirth: '1992-05-14',
    panNumber: 'abcde1234f',
    gstStatus: 'registered',
    gstin: '27abcde1234f1z5',
    shop_name: 'Tampered Shop Name',
    licenses: {
      FSSAI_LICENSE: {
        licenseNumber: '11524001000123',
        expiryDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        fileUrl: 'https://res.cloudinary.com/demo/image/upload/fssai.pdf'
      }
    }
  });

  const res = await service.upsertMyBusinessDetails({
    user_id: 'UR-1',
    seller_id: 'USR-1',
    payload
  });

  assert.equal(res.sharedData.shop_name, 'Sahyadri Foods');
  assert.equal(res.businessDetail.panNumber, 'ABCDE1234F');
  assert.equal(res.businessDetail.gstin, '27ABCDE1234F1Z5');
  assert.equal(res.businessDetail.gstNumber, '27ABCDE1234F1Z5');
  assert.equal(res.businessDetail.shop_name, undefined);
  assert.ok(res.complianceCompleteness.expiringSoonCodes.includes('FSSAI_LICENSE'));
  assert.ok(res.complianceCompleteness.missingCodes.includes('LEGAL_METRIC_LMPC'));

  assert.throws(
    () =>
      upsertBusinessDetailsSchema.parse({
        licenses: {
          FSSAI_LICENSE: { licenseNumber: 'INVALID-123' }
        }
      }),
    /expected format/i
  );

  const compSummary = computeComplianceCompleteness({
    complianceProfile: res.complianceRequirements,
    businessDetail: {
      ...res.businessDetail,
      licenses: {
        ...res.businessDetail.licenses,
        LEGAL_METRIC_LMPC: { licenseNumber: 'LMPC/MH/2026/001' }
      }
    }
  });
  assert.equal(compSummary.percentage, 100);
  assert.equal(compSummary.missingCodes.length, 0);

  // Ensure business contact fields in sharedData do NOT fall back to personal user email/phone
  const isolatedService = new BusinessDetailsService({
    accountRepository: {
      async findUserByOwner() {
        return {
          user_id: 'UR-2',
          seller_id: 'USR-2',
          seller_full_name: 'Personal Name',
          seller_email: 'personal@gmail.com',
          seller_phone_number: '+919999999999'
        };
      },
      async findShopByUserId() {
        return {
          shop_id: 'SHP-2',
          seller_id: 'USR-2',
          shop_name: 'Shop Name',
          shop_type: 'goods',
          categories: ['individual_retail']
        };
      },
      async findBusinessDetailsBySellerId() {
        return { business_detail: {} };
      }
    }
  });
  const isolatedRes = await isolatedService.getMyBusinessDetails({ user_id: 'UR-2', seller_id: 'USR-2' });
  assert.equal(isolatedRes.sharedData.shop_business_email, '');
  assert.equal(isolatedRes.sharedData.businessContactEmail, '');
  assert.equal(isolatedRes.sharedData.shop_business_phone, '');
  assert.equal(isolatedRes.sharedData.businessContactPhone, '');
});

test('3-tier category compliance adapts UI/required fields for individual_micro mobile repairer vs commercial_smb vs enterprise_regulated', () => {
  // 1. Individual mobile repairer under individual_retail -> individual_micro
  const repairProfile = resolveComplianceProfile({
    countryCode: 'IN',
    spaceType: 'goods',
    categories: ['individual_retail'],
    subcategories: ['mobile_repair']
  });

  assert.equal(repairProfile.tierProfile.complianceTier, 'individual_micro');
  assert.deepEqual(repairProfile.tierProfile.visibleCoreSections, [
    'personal_tax_identity',
    'gst_threshold_status'
  ]);
  assert.equal(repairProfile.tierProfile.allowEntityUpgradeToggle, true);
  assert.equal(repairProfile.tierProfile.defaultGstStatus, 'non_gst_exempt_goods_services');
  assert.ok(repairProfile.tierProfile.hiddenCoreFields.includes('cinOrLlpinOrRegNumber'));
  assert.ok(repairProfile.tierProfile.hiddenCoreFields.includes('municipalTradeLicenseNumber'));
  assert.ok(repairProfile.tierProfile.hiddenCoreFields.includes('authorizedSignatoryName'));
  assert.equal(repairProfile.coreFields.some((f) => f.key === 'cinOrLlpinOrRegNumber'), false);
  assert.equal(repairProfile.coreFields.some((f) => f.key === 'municipalTradeLicenseNumber'), false);
  assert.equal(repairProfile.requiredItems.length, 0);
  assert.ok(repairProfile.recommendedItems.some((item) => item.code === 'REPAIR_SKILL_CERT'));

  // 100% completeness achievable using only individual fields
  const repairCompleteness = computeComplianceCompleteness({
    complianceProfile: repairProfile,
    businessDetail: {
      entityType: 'individual_sole_proprietor',
      legalEntityName: 'Suresh Kumar',
      dateOfIncorporationOrBirth: '1995-03-12',
      panNumber: 'ABCDE1234F',
      gstStatus: 'non_gst_exempt_goods_services'
    }
  });
  assert.equal(repairCompleteness.percentage, 100);
  assert.equal(repairCompleteness.missingCodes.length, 0);

  // 2. Entity escalation: individual_micro upgraded to private_limited -> enterprise_regulated
  const escalatedProfile = resolveComplianceProfile({
    countryCode: 'IN',
    spaceType: 'goods',
    categories: ['individual_retail'],
    subcategories: ['mobile_repair'],
    entityType: 'private_limited',
    gstStatus: 'registered'
  });
  assert.equal(escalatedProfile.tierProfile.complianceTier, 'enterprise_regulated');
  assert.ok(escalatedProfile.tierProfile.visibleCoreSections.includes('corporate_registration'));
  assert.ok(escalatedProfile.tierProfile.visibleCoreSections.includes('authorized_signatory_ubo'));
  assert.ok(escalatedProfile.coreFields.some((f) => f.key === 'cinOrLlpinOrRegNumber'));

  // 3. Commercial SMB store
  const smbProfile = resolveComplianceProfile({
    countryCode: 'IN',
    spaceType: 'goods',
    categories: ['groceries_food'],
    subcategories: ['packaged_food']
  });
  assert.equal(smbProfile.tierProfile.complianceTier, 'commercial_smb');
  assert.ok(smbProfile.tierProfile.visibleCoreSections.includes('premises_trade_licenses'));

  // 4. Enterprise / Manufacturer / Security agency
  const enterpriseProfile = resolveComplianceProfile({
    countryCode: 'IN',
    spaceType: 'services',
    categories: ['security_facility_services'],
    subcategories: ['security_guard_services']
  });
  assert.equal(enterpriseProfile.tierProfile.complianceTier, 'enterprise_regulated');
  assert.ok(enterpriseProfile.requiredItems.some((item) => item.code === 'PSARA_SECURITY_LICENSE'));
  assert.ok(enterpriseProfile.tierProfile.visibleCoreSections.includes('corporate_registration'));
  assert.ok(enterpriseProfile.tierProfile.visibleCoreSections.includes('authorized_signatory_ubo'));
});

