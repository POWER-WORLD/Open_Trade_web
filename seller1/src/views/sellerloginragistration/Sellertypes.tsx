interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

const spaceOptions: SelectOption[] = [
  { value: 'goods', label: 'Goods', description: 'Physical or digital merchandise, retail stores, wholesale, and manufacturing.' },
  { value: 'services', label: 'Services', description: 'Professional consultations, home services, repairs, creative, and tech solutions.' },
  { value: 'hybrid_seller', label: 'Hybrid Seller (Goods + Services)', description: 'Sell both physical/digital goods and provide related or independent services.' }
];

type SpaceType = 'goods' | 'services' | 'hybrid_seller';

const goodsCategoriesOptions: SelectOption[] = [
  { value: 'individual_retail', label: 'Individual Retail Seller' },
  { value: 'business_seller', label: 'Registered Business Seller' },
  { value: 'manufacturer', label: 'Manufacturer / Producer' },
  { value: 'wholesaler', label: 'Wholesaler / Distributor' },
  { value: 'import_export', label: 'Importer / Exporter' },
  { value: 'private_label', label: 'Private Label Brand Owner' },
  { value: 'dropshipper', label: 'Dropshipper' },
  { value: 'digital_product', label: 'Digital Product Seller' },
  { value: 'electronics_gadgets', label: 'Electronics & Gadgets' },
  { value: 'fashion_apparel', label: 'Fashion & Apparel' },
  { value: 'home_living', label: 'Home, Decor & Furniture' },
  { value: 'groceries_food', label: 'Groceries & Gourmet Food' },
  { value: 'health_wellness', label: 'Health, Wellness & Pharmacy' },
  { value: 'beauty_personal_care', label: 'Beauty & Personal Care' },
  { value: 'sports_fitness', label: 'Sports & Outdoors' },
  { value: 'automotive_parts', label: 'Automotive Parts & Accessories' },
  { value: 'toys_baby_products', label: 'Toys, Baby & Kids' },
  { value: 'books_stationery', label: 'Books, Media & Stationery' },
  { value: 'industrial_scientific', label: 'Industrial & Scientific Supplies' },
  { value: 'jewelry_watches', label: 'Jewelry & Luxury Watches' },
  { value: 'pet_supplies', label: 'Pet Care & Supplies' },
  { value: 'artisan_handicrafts', label: 'Artisan, Handloom & Handicrafts' },
  { value: 'agriculture_farming', label: 'Agriculture, Seeds & Farm Inputs' },
  { value: 'food_catering_cloud_kitchen', label: 'Cloud Kitchen, Bakery & Prepared Food' },
  { value: 'solar_renewable_energy', label: 'Solar & Renewable Energy Equipment' }
];

const servicesCategoriesOptions: SelectOption[] = [
  { value: 'local_service', label: 'Local Service Provider' },
  { value: 'in_shop_service', label: 'In-Shop Service Provider' },
  { value: 'online_service', label: 'Online Service Provider' },
  { value: 'professional_service', label: 'Licensed Professional Service' },
  { value: 'freelancer', label: 'Freelancer' },
  { value: 'agency', label: 'Agency' },
  { value: 'consulting_firm', label: 'Consulting Firm' },
  { value: 'enterprise_service', label: 'Enterprise Service Provider' },
  { value: 'home_repair_maintenance', label: 'Home Repair & Maintenance' },
  { value: 'cleaning_pest_control', label: 'Cleaning & Pest Control' },
  { value: 'beauty_wellness_services', label: 'Beauty & Wellness Services' },
  { value: 'health_fitness_services', label: 'Health, Fitness & Care' },
  { value: 'tech_software_services', label: 'Tech, Software & IT Solutions' },
  { value: 'creative_multimedia', label: 'Creative, Design & Media' },
  { value: 'professional_legal_services', label: 'Legal, Tax & Accounting' },
  { value: 'education_tutoring', label: 'Education, Tutoring & Training' },
  { value: 'events_wedding_services', label: 'Events, Weddings & Hospitality' },
  { value: 'automotive_services', label: 'Automotive Care & Repair' },
  { value: 'logistics_relocation', label: 'Logistics, Packing & Relocation' },
  { value: 'real_estate_property_services', label: 'Real Estate & Property Services' },
  { value: 'security_facility_services', label: 'Private Security & Facility Management' }
];

