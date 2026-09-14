import 'dotenv/config';
import mongoose from 'mongoose';

const SELLER_MONGO_URL = process.env.SELLER_MONGO_DATABASE_URL;
const SELLER_DB_NAME = process.env.SELLER_MONGO_DATABASE_NAME || 'opentrade_seller_db';

const shopsData = [
  {
    sellerId: 'seller_hybrid_apexev',
    shopId: 'shop_hybrid_apexev_01',
    spaceName: 'Apex Mobility & EV Solutions',
    spaceType: 'hybrid_seller',
    categories: ['business_seller', 'local_service'],
    subcategories: ['specialty_store', 'automotive', 'repair_maintenance'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1558441719-2347b7378d5d?auto=format&fit=crop&w=1600&q=80',
    ownerPhotoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
    shopImages: [
      'https://images.unsplash.com/photo-1558441719-2347b7378d5d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=800&q=80'
    ],
    shopDescription: 'Integrated smart electric vehicle hub offering cutting-edge electric scooters, high-speed wallbox chargers, smart LFP battery packs, combined with professional EV diagnostics, certified battery balancing, and 24/7 roadside assistance.',
    establishedYear: 2020,
    businessEmail: 'info@apexmobility.in',
    businessPhone: '+919876543214',
    customerSupportNumber: '+918049875500',
    locationType: 'both',
    storeAddress: {
      addressLine1: 'Apex EV Experience Centre & Service Hub, Plot 42, 5th Block',
      addressLine2: 'Koramangala Industrial Area',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560095',
      country: 'India',
      fullAddress: 'Apex EV Experience Centre & Service Hub, Plot 42, 5th Block, Koramangala Industrial Area, Bengaluru, Karnataka 560095, India'
    },
    operatingHours: {
      monday: { open: '09:00', close: '20:00', closed: false },
      tuesday: { open: '09:00', close: '20:00', closed: false },
      wednesday: { open: '09:00', close: '20:00', closed: false },
      thursday: { open: '09:00', close: '20:00', closed: false },
      friday: { open: '09:00', close: '20:00', closed: false },
      saturday: { open: '09:00', close: '19:00', closed: false },
      sunday: { open: '10:00', close: '16:00', closed: false }
    },
    holidayMode: false,
    status: 'active'
  },
  {
    sellerId: 'seller_hybrid_greenveda',
    shopId: 'shop_hybrid_greenveda_01',
    spaceName: 'GreenVeda Botanicals & Ayurvedic Clinic',
    spaceType: 'hybrid_seller',
    categories: ['private_label', 'professional_service'],
    subcategories: ['own_brand', 'd2c_brand', 'healthcare'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1608248597359-5f215e4401c1?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1600&q=80',
    ownerPhotoUrl: 'https://images.unsplash.com/photo-1594824813598-8c105021c322?auto=format&fit=crop&w=600&q=80',
    shopImages: [
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1608248597359-5f215e4401c1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512290900672-1f02a0a8ff01?auto=format&fit=crop&w=800&q=80'
    ],
    shopDescription: 'Holistic Ayurvedic health center formulating organic herbal remedies, cold-pressed therapeutic oils, and rasayana wellness jams, paired with authentic Nadi Pariksha pulse diagnosis, Shirodhara therapy, and clinical panchakarma consultations.',
    establishedYear: 2018,
    businessEmail: 'contact@greenvedawellness.com',
    businessPhone: '+919876543215',
    customerSupportNumber: '+918025218899',
    locationType: 'both',
    storeAddress: {
      addressLine1: 'GreenVeda Healing Sanctuary & Apothecary, 842 12th Main Road',
      addressLine2: 'Indiranagar 2nd Stage',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
      fullAddress: 'GreenVeda Healing Sanctuary & Apothecary, 842 12th Main Road, Indiranagar 2nd Stage, Bengaluru, Karnataka 560038, India'
    },
    operatingHours: {
      monday: { open: '08:30', close: '19:30', closed: false },
      tuesday: { open: '08:30', close: '19:30', closed: false },
      wednesday: { open: '08:30', close: '19:30', closed: false },
      thursday: { open: '08:30', close: '19:30', closed: false },
      friday: { open: '08:30', close: '19:30', closed: false },
      saturday: { open: '09:00', close: '18:00', closed: false },
      sunday: { open: '09:00', close: '14:00', closed: false }
    },
    holidayMode: false,
    status: 'active'
  }
];

const shippingSettingsData = [
  {
    seller_id: 'seller_hybrid_apexev',
    free_shipping_threshold: 4999,
    flat_rate: 199,
    handling_fee: 50,
    origin_address: {
      street: 'Plot 42, 5th Block, Koramangala Industrial Area',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      postal_code: '560095'
    },
    shipping_zones: [
      {
        zone_name: 'Karnataka & South India Express',
        regions: ['Karnataka', 'Tamil Nadu', 'Kerala', 'Telangana', 'Andhra Pradesh'],
        shipping_methods: [
          { method_name: 'Standard Secure Road Freight', cost: 199, estimated_days_min: 2, estimated_days_max: 4, is_active: true },
          { method_name: 'Doorstep Technician Vehicle Delivery', cost: 799, estimated_days_min: 1, estimated_days_max: 2, is_active: true }
        ]
      },
      {
        zone_name: 'All-India EV Transit',
        regions: ['Rest of India'],
        shipping_methods: [
          { method_name: 'Safe Heavy Cargo Transport', cost: 499, estimated_days_min: 4, estimated_days_max: 7, is_active: true }
        ]
      }
    ],
    package_dimensions: {
      max_weight: 120.0,
      max_length: 190.0,
      max_width: 80.0,
      max_height: 120.0,
      dimension_unit: 'cm',
      weight_unit: 'kg'
    },
    is_active: true
  },
  {
    seller_id: 'seller_hybrid_greenveda',
    free_shipping_threshold: 999,
    flat_rate: 49,
    handling_fee: 0,
    origin_address: {
      street: '842 12th Main Road, Indiranagar 2nd Stage',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      postal_code: '560038'
    },
    shipping_zones: [
      {
        zone_name: 'Pan-India Eco Parcel Delivery',
        regions: ['All India'],
        shipping_methods: [
          { method_name: 'Eco-Friendly Standard Delivery', cost: 49, estimated_days_min: 3, estimated_days_max: 5, is_active: true },
          { method_name: 'Priority Air Express Courier', cost: 99, estimated_days_min: 1, estimated_days_max: 2, is_active: true }
        ]
      }
    ],
    package_dimensions: {
      max_weight: 15.0,
      max_length: 40.0,
      max_width: 30.0,
      max_height: 30.0,
      dimension_unit: 'cm',
      weight_unit: 'kg'
    },
    is_active: true
  }
];

const serviceProvidersData = [
  {
    provider_id: 'prov_hybrid_apexev_01',
    seller_id: 'seller_hybrid_apexev',
    spaceName: 'Apex Mobility & EV Solutions',
    spaceType: 'hybrid_seller',
    categories: ['business_seller', 'local_service'],
    subcategories: ['specialty_store', 'automotive', 'repair_maintenance'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1558441719-2347b7378d5d?auto=format&fit=crop&w=1600&q=80',
    shopDescription: 'Integrated smart electric vehicle hub offering cutting-edge electric mobility hardware and factory-certified technical service engineers.',
    establishedYear: 2020,
    businessEmail: 'service@apexmobility.in',
    businessPhone: '+919876543214',
    locationType: 'both',
    serviceCapacity: 15,
    operatingHours: {
      monday: { open: '09:00', close: '20:00', closed: false },
      tuesday: { open: '09:00', close: '20:00', closed: false },
      wednesday: { open: '09:00', close: '20:00', closed: false },
      thursday: { open: '09:00', close: '20:00', closed: false },
      friday: { open: '09:00', close: '20:00', closed: false },
      saturday: { open: '09:00', close: '19:00', closed: false },
      sunday: { open: '10:00', close: '16:00', closed: false }
    },
    holidayMode: false,
    status: 'active',
    is_deleted: false
  },
  {
    provider_id: 'prov_hybrid_greenveda_01',
    seller_id: 'seller_hybrid_greenveda',
    spaceName: 'GreenVeda Botanicals & Ayurvedic Clinic',
    spaceType: 'hybrid_seller',
    categories: ['private_label', 'professional_service'],
    subcategories: ['own_brand', 'd2c_brand', 'healthcare'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1608248597359-5f215e4401c1?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1600&q=80',
    shopDescription: 'Holistic Ayurvedic health center combining small-batch artisanal herbal formulations with clinical Nadi Pariksha and Panchakarma therapies.',
    establishedYear: 2018,
    businessEmail: 'clinic@greenvedawellness.com',
    businessPhone: '+919876543215',
    locationType: 'both',
    serviceCapacity: 8,
    operatingHours: {
      monday: { open: '08:30', close: '19:30', closed: false },
      tuesday: { open: '08:30', close: '19:30', closed: false },
      wednesday: { open: '08:30', close: '19:30', closed: false },
      thursday: { open: '08:30', close: '19:30', closed: false },
      friday: { open: '08:30', close: '19:30', closed: false },
      saturday: { open: '09:00', close: '18:00', closed: false },
      sunday: { open: '09:00', close: '14:00', closed: false }
    },
    holidayMode: false,
    status: 'active',
    is_deleted: false
  }
];

const productsData = [
  // Apex Mobility Physical Products
  {
    product_id: 'prod_apex_scooter_01',
    shopId: 'shop_hybrid_apexev_01',
    productName: 'Apex Volt-X Smart Connected Electric Scooter (120km Range)',
    description: 'High-performance connected electric two-wheeler with 4.2 kW PMSM motor, removable 60V IP67 lithium battery, 7-inch touchscreen navigation dash, keyless NFC start, and regenerative braking.',
    images: [
      'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558441719-2347b7378d5d?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'Apex Volt-X',
      motorPower: '4.2 kW Peak Power',
      certifiedRange: '120 km (Eco Mode)',
      topSpeed: '85 km/h',
      batteryType: 'Removable Smart LFP 3.1 kWh',
      chargingTime: '3.5 Hours (0-80%)',
      sellerType: 'business_seller',
      category: 'specialty_store',
      subcategory: 'automotive'
    }
  },
  {
    product_id: 'prod_apex_wallbox_02',
    shopId: 'shop_hybrid_apexev_01',
    productName: 'Apex TurboCharge 7.4kW Smart EV AC Wallbox Home Charger',
    description: 'Fast Type-2 universal EV charging station for residential and commercial parking. Features WiFi/Bluetooth mobile app scheduling, dynamic load management, RFID access control, and weather-resistant IP65 casing.',
    images: [
      'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'Apex ChargeCore',
      outputPower: '7.4 kW Single Phase (32A)',
      connectorType: 'IEC 62196 Type 2 with 5m Cable',
      connectivity: 'Wi-Fi, Bluetooth & OCPP 1.6J',
      safetyRating: 'IP65 Weatherproof & IK10 Impact Proof',
      sellerType: 'business_seller',
      category: 'specialty_store',
      subcategory: 'automotive'
    }
  },
  {
    product_id: 'prod_apex_battery_03',
    shopId: 'shop_hybrid_apexev_01',
    productName: 'Apex UltraSafe Smart LFP Modular Battery Pack 60V 30Ah',
    description: 'Automotive-grade Grade-A Lithium Iron Phosphate (LiFePO4) battery pack with intelligent CAN-bus active BMS, overcharge/thermal protection, and 2,500+ deep cycle lifespan.',
    images: [
      'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'Apex PowerCell',
      chemistry: 'LiFePO4 (Lithium Iron Phosphate)',
      nominalVoltage: '60V',
      capacity: '30Ah (1.8 kWh)',
      cycleLife: '2,500+ Cycles to 80% DoD',
      sellerType: 'business_seller',
      category: 'specialty_store',
      subcategory: 'repair_maintenance'
    }
  },

  // GreenVeda Botanicals Physical Products
  {
    product_id: 'prod_gv_elixir_01',
    shopId: 'shop_hybrid_greenveda_01',
    productName: 'Organic Mahabhringraj & Brahmi Scalp Rejuvenation Elixir (200ml)',
    description: 'Slow-infused artisanal hair oil boiled in pure cold-pressed sesame oil with 18 hand-foraged Himalayan herbs including Brahmi, Bhringraj, Amla, and Hibiscus to strengthen roots and reduce stress.',
    images: [
      'https://images.unsplash.com/photo-1608248597359-5f215e4401c1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512290900672-1f02a0a8ff01?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'GreenVeda Apothecary',
      volume: '200 ml',
      ingredients: ['Bhringraj', 'Brahmi', 'Amla', 'Cold-pressed Sesame Oil', 'Vetiver'],
      certifications: ['AYUSH Certified', 'GMP Certified', '100% Organic'],
      sellerType: 'private_label',
      category: 'own_brand',
      subcategory: 'healthcare'
    }
  },
  {
    product_id: 'prod_gv_ojas_02',
    shopId: 'shop_hybrid_greenveda_01',
    productName: 'Gold-Infused Saffron & Organic Ashwagandha Ojas Jam (500g)',
    description: 'Classical Ayurvedic rasayana prepared with wild forest honey, A2 Gir cow bilona ghee, Kashmiri Mogra saffron, and Shodhita Swarna Bhasma (microfine 24K gold foil) for vital immunity and mental clarity.',
    images: [
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'GreenVeda Rasayana',
      netWeight: '500g',
      keyActives: ['Kashmiri Saffron', 'KSM-66 Ashwagandha', 'A2 Gir Cow Ghee', 'Swarna Bhasma'],
      dietaryPreference: 'Vegetarian, Preservative Free',
      sellerType: 'private_label',
      category: 'own_brand',
      subcategory: 'healthcare'
    }
  },
  {
    product_id: 'prod_gv_kansa_03',
    shopId: 'shop_hybrid_greenveda_01',
    productName: 'Artisan Bronze Kansa Wand Ayurvedic Facial Ritual Set',
    description: 'Pure copper-tin alloy (Kansa) balancing wand handcrafted by heritage coppersmiths with a hand-carved teakwood grip. Accompanied by 30ml pure Kumkumadi Tailam for lymphatic drainage and radiant glow.',
    images: [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'GreenVeda Rituals',
      material: 'Heritage Kansa Metal (Bronze) & Natural Teakwood',
      includes: 'Kansa Wand + 30ml Kumkumadi Tailam Face Oil + Cotton Storage Pouch',
      benefits: 'Lymphatic Drainage, Marma Point Stimulation, Skin Detoxification',
      sellerType: 'private_label',
      category: 'd2c_brand',
      subcategory: 'healthcare'
    }
  }
];

const priceInventoryData = [
  // Apex Mobility Goods
  {
    shopId: 'shop_hybrid_apexev_01',
    productId: 'prod_apex_scooter_01',
    pricing: {
      currency: 'INR',
      listPrice: 84999,
      salePrice: 74999,
      costPrice: 58000,
      discountPercentage: 11.76,
      taxRate: 5 // EV tax incentive
    },
    inventory: {
      skuCode: 'SKU-APEX-VX120-BLK',
      availableStock: 18,
      reservedStock: 2,
      lowStockThreshold: 5,
      stockStatus: 'in_stock',
      warehouseLocation: 'Apex Koramangala Hub, Floor 1'
    },
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_hybrid_apexev_01',
    productId: 'prod_apex_wallbox_02',
    pricing: {
      currency: 'INR',
      listPrice: 34000,
      salePrice: 28500,
      costPrice: 21000,
      discountPercentage: 16.18,
      taxRate: 18
    },
    inventory: {
      skuCode: 'SKU-APEX-WB74-PRO',
      availableStock: 35,
      reservedStock: 3,
      lowStockThreshold: 8,
      stockStatus: 'in_stock',
      warehouseLocation: 'Apex Koramangala Hub, Bay 3'
    },
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_hybrid_apexev_01',
    productId: 'prod_apex_battery_03',
    pricing: {
      currency: 'INR',
      listPrice: 26500,
      salePrice: 22999,
      costPrice: 17500,
      discountPercentage: 13.21,
      taxRate: 18
    },
    inventory: {
      skuCode: 'SKU-APEX-BAT-6030',
      availableStock: 22,
      reservedStock: 1,
      lowStockThreshold: 4,
      stockStatus: 'in_stock',
      warehouseLocation: 'Apex Koramangala Hub, Clean Room B'
    },
    status: 'active',
    updatedBy: 'system_seed'
  },

  // GreenVeda Botanicals Goods
  {
    shopId: 'shop_hybrid_greenveda_01',
    productId: 'prod_gv_elixir_01',
    pricing: {
      currency: 'INR',
      listPrice: 1599,
      salePrice: 1299,
      costPrice: 520,
      discountPercentage: 18.76,
      taxRate: 12
    },
    inventory: {
      skuCode: 'SKU-GV-ELX-200ML',
      availableStock: 120,
      reservedStock: 8,
      lowStockThreshold: 20,
      stockStatus: 'in_stock',
      warehouseLocation: 'GreenVeda Apothecary Room A, Rack 1'
    },
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_hybrid_greenveda_01',
    productId: 'prod_gv_ojas_02',
    pricing: {
      currency: 'INR',
      listPrice: 2199,
      salePrice: 1750,
      costPrice: 850,
      discountPercentage: 20.42,
      taxRate: 12
    },
    inventory: {
      skuCode: 'SKU-GV-OJAS-500G',
      availableStock: 75,
      reservedStock: 5,
      lowStockThreshold: 15,
      stockStatus: 'in_stock',
      warehouseLocation: 'GreenVeda Apothecary Room A, Rack 3'
    },
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_hybrid_greenveda_01',
    productId: 'prod_gv_kansa_03',
    pricing: {
      currency: 'INR',
      listPrice: 2999,
      salePrice: 2499,
      costPrice: 1200,
      discountPercentage: 16.67,
      taxRate: 12
    },
    inventory: {
      skuCode: 'SKU-GV-KANSA-SET',
      availableStock: 45,
      reservedStock: 2,
      lowStockThreshold: 10,
      stockStatus: 'in_stock',
      warehouseLocation: 'GreenVeda Vault, Shelf 2'
    },
    status: 'active',
    updatedBy: 'system_seed'
  }
];

const skuData = [
  {
    shopId: 'shop_hybrid_apexev_01',
    productId: 'prod_apex_scooter_01',
    skuCode: 'SKU-APEX-VX120-BLK',
    barcode: '8906001234501',
    weightKg: 85.0,
    dimensionsCm: { length: 185.0, width: 70.0, height: 115.0 },
    status: 'active'
  },
  {
    shopId: 'shop_hybrid_apexev_01',
    productId: 'prod_apex_wallbox_02',
    skuCode: 'SKU-APEX-WB74-PRO',
    barcode: '8906001234502',
    weightKg: 5.5,
    dimensionsCm: { length: 35.0, width: 25.0, height: 14.0 },
    status: 'active'
  },
  {
    shopId: 'shop_hybrid_apexev_01',
    productId: 'prod_apex_battery_03',
    skuCode: 'SKU-APEX-BAT-6030',
    barcode: '8906001234503',
    weightKg: 14.2,
    dimensionsCm: { length: 28.0, width: 18.0, height: 22.0 },
    status: 'active'
  },
  {
    shopId: 'shop_hybrid_greenveda_01',
    productId: 'prod_gv_elixir_01',
    skuCode: 'SKU-GV-ELX-200ML',
    barcode: '8906001234504',
    weightKg: 0.35,
    dimensionsCm: { length: 6.0, width: 6.0, height: 18.0 },
    status: 'active'
  },
  {
    shopId: 'shop_hybrid_greenveda_01',
    productId: 'prod_gv_ojas_02',
    skuCode: 'SKU-GV-OJAS-500G',
    barcode: '8906001234505',
    weightKg: 0.75,
    dimensionsCm: { length: 10.0, width: 10.0, height: 12.0 },
    status: 'active'
  },
  {
    shopId: 'shop_hybrid_greenveda_01',
    productId: 'prod_gv_kansa_03',
    skuCode: 'SKU-GV-KANSA-SET',
    barcode: '8906001234506',
    weightKg: 0.55,
    dimensionsCm: { length: 16.0, width: 12.0, height: 6.0 },
    status: 'active'
  }
];

const servicesData = [
  // Apex Mobility Services
  {
    service_id: 'srv_apex_amc_01',
    shopId: 'shop_hybrid_apexev_01',
    serviceName: 'Comprehensive Annual EV Maintenance & Telematics AMC',
    description: '360-degree electric vehicle annual health package. Includes 4 quarterly multi-point inspections, controller firmware flashes, brake disc & caliper servicing, coolant level checks, suspension tuning, and 24/7 telematics health monitoring.',
    category: 'local_service',
    subcategory: 'repair_maintenance',
    price: 4999,
    location: 'Apex Koramangala Hub / Doorstep Inspection',
    images: [
      'https://images.unsplash.com/photo-1558441719-2347b7378d5d?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      planValidity: '12 Months (4 Scheduled Inspections)',
      coverage: 'Motor, Controller, Brakes, Wiring Harness, Telematics',
      guarantee: 'Priority Workshop Booking & Free Loaner Scooter During Service'
    }
  },
  {
    service_id: 'srv_apex_bms_02',
    shopId: 'shop_hybrid_apexev_01',
    serviceName: 'Automotive Battery Pack Health & BMS Active Balancing Diagnostic',
    description: 'Precision lithium cell diagnostic using automated 16-channel cycle analyzers. Identifies degraded cells, recalibrates state-of-health (SoH), balances individual cell voltages, and restores battery range.',
    category: 'local_service',
    subcategory: 'automotive',
    price: 1499,
    location: 'Apex Koramangala Hub Workshop',
    images: [
      'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      duration: '90 Minutes',
      deliverable: 'Certified Battery Health Certificate (SoH & Internal Resistance Graph)',
      technicianCertification: 'High Voltage EV Safety Certified'
    }
  },
  {
    service_id: 'srv_apex_assist_03',
    shopId: 'shop_hybrid_apexev_01',
    serviceName: '24/7 On-Demand EV Roadside Assistance & Mobile Top-up Charging',
    description: 'Emergency roadside support across Bengaluru urban area. Rapid-dispatch service van equipped with mobile DC fast charger (provides 20km emergency range in 15 mins), puncture repair, and hydraulic flatbed towing.',
    category: 'local_service',
    subcategory: 'automotive',
    price: 999,
    location: 'On-Demand / Across Bengaluru Urban',
    images: [
      'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      averageResponseTime: '35 Minutes',
      includedEmergencyCharge: 'Up to 20 km Range Top-up',
      coverageRadius: 'Bengaluru Bruhat Mahanagara Palike (BBMP) Limits'
    }
  },

  // GreenVeda Botanicals Services
  {
    service_id: 'srv_gv_nadi_01',
    shopId: 'shop_hybrid_greenveda_01',
    serviceName: 'Traditional Nadi Pariksha Ayurvedic Pulse Diagnosis & Consultation',
    description: 'In-depth diagnostic assessment by certified Ayurvedic Vaidyas. Evaluates Vata, Pitta, and Kapha bio-energetic balances through three-finger radial pulse reading, followed by a personalized herbal formulation protocol and lifestyle guide.',
    category: 'professional_service',
    subcategory: 'healthcare',
    price: 1500,
    location: 'GreenVeda Sanctuary Indiranagar / Tele-Ayurveda',
    images: [
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      duration: '45 Minutes',
      practitioner: 'Dr. Meera Nambiar (BAMS, MD Ayurveda)',
      deliverable: 'Prakriti & Vikriti Dosha Analysis Report + Custom Diet Roadmap'
    }
  },
  {
    service_id: 'srv_gv_abhyanga_02',
    shopId: 'shop_hybrid_greenveda_01',
    serviceName: 'Therapeutic Full-Body Medicated Herbal Abhyanga & Herbal Swedana',
    description: 'Classical full-body synchronized massage with warm dosha-specific medicated oils infused with Bala, Ashwagandha, and Shatavari, concluding with therapeutic herbal steam bath (Swedana) for deep tissue detoxification.',
    category: 'professional_service',
    subcategory: 'healthcare',
    price: 2800,
    location: 'GreenVeda Healing Sanctuary, Indiranagar',
    images: [
      'https://images.unsplash.com/photo-1512290900672-1f02a0a8ff01?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      duration: '75 Minutes (60 mins Abhyanga + 15 mins Steam Swedana)',
      oilsUsed: 'Cold-pressed Sesame, Mahanarayana Tailam, Dhanwantaram Tailam',
      facilities: 'Private Teakwood Droni Tables & Individual Steam Chambers'
    }
  },
  {
    service_id: 'srv_gv_shiro_03',
    shopId: 'shop_hybrid_greenveda_01',
    serviceName: 'Authentic Shirodhara Medicated Oil Therapy for Stress & Sleep Restoration',
    description: 'Profound neurological relaxation therapy where a continuous stream of lukewarm Brahmi and Ksheerabala herbal oil is rhythmically poured over the forehead (Ajna Chakra) to calm mental fatigue, insomnia, and chronic anxiety.',
    category: 'professional_service',
    subcategory: 'healthcare',
    price: 3500,
    location: 'GreenVeda Healing Sanctuary, Indiranagar',
    images: [
      'https://images.unsplash.com/photo-1608248597359-5f215e4401c1?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      duration: '60 Minutes',
      oilQuantity: '2.5 Litres Fresh Medicated Herbal Decoction Oil',
      benefits: 'Calms Vata In Central Nervous System, Enhances Deep REM Sleep'
    }
  }
];

const pricePoliciesData = [
  // Apex Mobility Services Policies
  {
    shopId: 'shop_hybrid_apexev_01',
    serviceId: 'srv_apex_amc_01',
    pricing: {
      currency: 'INR',
      listPrice: 6500,
      salePrice: 4999,
      taxRate: 18,
      advancePaymentPercent: 20,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 48,
      cancellationFeeType: 'percentage',
      cancellationFeeValue: 10,
      rescheduleAllowed: true,
      rescheduleWindowHours: 24,
      refundPolicyText: 'Full refund within 7 days if no scheduled inspections or emergency callouts have been utilized.',
      termsAndConditions: 'AMC applies to single registered vehicle chassis number. Consumables like brake pads billed with 15% subscriber discount.'
    },
    packages: [
      { packageName: 'Essential EV Annual Care', description: '4 periodic inspections and battery health checkups', price: 4999, durationDays: 365, maxBookings: 20, isActive: true },
      { packageName: 'Platinum EV Fleet & Commuter AMC', description: 'Essential AMC + Unlimited Free Puncture Repairs & 3 Free Roadside Assistance Callouts', price: 7999, durationDays: 365, maxBookings: 10, isActive: true }
    ],
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_hybrid_apexev_01',
    serviceId: 'srv_apex_bms_02',
    pricing: {
      currency: 'INR',
      listPrice: 1999,
      salePrice: 1499,
      taxRate: 18,
      advancePaymentPercent: 0,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 12,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 150,
      rescheduleAllowed: true,
      rescheduleWindowHours: 4,
      refundPolicyText: 'Free cancellation up to 12 hours prior to scheduled bay time.',
      termsAndConditions: 'Please bring battery with at least 20% state-of-charge for baseline diagnostic testing.'
    },
    packages: [],
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_hybrid_apexev_01',
    serviceId: 'srv_apex_assist_03',
    pricing: {
      currency: 'INR',
      listPrice: 1499,
      salePrice: 999,
      taxRate: 18,
      advancePaymentPercent: 0,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 1,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 250,
      rescheduleAllowed: false,
      rescheduleWindowHours: 0,
      refundPolicyText: 'Dispatch fee non-refundable once breakdown vehicle departs hub.',
      termsAndConditions: 'Emergency charging provides up to 20 km range. Flatbed towing included for distances up to 15 km to nearest charging station or service hub.'
    },
    packages: [],
    status: 'active',
    updatedBy: 'system_seed'
  },

  // GreenVeda Botanicals Services Policies
  {
    shopId: 'shop_hybrid_greenveda_01',
    serviceId: 'srv_gv_nadi_01',
    pricing: {
      currency: 'INR',
      listPrice: 1800,
      salePrice: 1500,
      taxRate: 0, // Healthcare exempt
      advancePaymentPercent: 25,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 24,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 200,
      rescheduleAllowed: true,
      rescheduleWindowHours: 6,
      refundPolicyText: 'Full refund if cancelled at least 24 hours prior to clinical appointment.',
      termsAndConditions: 'For accurate radial pulse analysis, avoid caffeine, smoking, or heavy meals 2.5 hours prior to the session.'
    },
    packages: [
      { packageName: 'Initial Diagnostic & Diet Protocol', description: 'Single 45-minute Nadi Pariksha and personalized regimen', price: 1500, durationDays: 1, maxBookings: 25, isActive: true },
      { packageName: '3-Month Chronic Wellness Transformation', description: 'Initial diagnosis + 5 follow-up pulse reviews and dosha adjustment consultations', price: 5500, durationDays: 90, maxBookings: 12, isActive: true }
    ],
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_hybrid_greenveda_01',
    serviceId: 'srv_gv_abhyanga_02',
    pricing: {
      currency: 'INR',
      listPrice: 3500,
      salePrice: 2800,
      taxRate: 0,
      advancePaymentPercent: 30,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 12,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 350,
      rescheduleAllowed: true,
      rescheduleWindowHours: 4,
      refundPolicyText: 'Refund granted if cancelled 12+ hours in advance.',
      termsAndConditions: 'Please notify our therapists of skin allergies, pregnancy, or acute fevers prior to session commencement.'
    },
    packages: [
      { packageName: 'Single Abhyanga & Swedana Rejuvenation', description: '75-minute full-body therapy with fresh herbal steam', price: 2800, durationDays: 1, maxBookings: 15, isActive: true },
      { packageName: '5-Session Detoxification Package', description: '5 scheduled therapies with therapeutic medicated herbal oils', price: 12500, durationDays: 45, maxBookings: 8, isActive: true }
    ],
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_hybrid_greenveda_01',
    serviceId: 'srv_gv_shiro_03',
    pricing: {
      currency: 'INR',
      listPrice: 4200,
      salePrice: 3500,
      taxRate: 0,
      advancePaymentPercent: 30,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 24,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 500,
      rescheduleAllowed: true,
      rescheduleWindowHours: 6,
      refundPolicyText: 'Full refund if cancelled 24 hours prior to session.',
      termsAndConditions: 'Medicated herbal oils are freshly prepared 3 hours before appointment time for maximum therapeutic potency.'
    },
    packages: [
      { packageName: 'Single Shirodhara Session', description: '60-minute stress-release therapy with warm Brahmi oil flow', price: 3500, durationDays: 1, maxBookings: 10, isActive: true },
      { packageName: '3-Day Deep Sleep & Neurological Calming Course', description: '3 consecutive days of Shirodhara for profound nervous system recovery', price: 9500, durationDays: 7, maxBookings: 5, isActive: true }
    ],
    status: 'active',
    updatedBy: 'system_seed'
  }
];

const servicePackagesData = [
  { package_id: 'pkg_apex_01', service_id: 'srv_apex_amc_01', packageName: 'Essential EV Annual Care', description: '4 periodic inspections and battery health checkups', discountPercentage: 15, status: 'active', is_deleted: false },
  { package_id: 'pkg_apex_02', service_id: 'srv_apex_amc_01', packageName: 'Platinum EV Fleet & Commuter AMC', description: 'Essential AMC + Unlimited Free Puncture Repairs & 3 Free Roadside Assistance Callouts', discountPercentage: 22, status: 'active', is_deleted: false },
  { package_id: 'pkg_gv_01', service_id: 'srv_gv_nadi_01', packageName: '3-Month Chronic Wellness Transformation', description: 'Initial diagnosis + 5 follow-up pulse reviews and dosha adjustment consultations', discountPercentage: 18, status: 'active', is_deleted: false },
  { package_id: 'pkg_gv_02', service_id: 'srv_gv_abhyanga_02', packageName: '5-Session Detoxification Package', description: '5 scheduled therapies with therapeutic medicated herbal oils', discountPercentage: 12, status: 'active', is_deleted: false }
];

const serviceAddonsData = [
  { addon_id: 'add_apex_01', service_id: 'srv_apex_amc_01', addonName: 'Doorstep Pickup & Return Valet', description: 'Convenient hydraulic carrier pickup from customer location and return post-service', price: 499, durationMinutes: 60, status: 'active', is_deleted: false },
  { addon_id: 'add_apex_02', service_id: 'srv_apex_bms_02', addonName: 'Motor Dyno & Throttle Controller Calibration', description: 'Chassis dynamometer testing and electronic throttle response tuning', price: 650, durationMinutes: 30, status: 'active', is_deleted: false },
  { addon_id: 'add_gv_01', service_id: 'srv_gv_nadi_01', addonName: 'Customized 30-Day Classical Herbal Churna Pack', description: 'Hand-compounded herbal powdered mixture tailored precisely to pulse findings', price: 850, durationMinutes: 15, status: 'active', is_deleted: false },
  { addon_id: 'add_gv_02', service_id: 'srv_gv_abhyanga_02', addonName: 'Netra Tarpana Herbal Ghee Eye Nourishment', description: 'Traditional eye rejuvenation bath with organic medicated Triphala ghee', price: 750, durationMinutes: 25, status: 'active', is_deleted: false }
];

const portfoliosData = [
  {
    sellerId: 'seller_hybrid_apexev',
    workSamples: [
      {
        id: 'ws_apex_01',
        title: 'Commercial Delivery Fleet EV Conversion & High-Speed Charging Hub',
        description: 'Deployed 150 custom-configured Volt-X electric scooters and 10 fast dual-gun wallbox chargers for a last-mile grocery logistics company in Bengaluru.',
        category: 'EV Fleet Solutions',
        clientName: 'SpeedySwift Logistics',
        completionDate: '2025-10-15',
        projectUrl: 'https://apexmobility.in/projects/fleet',
        coverImage: 'https://images.unsplash.com/photo-1558441719-2347b7378d5d?auto=format&fit=crop&w=800&q=80',
        tags: ['Electric Scooter', 'Fast Charging', 'Fleet AMC', 'BMS Telematics'],
        isFeatured: true
      },
      {
        id: 'ws_apex_02',
        title: 'Smart Solar-Coupled Residential EV Charging Infrastructure',
        description: 'Integrated rooftop solar PV arrays with smart load-balancing Apex Wallbox stations for an eco-luxury gated villa community.',
        category: 'Residential EV Infrastructure',
        clientName: 'Greenwood Villa Association',
        completionDate: '2025-07-28',
        projectUrl: 'https://apexmobility.in/projects/solar-ev',
        coverImage: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80',
        tags: ['Wallbox Charger', 'Solar Integration', 'Dynamic Load Management'],
        isFeatured: true
      }
    ],
    certifications: [
      {
        id: 'cert_apex_01',
        name: 'Automotive Research Association of India (ARAI) EV Homologation',
        issuingOrganization: 'ARAI Ministry of Heavy Industries',
        issueDate: '2021-06-15',
        expirationDate: '2027-06-15',
        hasNoExpiration: false,
        credentialId: 'ARAI-EV-HMLG-9941',
        credentialUrl: 'https://araiindia.com/certification',
        verificationStatus: 'verified'
      },
      {
        id: 'cert_apex_02',
        name: 'Certified High Voltage EV Powertrain & Battery Diagnostics Engineer',
        issuingOrganization: 'Automotive Skills Development Council (ASDC)',
        issueDate: '2020-11-20',
        hasNoExpiration: true,
        credentialId: 'ASDC-EV-DIAG-4810',
        verificationStatus: 'verified'
      }
    ],
    experiences: [
      {
        id: 'exp_apex_01',
        title: 'Founder & Chief Technology Officer',
        company: 'Apex Mobility & EV Solutions Pvt Ltd',
        employmentType: 'Full-time',
        location: 'Bengaluru, India',
        startDate: '2020-01-15',
        isCurrent: true,
        description: 'Pioneered modular swappable battery architecture, smart charging firmware, and end-to-end electric mobility service networks across Karnataka.',
        skills: ['EV Powertrain', 'BMS Engineering', 'Automotive Diagnostics', 'IoT Telematics']
      }
    ]
  },
  {
    sellerId: 'seller_hybrid_greenveda',
    workSamples: [
      {
        id: 'ws_gv_01',
        title: 'Integrative Panchakarma Chronic Arthritis Reversal Protocol',
        description: '6-month clinical cohort study treating 85 osteoarthritis patients with personalized Mahabhringraj-Dashamoola decoctions and clinical Abhyanga therapy with 91% reported pain reduction.',
        category: 'Clinical Ayurvedic Research',
        clientName: 'Ayurvedic Clinical Research Council',
        completionDate: '2025-09-10',
        projectUrl: 'https://greenvedawellness.com/research/arthritis',
        coverImage: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
        tags: ['Nadi Pariksha', 'Abhyanga', 'Arthritis Protocol', 'AYUSH'],
        isFeatured: true
      },
      {
        id: 'ws_gv_02',
        title: 'Organic Certified Seed-to-Bottle Hair Oil Supply Chain',
        description: 'Established fair-trade wild-harvest botanical network with Western Ghats tribal cooperatives producing certified pesticide-free Mahabhringraj elixir.',
        category: 'Artisanal Botanical Formulations',
        clientName: 'Western Ghats Herbal Collective',
        completionDate: '2025-04-12',
        projectUrl: 'https://greenvedawellness.com/supply-chain',
        coverImage: 'https://images.unsplash.com/photo-1608248597359-5f215e4401c1?auto=format&fit=crop&w=800&q=80',
        tags: ['Organic Farming', 'Cold-Pressed Extraction', 'GMP Certified'],
        isFeatured: true
      }
    ],
    certifications: [
      {
        id: 'cert_gv_01',
        name: 'Registered Ayurvedic Medical Practitioner (BAMS, MD Ayurveda)',
        issuingOrganization: 'Karnataka Ayurvedic and Unani Practitioners Board (KAUPB)',
        issueDate: '2012-08-01',
        hasNoExpiration: true,
        credentialId: 'KAUPB-BAMS-14902',
        credentialUrl: 'https://kaupb.karnataka.gov.in',
        verificationStatus: 'verified'
      },
      {
        id: 'cert_gv_02',
        name: 'AYUSH Standard Mark & Good Manufacturing Practices (GMP) Lab License',
        issuingOrganization: 'Ministry of AYUSH, Government of India',
        issueDate: '2018-03-22',
        expirationDate: '2028-03-22',
        hasNoExpiration: false,
        credentialId: 'AYUSH-GMP-KTK-2018-084',
        verificationStatus: 'verified'
      }
    ],
    experiences: [
      {
        id: 'exp_gv_01',
        title: 'Chief Vaidya & Managing Director',
        company: 'GreenVeda Botanicals and Wellness LLP',
        employmentType: 'Full-time',
        location: 'Bengaluru, India',
        startDate: '2018-05-01',
        isCurrent: true,
        description: 'Lead physician overseeing classical Panchakarma therapies, Nadi Pariksha diagnostic protocols, and proprietary organic botanical formulations.',
        skills: ['Nadi Pariksha', 'Panchakarma', 'Classical Herbal Pharmacology', 'Dosha Balancing']
      }
    ]
  }
];

async function seedHybridMongo() {
  if (!SELLER_MONGO_URL) {
    throw new Error('SELLER_MONGO_DATABASE_URL environment variable is missing.');
  }

  console.log(`Connecting to MongoDB at: ${SELLER_MONGO_URL} (${SELLER_DB_NAME})...`);
  await mongoose.connect(SELLER_MONGO_URL, {
    dbName: SELLER_DB_NAME,
    serverSelectionTimeoutMS: 15000
  });

  const db = mongoose.connection.db;
  console.log('MongoDB connected successfully. Seeding Hybrid Seller collections...\n');

  // 1. Seed Shops
  console.log('--- 1. Seeding Hybrid Shops (`shops`) ---');
  for (const shop of shopsData) {
    await db.collection('shops').updateOne(
      { sellerId: shop.sellerId },
      { $set: { ...shop, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Shop "${shop.spaceName}" (${shop.shopId}) [spaceType: ${shop.spaceType}] - Upserted`);
  }

  // 2. Seed Shipping Settings (for Goods component)
  console.log('\n--- 2. Seeding Shipping Settings (`shipping_settings`) ---');
  for (const ship of shippingSettingsData) {
    await db.collection('shipping_settings').updateOne(
      { seller_id: ship.seller_id },
      { $set: { ...ship, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Shipping settings for seller "${ship.seller_id}" - Upserted`);
  }

  // 3. Seed Service Providers (for Services component)
  console.log('\n--- 3. Seeding Service Providers (`service_providers`) ---');
  for (const sp of serviceProvidersData) {
    await db.collection('service_providers').updateOne(
      { provider_id: sp.provider_id },
      { $set: { ...sp, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Provider "${sp.spaceName}" (${sp.provider_id}) - Upserted`);
  }

  // 4. Seed Products (Goods)
  console.log('\n--- 4. Seeding Physical Products (`products`) ---');
  for (const prod of productsData) {
    await db.collection('products').updateOne(
      { product_id: prod.product_id },
      { $set: { ...prod, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Product "${prod.productName}" (${prod.product_id}) - Upserted`);
  }

  // 5. Seed Price & Inventory Management (Goods)
  console.log('\n--- 5. Seeding Price & Inventory (`price_inventory_management`) ---');
  for (const pi of priceInventoryData) {
    await db.collection('price_inventory_management').updateOne(
      { shopId: pi.shopId, productId: pi.productId },
      { $set: { ...pi, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Price & Inventory for ${pi.productId} (Sale: ₹${pi.pricing.salePrice}, Stock: ${pi.inventory.availableStock}) - Upserted`);
  }

  // 6. Seed SKU Management (Goods)
  console.log('\n--- 6. Seeding SKU Management (`sku_management`) ---');
  for (const sku of skuData) {
    await db.collection('sku_management').updateOne(
      { shopId: sku.shopId, productId: sku.productId },
      { $set: { ...sku, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ SKU "${sku.skuCode}" for ${sku.productId} - Upserted`);
  }

  // 7. Seed Services
  console.log('\n--- 7. Seeding Bookable Services (`services`) ---');
  for (const srv of servicesData) {
    await db.collection('services').updateOne(
      { service_id: srv.service_id },
      { $set: { ...srv, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Service "${srv.serviceName}" (${srv.service_id}) - Upserted`);
  }

  // 8. Seed Price Policies Management (Services)
  console.log('\n--- 8. Seeding Price Policies (`price_policies_management`) ---');
  for (const pp of pricePoliciesData) {
    await db.collection('price_policies_management').updateOne(
      { shopId: pp.shopId, serviceId: pp.serviceId },
      { $set: { ...pp, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Price Policies for ${pp.serviceId} (Sale: ₹${pp.pricing.salePrice}, Advance: ${pp.pricing.advancePaymentPercent}%) - Upserted`);
  }

  // 9. Seed Service Packages
  console.log('\n--- 9. Seeding Service Packages (`service_packages`) ---');
  for (const pkg of servicePackagesData) {
    await db.collection('service_packages').updateOne(
      { package_id: pkg.package_id },
      { $set: { ...pkg, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Package "${pkg.packageName}" for service ${pkg.service_id} - Upserted`);
  }

  // 10. Seed Service Add-ons
  console.log('\n--- 10. Seeding Service Add-ons (`service_addons`) ---');
  for (const add of serviceAddonsData) {
    await db.collection('service_addons').updateOne(
      { addon_id: add.addon_id },
      { $set: { ...add, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Add-on "${add.addonName}" for service ${add.service_id} - Upserted`);
  }

  // 11. Seed Portfolios
  console.log('\n--- 11. Seeding Portfolios (`seller_portfolios`) ---');
  for (const port of portfoliosData) {
    await db.collection('seller_portfolios').updateOne(
      { sellerId: port.sellerId },
      { $set: { ...port, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Portfolio for seller "${port.sellerId}" (${port.workSamples.length} works, ${port.certifications.length} certs) - Upserted`);
  }

  console.log('\n=============================================');
  console.log('MongoDB Hybrid Sellers Seeding Completed Successfully!');
  console.log('=============================================');
  await mongoose.disconnect();
}

seedHybridMongo().catch(err => {
  console.error('MongoDB Hybrid Seeding Failed:', err);
  process.exit(1);
});
