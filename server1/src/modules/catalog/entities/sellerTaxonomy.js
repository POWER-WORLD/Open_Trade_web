export const SPACE_TYPES = ['goods', 'services', 'hybrid_seller'];

export const SPACE_TYPE_MAP = {
  goods: 'goods',
  good: 'goods',
  goods_seller: 'goods',
  product: 'goods',
  products: 'goods',
  services: 'services',
  service: 'services',
  service_seller: 'services',
  service_provider: 'services',
  hybrid: 'hybrid_seller',
  hybrid_seller: 'hybrid_seller'
};

export const normalizeSpaceType = (value) => {
  if (!value) return 'goods';
  const normalized = String(value).trim().toLowerCase();
  return SPACE_TYPE_MAP[normalized] || (SPACE_TYPES.includes(normalized) ? normalized : 'goods');
};

export const SELLER_CATEGORIES = [
  // Core Business Types
  'individual_retail',
  'business_seller',
  'manufacturer',
  'wholesaler',
  'import_export',
  'private_label',
  'dropshipper',
  'digital_product',
  'local_service',
  'in_shop_service',
  'online_service',
  'professional_service',
  'freelancer',
  'agency',
  'consulting_firm',
  'enterprise_service',

  // Goods Industry Categories
  'electronics_gadgets',
  'fashion_apparel',
  'home_living',
  'groceries_food',
  'health_wellness',
  'beauty_personal_care',
  'sports_fitness',
  'automotive_parts',
  'toys_baby_products',
  'books_stationery',
  'industrial_scientific',
  'jewelry_watches',
  'pet_supplies',
  'artisan_handicrafts',
  'agriculture_farming',
  'food_catering_cloud_kitchen',
  'solar_renewable_energy',

  // Services Industry Categories
  'home_repair_maintenance',
  'cleaning_pest_control',
  'beauty_wellness_services',
  'health_fitness_services',
  'tech_software_services',
  'creative_multimedia',
  'professional_legal_services',
  'education_tutoring',
  'events_wedding_services',
  'automotive_services',
  'logistics_relocation',
  'real_estate_property_services',
  'security_facility_services',

  // Legacy & Compatibility Categories
  'beauty',
  'fitness',
  'education',
  'events',
  'travel',
  'healthcare',
  'home_services',
  'professional_services',
  'automotive',
  'other'
];