const categoriesOptions: Record<SpaceType, SelectOption[]> = {
  goods: goodsCategoriesOptions,
  services: servicesCategoriesOptions,
  hybrid_seller: [...goodsCategoriesOptions, ...servicesCategoriesOptions]
};

const subcategoriesOptions: Record<string, SelectOption[]> = {
  /* ---------------- GOODS BUSINESS MODELS ---------------- */

  individual_retail: [
    { value: 'mobile_repair', label: 'Mobile & Smartphone Repair' },
    { value: 'electronics_repair', label: 'Laptop & Electronics Repair' },
    { value: 'tailoring_alterations', label: 'Tailoring & Garment Alterations' },
    { value: 'fashion', label: 'Fashion & Apparel' },
    { value: 'electronics', label: 'Electronics & Gadgets' },
    { value: 'home_decor', label: 'Home & Decor' },
    { value: 'handmade', label: 'Handmade & Crafts' },
    { value: 'beauty', label: 'Beauty & Personal Care' },
    { value: 'sports', label: 'Sports & Outdoor' },
    { value: 'books', label: 'Books & Stationery' }
  ],

  business_seller: [
    { value: 'multi_category', label: 'Multi-Category Store' },
    { value: 'specialty_store', label: 'Specialty Store' },
    { value: 'brand_store', label: 'Authorized Brand Store' },
    { value: 'franchise_store', label: 'Franchise Store' },
    { value: 'supermarket', label: 'Supermarket / Grocery Store' }
  ],

  manufacturer: [
    { value: 'consumer_goods', label: 'Consumer Goods Manufacturing' },
    { value: 'industrial', label: 'Industrial Manufacturing' },
    { value: 'custom_manufacturing', label: 'Custom / OEM Manufacturing' },
    { value: 'white_label', label: 'White Label Production' },
    { value: 'private_brand_production', label: 'Private Brand Production' }
  ],

  wholesaler: [
    { value: 'bulk_distributor', label: 'Bulk Distributor' },
    { value: 'b2b_supplier', label: 'B2B Supplier' },
    { value: 'regional_distributor', label: 'Regional Distributor' },
    { value: 'national_distributor', label: 'National Distributor' }
  ],

  import_export: [
    { value: 'international_importer', label: 'International Importer' },
    { value: 'international_exporter', label: 'International Exporter' },
    { value: 'global_trader', label: 'Global Trader' }
  ],

  private_label: [
    { value: 'own_brand', label: 'Own Brand Owner' },
    { value: 'rebranded_products', label: 'Rebranded Products Seller' },
    { value: 'd2c_brand', label: 'Direct-to-Consumer Brand' }
  ],

  dropshipper: [
    { value: 'domestic_dropshipper', label: 'Domestic Dropshipper' },
    { value: 'international_dropshipper', label: 'International Dropshipper' },
    { value: 'multi_supplier', label: 'Multi-Supplier Dropshipping' }
  ],

  digital_product: [
    { value: 'software', label: 'Software & Apps' },
    { value: 'digital_content', label: 'Digital Content' },
    { value: 'courses', label: 'Online Courses' },
    { value: 'templates', label: 'Templates & Design Assets' },
    { value: 'ebooks', label: 'E-books & Guides' }
  ],

  /* ---------------- GOODS INDUSTRY DOMAINS ---------------- */

  electronics_gadgets: [
    { value: 'smartphones_accessories', label: 'Smartphones & Accessories' },
    { value: 'laptops_computers', label: 'Laptops, PCs & Peripherals' },
    { value: 'audio_headphones', label: 'Audio, Speakers & Headphones' },
    { value: 'smart_wearables', label: 'Smartwatches & Fitness Bands' },
    { value: 'gaming_consoles_gear', label: 'Gaming Consoles & Accessories' },
    { value: 'cameras_photography', label: 'Cameras & Photography Gear' },
    { value: 'smart_home_devices', label: 'Smart Home Automation' }
  ],

  fashion_apparel: [
    { value: 'menswear', label: 'Men\'s Clothing & Apparel' },
    { value: 'womenswear', label: 'Women\'s Clothing & Apparel' },
    { value: 'footwear', label: 'Footwear & Shoes' },
    { value: 'ethnic_wear', label: 'Ethnic & Festive Wear' },
    { value: 'kids_apparel', label: 'Kids & Baby Clothing' },
    { value: 'fashion_accessories', label: 'Bags, Belts & Accessories' },
    { value: 'innerwear_sleepwear', label: 'Innerwear & Loungewear' }
  ],

  home_living: [
    { value: 'furniture', label: 'Living Room, Bedroom & Office Furniture' },
    { value: 'kitchenware_cookware', label: 'Kitchenware & Tableware' },
    { value: 'home_decor', label: 'Home Decor, Lamps & Wall Art' },
    { value: 'lighting_fixtures', label: 'Lighting Fixtures & Smart Lights' },
    { value: 'bedding_linens', label: 'Bed Linen, Curtains & Rugs' },
    { value: 'garden_outdoor_living', label: 'Garden & Outdoor Living' }
  ],

  groceries_food: [
    { value: 'packaged_food', label: 'Packaged & Gourmet Foods' },
    { value: 'organic_staples', label: 'Organic Grains, Pulses & Staples' },
    { value: 'beverages_tea_coffee', label: 'Tea, Coffee & Beverages' },
    { value: 'gourmet_snacks', label: 'Healthy Snacks & Dry Fruits' },
    { value: 'spices_condiments', label: 'Spices, Seasonings & Sauces' },
    { value: 'dairy_fresh_produce', label: 'Fresh Produce & Farm Goods' },
    { value: 'bakery_confectionery', label: 'Bakery & Home-Baked Goods' }
  ],

  health_wellness: [
    { value: 'vitamins_supplements', label: 'Vitamins & Dietary Supplements' },
    { value: 'ayurvedic_herbal', label: 'Ayurvedic & Herbal Wellness' },
    { value: 'personal_hygiene', label: 'Personal Hygiene & Protection' },
    { value: 'medical_equipment', label: 'Medical Devices & Health Monitors' },
    { value: 'sports_nutrition', label: 'Sports Nutrition & Protein' },
    { value: 'wellness_devices', label: 'Wellness & Personal Care Devices' }
  ],

  beauty_personal_care: [
    { value: 'skincare', label: 'Skincare (Serums, Creams, Sunscreen)' },
    { value: 'haircare', label: 'Haircare (Oils, Shampoos, Styling)' },
    { value: 'makeup_cosmetics', label: 'Makeup & Beauty Cosmetics' },
    { value: 'fragrances_perfumes', label: 'Perfumes, Deodorants & Scents' },
    { value: 'bath_body_care', label: 'Bath, Body Wash & Soaps' },
    { value: 'mens_grooming', label: 'Men\'s Grooming & Beard Care' }
  ],

  sports_fitness: [
    { value: 'fitness_gym_equipment', label: 'Gym Equipment & Weights' },
    { value: 'outdoor_camping_gear', label: 'Camping, Trekking & Hiking Gear' },
    { value: 'cycling_accessories', label: 'Bicycles & Cycling Gear' },
    { value: 'athletic_footwear', label: 'Sport Shoes & Trainers' },
    { value: 'sports_accessories', label: 'Cricket, Football & Team Sports' }
  ],

  automotive_parts: [
    { value: 'car_accessories', label: 'Car Interior & Exterior Accessories' },
    { value: 'motorcycle_parts', label: 'Motorcycle Spares & Upgrades' },
    { value: 'vehicle_electronics', label: 'GPS, Dashcams & Stereo Systems' },
    { value: 'car_care_detailing_products', label: 'Car Care & Detailing Wax' },
    { value: 'oils_lubricants_fluids', label: 'Engine Oils & Fluids' },
    { value: 'helmets_riding_gear', label: 'Helmets & Biker Protective Gear' }
  ],

  toys_baby_products: [
    { value: 'baby_gear_nursery', label: 'Baby Strollers, Cots & Carriers' },
    { value: 'educational_stem_toys', label: 'Educational & STEM Toys' },
    { value: 'maternity_care', label: 'Maternity & Nursing Essentials' },
    { value: 'board_games_puzzles', label: 'Board Games, Puzzles & Blocks' },
    { value: 'action_figures_dolls', label: 'Action Figures & Playsets' }
  ],

  books_stationery: [
    { value: 'fiction_literature', label: 'Fiction, Novels & Literature' },
    { value: 'academic_test_prep', label: 'Academic & Competitive Prep' },
    { value: 'office_stationery', label: 'Office Supplies & Organizers' },
    { value: 'art_craft_supplies', label: 'Paints, Canvas & Craft Materials' },
    { value: 'diaries_notebooks', label: 'Notebooks, Planners & Journals' }
  ],

  industrial_scientific: [
    { value: 'safety_protective_gear', label: 'Industrial Safety (PPE, Helmets)' },
    { value: 'power_tools_hardware', label: 'Power Tools & Hardware Spares' },
    { value: 'packaging_shipping_supplies', label: 'Packaging Boxes, Tapes & Wrap' },
    { value: 'lab_scientific_equipment', label: 'Laboratory Equipment & Instruments' },
    { value: 'electrical_components', label: 'Electrical Wiring & Switchgear' }
  ],

  jewelry_watches: [
    { value: 'fine_gold_diamond_jewelry', label: 'Fine Gold & Diamond Jewelry' },
    { value: 'silver_fashion_jewelry', label: 'Sterling Silver & Fashion Jewelry' },
    { value: 'luxury_watches', label: 'Analog & Chronograph Watches' },
    { value: 'smartwatches_bands', label: 'Smart Wristwear & Bands' },
    { value: 'gemstones_coins', label: 'Precious Gemstones & Collectibles' }
  ],

  pet_supplies: [
    { value: 'pet_food_treats', label: 'Dog & Cat Food, Healthy Treats' },
    { value: 'pet_grooming_hygiene', label: 'Pet Shampoos, Brushes & Hygiene' },
    { value: 'pet_toys_accessories', label: 'Leashes, Collars, Beds & Toys' },
    { value: 'pet_health_vitamins', label: 'Pet Vitamins & Healthcare' }
  ],

  artisan_handicrafts: [
    { value: 'handloom_textiles', label: 'Handloom Textiles & Sarees' },
    { value: 'pottery_woodcraft', label: 'Pottery, Terracotta & Woodcraft' },
    { value: 'handmade_jewelry_decor', label: 'Handmade Jewelry & Home Decor' },
    { value: 'gi_tagged_crafts', label: 'GI-Tagged Traditional Crafts' },
    { value: 'bamboo_cane_crafts', label: 'Bamboo, Cane & Eco Crafts' }
  ],

  agriculture_farming: [
    { value: 'fresh_farm_produce', label: 'Fresh Farm Produce & Vegetables' },
    { value: 'seeds_saplings', label: 'Agricultural Seeds & Saplings' },
    { value: 'fertilizers_soil_nutrients', label: 'Fertilizers & Soil Nutrients' },
    { value: 'crop_protection_pesticides', label: 'Crop Protection & Pesticides' },
    { value: 'farm_tools_irrigation', label: 'Farm Tools & Micro-Irrigation' }
  ],

  food_catering_cloud_kitchen: [
    { value: 'cloud_kitchen', label: 'Cloud Kitchen / Takeaway Food' },
    { value: 'home_bakery_tiffin', label: 'Home Bakery & Tiffin Service' },
    { value: 'packaged_sweets_namkeen', label: 'Packaged Sweets & Namkeen' },
    { value: 'artisanal_beverages', label: 'Artisanal Beverages & Juices' }
  ],

  solar_renewable_energy: [
    { value: 'solar_panels_inverters', label: 'Solar Panels & Inverters' },
    { value: 'solar_batteries_ups', label: 'Solar Batteries & UPS' },
    { value: 'ev_chargers_components', label: 'EV Chargers & Components' },
    { value: 'solar_water_heaters', label: 'Solar Water Heaters' }
  ],

  /* ---------------- SERVICES ---------------- */

  local_service: [
    { value: 'mobile_repair', label: 'Mobile & Smartphone Repair' },
    { value: 'electronics_repair', label: 'Laptop & Electronics Repair' },
    { value: 'tailoring_alterations', label: 'Tailoring & Alterations' },
    { value: 'home_services', label: 'Home Services (Plumbing, Electrician)' },
    { value: 'personal_services', label: 'Personal Services' },
    { value: 'automotive', label: 'Automotive Services' },
    { value: 'repair_maintenance', label: 'Repair & Maintenance' }
  ],

  in_shop_service: [
    { value: 'mobile_repair', label: 'Mobile & Electronics Repair Shop' },
    { value: 'cloud_kitchen', label: 'Cloud Kitchen / Takeaway Food' },
    { value: 'tailoring_boutique', label: 'Tailoring & Boutique Shop' },
    { value: 'salon_spa', label: 'Salon & Spa' },
    { value: 'restaurant', label: 'Restaurant & Cafe' },
    { value: 'repair_shop', label: 'Repair Shop' },
    { value: 'print_shop', label: 'Print & Copy Shop' }
  ],

  online_service: [
    { value: 'consulting', label: 'Consulting' },
    { value: 'coaching', label: 'Coaching & Training' },
    { value: 'virtual_assistance', label: 'Virtual Assistance' },
    { value: 'digital_marketing', label: 'Digital Marketing' },
    { value: 'it_support', label: 'IT & Tech Support' }
  ],

  professional_service: [
    { value: 'legal', label: 'Legal Services' },
    { value: 'accounting', label: 'Accounting & Finance' },
    { value: 'healthcare', label: 'Healthcare Services' },
    { value: 'architecture', label: 'Architecture & Engineering' }
  ],

  freelancer: [
    { value: 'web_development', label: 'Web Development' },
    { value: 'app_development', label: 'App Development' },
    { value: 'graphic_design', label: 'Graphic Design' },
    { value: 'content_writing', label: 'Content Writing' },
    { value: 'video_editing', label: 'Video Editing' },
    { value: 'seo_specialist', label: 'SEO Specialist' }
  ],

  agency: [
    { value: 'marketing', label: 'Marketing Agency' },
    { value: 'design', label: 'Design Agency' },
    { value: 'development', label: 'Development Agency' },
    { value: 'recruitment', label: 'Recruitment Agency' },
    { value: 'event_management', label: 'Event Management Agency' }
  ],

  consulting_firm: [
    { value: 'business_consulting', label: 'Business Consulting' },
    { value: 'financial_consulting', label: 'Financial Consulting' },
    { value: 'startup_consulting', label: 'Startup Consulting' }
  ],

  enterprise_service: [
    { value: 'it_infrastructure', label: 'IT Infrastructure Services' },
    { value: 'cloud_services', label: 'Cloud Services' },
    { value: 'logistics_services', label: 'Logistics Services' },
    { value: 'bpo_services', label: 'BPO / Outsourcing Services' }
  ],

  home_repair_maintenance: [
    { value: 'mobile_repair', label: 'Doorstep Mobile & Laptop Repair' },
    { value: 'electronics_repair', label: 'TV & Home Electronics Repair' },
    { value: 'cctv_security_installation', label: 'CCTV & Smart Security Installation' },
    { value: 'electrician_services', label: 'Licensed Electrician & Wiring' },
    { value: 'plumbing_services', label: 'Plumbing & Pipe Fitting' },
    { value: 'carpentry_woodwork', label: 'Custom Carpentry & Furniture Repair' },
    { value: 'painting_wall_treatment', label: 'Interior / Exterior Wall Painting' },
    { value: 'appliance_repair_service', label: 'Appliance Repair (Fridge, Washing Machine, Microwave)' },
    { value: 'hvac_ac_service', label: 'AC Service, Gas Refill & Installation' },
    { value: 'solar_installation_maintenance', label: 'Rooftop Solar Installation & Maintenance' }
  ],

  cleaning_pest_control: [
    { value: 'deep_home_cleaning', label: 'Full Home Deep Cleaning' },
    { value: 'pest_control_treatment', label: 'Pest Control (Termites, Roaches, Bedbugs)' },
    { value: 'sofa_carpet_cleaning', label: 'Sofa, Mattress & Carpet Shampooing' },
    { value: 'kitchen_bathroom_cleaning', label: 'Intensive Kitchen & Bathroom Cleaning' },
    { value: 'water_tank_cleaning', label: 'Overhead & Underground Water Tank Cleaning' },
    { value: 'commercial_office_cleaning', label: 'Commercial Office & Facility Cleaning' }
  ],

  beauty_wellness_services: [
    { value: 'salon_at_home', label: 'Salon at Home (Waxing, Facial, Threading)' },
    { value: 'spa_body_massage', label: 'Therapeutic Body Massage & Aromatherapy' },
    { value: 'bridal_makeup_styling', label: 'Bridal Makeup, Draping & Hairdo' },
    { value: 'hair_treatment_styling', label: 'Hair Keratin, Smoothening & Styling' },
    { value: 'nail_art_extensions', label: 'Nail Art, Gel Polish & Extensions' },
    { value: 'skincare_facial_treatments', label: 'Hydra Facial & Advanced Skin Aesthetics' }
  ],

  health_fitness_services: [
    { value: 'personal_fitness_training', label: 'Certified Personal Gym / Home Trainer' },
    { value: 'yoga_meditation_classes', label: 'Yoga & Mindfulness Instructor' },
    { value: 'dietitian_nutrition_consulting', label: 'Clinical Dietitian & Meal Planner' },
    { value: 'physiotherapy_rehab', label: 'In-Home Physiotherapy & Pain Management' },
    { value: 'mental_wellness_counseling', label: 'Psychological Counseling & Life Coach' },
    { value: 'home_nursing_elder_care', label: 'Senior Care & Medical Attendant at Home' }
  ],

  tech_software_services: [
    { value: 'web_development', label: 'Custom Full-Stack Web Development' },
    { value: 'app_development', label: 'iOS & Android Mobile App Development' },
    { value: 'cloud_devops_infrastructure', label: 'AWS, Azure, GCP Cloud & DevOps CI/CD' },
    { value: 'cybersecurity_services', label: 'Penetration Testing & Security Audits' },
    { value: 'it_support', label: 'Corporate IT Support & Network Setup' },
    { value: 'ai_machine_learning', label: 'AI, LLM Integration & Automation' },
    { value: 'ecommerce_development', label: 'Shopify / WooCommerce / Custom E-commerce' }
  ],

  creative_multimedia: [
    { value: 'graphic_design', label: 'Brand Identity, Logo & Social Media Graphics' },
    { value: 'ui_ux_product_design', label: 'Figma UI/UX & Mobile App Prototyping' },
    { value: 'video_editing_production', label: 'Video Editing, Reels & Motion Graphics' },
    { value: 'photography_videography', label: 'Commercial Product & Fashion Shoot' },
    { value: '3d_animation_cgi', label: '3D Modeling, Animation & Product Renders' },
    { value: 'content_writing_copywriting', label: 'SEO Articles, Copywriting & Technical Docs' }
  ],

  professional_legal_services: [
    { value: 'tax_gst_filing', label: 'GST, Income Tax Filing & TDS Returns' },
    { value: 'accounting', label: 'Bookkeeping, Tally & Financial Statements' },
    { value: 'legal_documentation_contracts', label: 'Legal Agreements, NDAs & Employment Contracts' },
    { value: 'trademark_ipr_services', label: 'Trademark Registration & Patent Filing' },
    { value: 'business_incorporation', label: 'Pvt Ltd, LLP & Startup Registration' },
    { value: 'financial_consulting', label: 'Business Valuation & Fundraising Advisory' }
  ],

  education_tutoring: [
    { value: 'k12_academic_tutoring', label: 'CBSE, ICSE, IB Math & Science Tutoring' },
    { value: 'competitive_exam_coaching', label: 'IIT-JEE, NEET, CAT, GRE Coaching' },
    { value: 'language_training', label: 'English, French, German & IELTS Training' },
    { value: 'coding_technology_classes', label: 'Python, Scratch & Coding for All Ages' },
    { value: 'music_dance_classes', label: 'Guitar, Keyboard, Classical & Western Dance' }
  ],

  events_wedding_services: [
    { value: 'wedding_planning_decor', label: 'Complete Wedding Planning & Theme Decor' },
    { value: 'catering_hospitality', label: 'Gourmet Catering & Live Food Counters' },
    { value: 'event_photography_films', label: 'Wedding & Corporate Event Videography' },
    { value: 'dj_sound_lighting', label: 'Live DJ, Acoustic Sound & Stage Lighting' },
    { value: 'corporate_event_management', label: 'Corporate Conferences, Expos & Product Launches' }
  ],

  automotive_services: [
    { value: 'car_wash_detailing', label: 'Doorstep Foam Wash, Ceramic Coating & Detailing' },
    { value: 'mobile_car_mechanic', label: 'On-Demand Engine Tuning & Periodic Servicing' },
    { value: 'bike_servicing_repair', label: 'Motorcycle & Scooter Full Tune-up at Home' },
    { value: 'roadside_breakdown_assistance', label: '24/7 Towing, Jumpstart & Puncture Support' },
    { value: 'car_battery_tyre_services', label: 'New Battery Replacement & Wheel Alignment' }
  ],

  logistics_relocation: [
    { value: 'packers_and_movers', label: 'Home & Office Relocation (Packers & Movers)' },
    { value: 'courier_parcel_delivery', label: 'Domestic & International Courier Booking' },
    { value: 'warehouse_storage_solutions', label: 'Short/Long Term Household & Commercial Storage' },
    { value: 'freight_forwarding', label: 'Full Truckload & Cargo Transport Logistics' }
  ],

  real_estate_property_services: [
    { value: 'property_brokerage_leasing', label: 'Property Brokerage & Leasing' },
    { value: 'property_management', label: 'Property & Rental Management' },
    { value: 'vastu_interior_consultation', label: 'Vastu & Interior Consultation' },
    { value: 'home_inspection_valuation', label: 'Home Inspection & Property Valuation' }
  ],

  security_facility_services: [
    { value: 'security_guard_services', label: 'Licensed Security Guard Services' },
    { value: 'event_bouncer_security', label: 'Event Security & Bouncers' },
    { value: 'cctv_access_control', label: 'CCTV & Access Control Systems' },
    { value: 'building_facility_management', label: 'Building & Facility Management' }
  ]
};

export { spaceOptions, categoriesOptions, subcategoriesOptions };
export type { SelectOption, SpaceType };

const SellertypesPage = () => null;

export default SellertypesPage;

