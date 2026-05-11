const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:5001';
const DEFAULT_PASSWORD = 'Aa1!aaaa';

const shopSeeds = [
  {
    key: 'pkshop',
    spaceName: 'pkshop',
    spaceType: 'goods',
    categories: ['individual_retail'],
    subcategories: ['electronics'],
    locationType: 'both',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    fullName: 'Prakash Kumar',
    gender: 'male',
    nationality: 'Indian',
    shortBio: 'Electronics and smart accessories retail seller.',
    products: [
      {
        productName: 'PK Smartwatch S1',
        description: 'Bluetooth smartwatch with health tracking.',
        category: 'individual_retail',
        subcategory: 'electronics',
        attributes: { brand: 'PK', warrantyMonths: 12, color: 'black' }
      },
      {
        productName: 'PK Noise-Cancel Headphones',
        description: 'Over-ear wireless headphones with ANC.',
        category: 'individual_retail',
        subcategory: 'electronics',
        attributes: { brand: 'PK', warrantyMonths: 18, color: 'silver' }
      },
      {
        productName: 'PK Type-C Fast Charger 65W',
        description: 'Dual-port fast charger for phones and laptops.',
        category: 'individual_retail',
        subcategory: 'electronics',
        attributes: { brand: 'PK', wattage: 65, ports: 2 }
      }
    ],
    services: [
      {
        serviceName: 'Mobile Setup and Data Transfer',
        description: 'New device setup with old phone data migration.',
        category: 'professional_service',
        subcategory: 'it_support',
        price: 399,
        location: 'in_shop'
      },
      {
        serviceName: 'Laptop Basic Health Check',
        description: 'Quick diagnostics and performance tuning.',
        category: 'professional_service',
        subcategory: 'it_support',
        price: 699,
        location: 'in_shop'
      },
      {
        serviceName: 'Accessory Compatibility Consultation',
        description: 'Find best accessories for your current devices.',
        category: 'consulting_firm',
        subcategory: 'consulting',
        price: 299,
        location: 'remote'
      }
    ]
  },
  {
    key: 'freshbasket',
    spaceName: 'Fresh Basket Mart',
    spaceType: 'goods',
    categories: ['wholesaler'],
    subcategories: ['supermarket'],
    locationType: 'physical_store',
    city: 'Nashik',
    state: 'Maharashtra',
    pincode: '422001',
    fullName: 'Nidhi Patil',
    gender: 'female',
    nationality: 'Indian',
    shortBio: 'Bulk groceries and daily essentials supplier.',
    products: [
      {
        productName: 'Monthly Family Grocery Combo',
        description: 'Complete staple groceries for a family of four.',
        category: 'wholesaler',
        subcategory: 'supermarket',
        attributes: { brand: 'Fresh Basket', packSize: '30_day_combo', vegetarian: true }
      },
      {
        productName: 'Premium Basmati Rice 10kg',
        description: 'Aged long-grain rice for daily and festive cooking.',
        category: 'wholesaler',
        subcategory: 'supermarket',
        attributes: { brand: 'Fresh Basket', netWeightKg: 10, grade: 'premium' }
      },
      {
        productName: 'Cold Pressed Groundnut Oil 5L',
        description: 'Unrefined oil packed in food-grade can.',
        category: 'wholesaler',
        subcategory: 'supermarket',
        attributes: { brand: 'Fresh Basket', volumeLiters: 5, extraction: 'cold_pressed' }
      }
    ],
    services: [
      {
        serviceName: 'Next-Day Bulk Delivery',
        description: 'Bulk grocery delivery for homes and hostels.',
        category: 'local_service',
        subcategory: 'home_services',
        price: 249,
        location: 'at_customer'
      },
      {
        serviceName: 'Corporate Pantry Restocking',
        description: 'Weekly pantry replenishment for offices.',
        category: 'enterprise_service',
        subcategory: 'logistics_services',
        price: 999,
        location: 'both'
      },
      {
        serviceName: 'Festival Hamper Curation',
        description: 'Customized food hampers for events and gifting.',
        category: 'events',
        subcategory: 'event_management',
        price: 1499,
        location: 'remote'
      }
    ]
  },
  {
    key: 'glamcare',
    spaceName: 'GlamCare Studio',
    spaceType: 'services',
    categories: ['beauty'],
    subcategories: ['salon_spa'],
    locationType: 'both',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    fullName: 'Riya Mehta',
    gender: 'female',
    nationality: 'Indian',
    shortBio: 'Salon and wellness studio with expert stylists.',
    products: [
      {
        productName: 'Keratin Care Hair Mask',
        description: 'Salon-grade deep conditioning mask.',
        category: 'beauty',
        subcategory: 'beauty',
        attributes: { brand: 'GlamCare', netWeightGrams: 250, suitableFor: 'all_hair_types' }
      },
      {
        productName: 'Hydrating Facial Cleanser',
        description: 'Gentle cleanser for everyday skin care routine.',
        category: 'beauty',
        subcategory: 'beauty',
        attributes: { brand: 'GlamCare', volumeMl: 120, skinType: 'dry_to_combination' }
      },
      {
        productName: 'Professional Styling Serum',
        description: 'Heat-protect serum for smooth styling finish.',
        category: 'beauty',
        subcategory: 'beauty',
        attributes: { brand: 'GlamCare', volumeMl: 60, finish: 'non_greasy' }
      }
    ],
    services: [
      {
        serviceName: 'Luxury Hair Spa',
        description: 'Scalp detox and nourishing hair therapy.',
        category: 'beauty',
        subcategory: 'salon_spa',
        price: 1899,
        location: 'in_shop'
      },
      {
        serviceName: 'Bridal Makeup Session',
        description: 'Full bridal makeup with trial and touch-up kit.',
        category: 'beauty',
        subcategory: 'salon_spa',
        price: 8999,
        location: 'at_customer'
      },
      {
        serviceName: 'Skin Brightening Facial',
        description: 'Dermat-approved facial for instant glow.',
        category: 'beauty',
        subcategory: 'salon_spa',
        price: 2499,
        location: 'in_shop'
      }
    ]
  },
  {
    key: 'fitmentor',
    spaceName: 'FitMentor Hub',
    spaceType: 'services',
    categories: ['education'],
    subcategories: ['coaching'],
    locationType: 'both',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    fullName: 'Arjun Rao',
    gender: 'male',
    nationality: 'Indian',
    shortBio: 'Coaching programs for fitness and nutrition.',
    products: [
      {
        productName: '12-Week Fitness Planner PDF',
        description: 'Structured workout planner with progression sheets.',
        category: 'digital_product',
        subcategory: 'digital_content',
        attributes: { format: 'pdf', pages: 84, language: 'english' }
      },
      {
        productName: 'Macro Tracking Spreadsheet',
        description: 'Automated daily calorie and macro tracker.',
        category: 'digital_product',
        subcategory: 'templates',
        attributes: { format: 'xlsx', templates: 5, supportDays: 30 }
      },
      {
        productName: 'Home Workout Resistance Bands Set',
        description: 'Three-level resistance bands with guide card.',
        category: 'education',
        subcategory: 'sports',
        attributes: { levels: 3, material: 'latex', guideIncluded: true }
      }
    ],
    services: [
      {
        serviceName: 'Personal Fitness Assessment',
        description: 'Body metrics and mobility evaluation with action plan.',
        category: 'fitness',
        subcategory: 'coaching',
        price: 1299,
        location: 'both'
      },
      {
        serviceName: 'Nutrition Coaching Program',
        description: 'Custom diet planning and weekly follow-ups.',
        category: 'fitness',
        subcategory: 'coaching',
        price: 3499,
        location: 'remote'
      },
      {
        serviceName: 'Online Group Training Batch',
        description: 'Live virtual training sessions, 3 days/week.',
        category: 'education',
        subcategory: 'coaching',
        price: 2199,
        location: 'online_only'
      }
    ]
  },
  {
    key: 'hybridpro',
    spaceName: 'HybridPro Works',
    spaceType: 'hybrid_seller',
    categories: ['digital_product', 'consulting_firm'],
    subcategories: ['software', 'business_consulting'],
    locationType: 'both',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500001',
    fullName: 'Sneha Verma',
    gender: 'female',
    nationality: 'Indian',
    shortBio: 'Hybrid seller offering software products and consulting.',
    products: [
      {
        productName: 'CRM Starter License',
        description: 'Cloud CRM annual license for small teams.',
        category: 'digital_product',
        subcategory: 'software',
        attributes: { licenseTerm: 'annual', seats: 10, support: 'email' }
      },
      {
        productName: 'Retail KPI Dashboard Template',
        description: 'Power BI starter dashboard template pack.',
        category: 'digital_product',
        subcategory: 'templates',
        attributes: { format: 'pbix', dashboards: 8, onboardingCall: true }
      },
      {
        productName: 'Operations SOP Toolkit',
        description: 'Editable SOP docs for business operations.',
        category: 'digital_product',
        subcategory: 'ebooks',
        attributes: { files: 24, format: 'docx', language: 'english' }
      }
    ],
    services: [
      {
        serviceName: 'Business Process Audit',
        description: 'Gap analysis and process optimization roadmap.',
        category: 'consulting_firm',
        subcategory: 'business_consulting',
        price: 14999,
        location: 'both'
      },
      {
        serviceName: 'CRM Implementation Support',
        description: 'Configuration and onboarding for CRM deployment.',
        category: 'professional_service',
        subcategory: 'it_support',
        price: 11999,
        location: 'remote'
      },
      {
        serviceName: 'Quarterly Growth Consulting',
        description: 'Data-backed growth planning with KPI reviews.',
        category: 'consulting_firm',
        subcategory: 'financial_consulting',
        price: 24999,
        location: 'both'
      }
    ]
  }
];