export const SELLER_SUBCATEGORIES = [
  // Fashion & Apparel
  'fashion',
  'menswear',
  'womenswear',
  'footwear',
  'ethnic_wear',
  'kids_apparel',
  'fashion_accessories',
  'bags_luggage',
  'innerwear_sleepwear',

  // Electronics & Gadgets
  'electronics',
  'smartphones_accessories',
  'laptops_computers',
  'audio_headphones',
  'smart_wearables',
  'gaming_consoles_gear',
  'cameras_photography',
  'smart_home_devices',
  'tv_home_entertainment',

  // Home & Living
  'home_decor',
  'furniture',
  'kitchenware_cookware',
  'lighting_fixtures',
  'bedding_linens',
  'bath_fittings',
  'garden_outdoor_living',
  'storage_organization',

  // Groceries & Gourmet Food
  'packaged_food',
  'organic_staples',
  'beverages_tea_coffee',
  'gourmet_snacks',
  'spices_condiments',
  'dairy_fresh_produce',
  'bakery_confectionery',

  // Health & Wellness Products
  'vitamins_supplements',
  'ayurvedic_herbal',
  'personal_hygiene',
  'medical_equipment',
  'sports_nutrition',
  'wellness_devices',

  // Beauty & Personal Care Products
  'beauty',
  'skincare',
  'haircare',
  'makeup_cosmetics',
  'fragrances_perfumes',
  'bath_body_care',
  'mens_grooming',
  'organic_cosmetics',

  // Sports & Outdoors
  'sports',
  'fitness_gym_equipment',
  'outdoor_camping_gear',
  'cycling_accessories',
  'athletic_footwear',
  'swimming_water_sports',
  'sports_accessories',

  // Automotive Parts & Accessories
  'car_accessories',
  'motorcycle_parts',
  'vehicle_electronics',
  'car_care_detailing_products',
  'oils_lubricants_fluids',
  'tires_wheels',
  'helmets_riding_gear',

  // Toys, Baby & Kids
  'baby_gear_nursery',
  'educational_stem_toys',
  'maternity_care',
  'board_games_puzzles',
  'action_figures_dolls',
  'remote_control_toys',

  // Books & Stationery
  'books',
  'fiction_literature',
  'academic_test_prep',
  'office_stationery',
  'art_craft_supplies',
  'diaries_notebooks',

  // Industrial, Scientific & B2B
  'industrial',
  'b2b_supplier',
  'bulk_distributor',
  'regional_distributor',
  'national_distributor',
  'international_importer',
  'international_exporter',
  'global_trader',
  'consumer_goods',
  'custom_manufacturing',
  'white_label',
  'private_brand_production',
  'lab_scientific_equipment',
  'safety_protective_gear',
  'packaging_shipping_supplies',
  'power_tools_hardware',
  'electrical_components',

  // Jewelry & Watches
  'fine_gold_diamond_jewelry',
  'silver_fashion_jewelry',
  'luxury_watches',
  'smartwatches_bands',
  'gemstones_coins',

  // Pet Supplies
  'pet_food_treats',
  'pet_grooming_hygiene',
  'pet_toys_accessories',
  'pet_health_vitamins',

  // Digital Products & Media
  'software',
  'digital_content',
  'courses',
  'templates',
  'ebooks',
  'stock_photos_videos',
  'digital_art_nfts',
  'audio_music_tracks',

  // Retail Store Models
  'multi_category',
  'specialty_store',
  'brand_store',
  'franchise_store',
  'supermarket',
  'own_brand',
  'rebranded_products',
  'd2c_brand',
  'domestic_dropshipper',
  'international_dropshipper',
  'multi_supplier',
  'handmade',

  // Home Repair & Maintenance Services
  'home_services',
  'electrician_services',
  'plumbing_services',
  'carpentry_woodwork',
  'painting_wall_treatment',
  'appliance_repair_service',
  'hvac_ac_service',
  'handyman_services',
  'solar_installation_maintenance',

  // Cleaning & Pest Control
  'deep_home_cleaning',
  'pest_control_treatment',
  'sofa_carpet_cleaning',
  'kitchen_bathroom_cleaning',
  'water_tank_cleaning',
  'commercial_office_cleaning',

  // Beauty & Wellness Services
  'salon_spa',
  'salon_at_home',
  'spa_body_massage',
  'bridal_makeup_styling',
  'hair_treatment_styling',
  'nail_art_extensions',
  'skincare_facial_treatments',

  // Health, Fitness & Care Services
  'personal_fitness_training',
  'yoga_meditation_classes',
  'dietitian_nutrition_consulting',
  'physiotherapy_rehab',
  'mental_wellness_counseling',
  'home_nursing_elder_care',
  'pet_care_grooming_services',

  // Tech & IT Services
  'web_development',
  'app_development',
  'cloud_services',
  'cloud_devops_infrastructure',
  'cybersecurity_services',
  'it_support',
  'ai_machine_learning',
  'database_architecture',
  'ecommerce_development',
  'qa_software_testing',

  // Creative, Design & Content
  'graphic_design',
  'ui_ux_product_design',
  'video_editing_production',
  'photography_videography',
  '3d_animation_cgi',
  'content_writing_copywriting',
  'brand_identity_design',
  'voiceover_audio_production',

  // Professional, Legal & Financial
  'accounting',
  'tax_gst_filing',
  'auditing_assurance',
  'legal',
  'legal_documentation_contracts',
  'trademark_ipr_services',
  'business_incorporation',
  'financial_consulting',
  'wealth_investment_advisory',
  'startup_consulting',

  // Marketing & Sales Services
  'marketing',
  'digital_marketing',
  'seo_specialist',
  'social_media_management',
  'influencer_marketing',
  'performance_ads_ppc',
  'public_relations_pr',

  // Education & Tutoring
  'k12_academic_tutoring',
  'competitive_exam_coaching',
  'language_training',
  'coding_technology_classes',
  'music_dance_classes',
  'vocational_skill_training',

  // Events, Weddings & Hospitality
  'event_management',
  'wedding_planning_decor',
  'catering_hospitality',
  'event_photography_films',
  'dj_sound_lighting',
  'corporate_event_management',

  // Automotive Services
  'car_repair',
  'automotive',
  'car_wash_detailing',
  'mobile_car_mechanic',
  'bike_servicing_repair',
  'roadside_breakdown_assistance',
  'car_battery_tyre_services',

  // Logistics & Relocation
  'packers_and_movers',
  'courier_parcel_delivery',
  'logistics_services',
  'warehouse_storage_solutions',
  'freight_forwarding',

  // Agency, Enterprise & Consulting
  'agency',
  'design',
  'development',
  'recruitment',
  'it_infrastructure',
  'bpo_services',
  'business_consulting',
  'virtual_assistance',
  'coaching',
  'consulting',
  'personal_services',
  'repair_maintenance',
  'repair_shop',
  'print_shop',
  'restaurant',
  'architecture',
  'salon',
  'spa',
  'gym',
  'yoga',
  'tuition',
  'photography',
  'catering',
  'visa_assistance',
  'doctor_consultation',
  'cleaning',
  'mobile_repair',
  'electronics_repair',
  'tailoring_alterations',
  'cloud_kitchen',
  'tailoring_boutique',
  'cctv_security_installation',
  'handloom_textiles',
  'pottery_woodcraft',
  'handmade_jewelry_decor',
  'gi_tagged_crafts',
  'bamboo_cane_crafts',
  'fresh_farm_produce',
  'seeds_saplings',
  'fertilizers_soil_nutrients',
  'crop_protection_pesticides',
  'farm_tools_irrigation',
  'home_bakery_tiffin',
  'packaged_sweets_namkeen',
  'artisanal_beverages',
  'solar_panels_inverters',
  'solar_batteries_ups',
  'ev_chargers_components',
  'solar_water_heaters',
  'property_brokerage_leasing',
  'property_management',
  'vastu_interior_consultation',
  'home_inspection_valuation',
  'security_guard_services',
  'event_bouncer_security',
  'cctv_access_control',
  'building_facility_management',
  'other'
];

export const SELLER_CATEGORIES_SET = new Set(SELLER_CATEGORIES);
export const SELLER_SUBCATEGORIES_SET = new Set(SELLER_SUBCATEGORIES);

export const isValidTaxonomyName = (name) => {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim();
  return trimmed.length >= 2 && trimmed.length <= 100 && !/[<>{}[\]\\]/.test(trimmed);
};