const randomDigits = (length) => {
  let value = '';
  while (value.length < length) {
    value += Math.floor(Math.random() * 10);
  }
  return value.slice(0, length);
};

const createPhone = () => `9${randomDigits(9)}`;

const createEmail = (shopKey, suffix) => `${shopKey}.${suffix}.${randomDigits(4)}@mailinator.com`;

const jsonHeaders = {
  'Content-Type': 'application/json'
};

const callApi = async (path, { method = 'GET', body, token } = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      ...jsonHeaders,
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    const message = data?.message || `HTTP ${response.status}`;
    throw new Error(`${method} ${path} failed: ${message}\n${JSON.stringify(data)}`);
  }

  return data;
};

const runSeedForShop = async (seed, index) => {
  const suffix = `${Date.now()}${index}${randomDigits(3)}`;
  const email = createEmail(seed.key, suffix);
  const phone = createPhone();

  const registerPayload = {
    fullName: seed.fullName,
    email,
    phone,
    password: DEFAULT_PASSWORD,
    spaceName: seed.spaceName,
    spaceType: seed.spaceType,
    categories: seed.categories,
    subcategories: seed.subcategories
  };

  const registerRes = await callApi('/api/auth/register', {
    method: 'POST',
    body: registerPayload
  });

  const otp = registerRes?.otp?.email?.otpPreview;
  if (!otp) {
    throw new Error(`Email OTP preview missing for ${seed.spaceName}`);
  }

  const verifyRes = await callApi('/api/auth/verify-otp', {
    method: 'POST',
    body: { email, otp }
  });

  const token = verifyRes?.token;
  if (!token) {
    throw new Error(`Auth token missing after OTP verification for ${seed.spaceName}`);
  }

  await callApi('/api/profile/me', {
    method: 'PUT',
    token,
    body: {
      fullName: seed.fullName,
      emailAddress: email,
      phoneNumber: phone,
      dateOfBirth: '1993-08-15',
      gender: seed.gender,
      nationality: seed.nationality,
      alternateContactNumber: `8${randomDigits(9)}`,
      address: {
        country: 'IN',
        state: seed.state,
        city: seed.city,
        postalCode: seed.pincode,
        fullAddressLine: `Unit ${index + 1}, Market Street, ${seed.city}`
      },
      shortBio: seed.shortBio,
      socialMediaLinks: [`https://instagram.com/${seed.key}`, `https://facebook.com/${seed.key}`]
    }
  });

  await callApi('/api/shop/me', {
    method: 'PUT',
    token,
    body: {
      spaceName: seed.spaceName,
      shopLogo: `https://picsum.photos/seed/${seed.key}-logo/400/400`,
      coverBannerImage: `https://picsum.photos/seed/${seed.key}-banner/1200/400`,
      shopDescription: `${seed.spaceName} serves ${seed.subcategories.join(', ')} clients with premium quality offerings.`,
      establishedYear: 2019,
      businessEmail: email,
      businessPhone: phone,
      customerSupportNumber: `7${randomDigits(9)}`,
      shopImages: [
        `https://picsum.photos/seed/${seed.key}-gallery-1/1200/800`,
        `https://picsum.photos/seed/${seed.key}-gallery-2/1200/800`
      ],
      locationType: seed.locationType,
      categories: seed.categories,
      subcategories: seed.subcategories,
      storeAddress: {
        country: 'IN',
        state: seed.state,
        city: seed.city,
        pincode: seed.pincode,
        fullAddress: `Plot ${120 + index}, Business Avenue, ${seed.city}`
      },
      operatingHours: {
        openingTime: '09:00',
        closingTime: '19:00',
        workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
        holidayMode: false
      }
    }
  });

  await callApi('/api/business-details/me', {
    method: 'PUT',
    token,
    body: {
      ownerName: seed.fullName,
      legalFullName: seed.fullName,
      dateOfBirth: '1993-08-15',
      businessLegalName: `${seed.spaceName} Pvt Ltd`,
      taxRegistrationNumber: `GSTIN${randomDigits(10)}`,
      businessRegistrationNumber: `BRN${randomDigits(10)}`,
      businessType: seed.spaceType,
      businessContactEmail: email,
      businessContactPhone: phone,
      residentialAddress: `House ${index + 10}, ${seed.city}`,
      businessAddress: `Plot ${120 + index}, Business Avenue, ${seed.city}`,
      registeredOfficeAddress: `Plot ${120 + index}, Business Avenue, ${seed.city}`,
      employeeCount: 12 + index,
      annualTurnoverBand: '10L-50L',
      websiteUrl: `https://${seed.key}.example.com`,
      gstRegistered: true,
      onboardingCompletedBy: 'seed-script'
    }
  });

  await callApi('/api/profile/payment-details', {
    method: 'PUT',
    token,
    body: {
      bankAccounts: [
        {
          accountHolderName: seed.fullName,
          bankName: 'State Bank of India',
          accountNumber: `22${randomDigits(10)}`,
          ifscCode: 'SBIN0001234',
          branchName: `${seed.city} Main`,
          accountType: 'current'
        }
      ],
      upi: {
        idHolderName: seed.fullName,
        upiId: `${seed.key}${randomDigits(3)}@okaxis`
      },
      paypal: {
        accountHolderName: seed.fullName,
        paypalId: `${seed.key}.${randomDigits(3)}@paypalmail.com`
      }
    }
  });

  const createdProductIds = [];
  for (const [productIndex, product] of seed.products.entries()) {
    const productRes = await callApi('/api/products', {
      method: 'POST',
      token,
      body: {
        productName: product.productName,
        description: product.description,
        category: product.category,
        subcategory: product.subcategory,
        images: [`https://picsum.photos/seed/${seed.key}-product-${productIndex + 1}/800/600`],
        status: 'active',
        attributes: {
          ...product.attributes,
          seededAt: new Date().toISOString(),
          shopType: seed.spaceType
        }
      }
    });

    createdProductIds.push(productRes?.product?.product_id || productRes?.product?._id || null);
  }

  const createdServiceIds = [];
  for (const [serviceIndex, service] of seed.services.entries()) {
    const serviceRes = await callApi('/api/services', {
      method: 'POST',
      token,
      body: {
        serviceName: service.serviceName,
        description: service.description,
        category: service.category,
        subcategory: service.subcategory,
        price: service.price,
        location: service.location,
        images: [`https://picsum.photos/seed/${seed.key}-service-${serviceIndex + 1}/800/600`],
        status: 'active',
        attributes: {
          seededAt: new Date().toISOString(),
          shopType: seed.spaceType,
          mode: service.location
        }
      }
    });

    createdServiceIds.push(serviceRes?.service?.service_id || serviceRes?.service?._id || null);
  }

  const productList = await callApi('/api/products', {
    method: 'GET',
    token
  });

  const serviceList = await callApi('/api/services', {
    method: 'GET',
    token
  });

  return {
    shopName: seed.spaceName,
    spaceType: seed.spaceType,
    email,
    phone,
    userId: registerRes?.ids?.user_id || verifyRes?.seller?.user_id || null,
    shopId: registerRes?.ids?.shop_id || verifyRes?.seller?.shop_id || null,
    productsInserted: createdProductIds.length,
    servicesInserted: createdServiceIds.length,
    totalProductsForShop: productList?.total ?? null,
    totalServicesForShop: serviceList?.total ?? null,
    productIds: createdProductIds,
    serviceIds: createdServiceIds
  };
};

const run = async () => {
  const startedAt = new Date().toISOString();
  const summary = [];

  for (const [index, seed] of shopSeeds.entries()) {
    const shopSummary = await runSeedForShop(seed, index);
    summary.push(shopSummary);
  }

  console.log(
    JSON.stringify(
      {
        message: 'Seed completed successfully',
        apiBaseUrl: API_BASE_URL,
        startedAt,
        finishedAt: new Date().toISOString(),
        totals: {
          shopsCreated: summary.length,
          productsCreated: summary.reduce((acc, item) => acc + item.productsInserted, 0),
          servicesCreated: summary.reduce((acc, item) => acc + item.servicesInserted, 0)
        },
        shops: summary
      },
      null,
      2
    )
  );
};

run().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
