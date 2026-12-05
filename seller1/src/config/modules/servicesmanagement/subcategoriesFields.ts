import { CategoriesFormConfig } from '../subcategoriesFields';

export type { FieldDef, FormSection, CategoriesFormConfig } from '../subcategoriesFields';

// Service subcategoriesKey Configuration Database for all 35 categories
const serviceSubcategoriesData: Record<string, { title: string; subtitle: string; under_products: string[] }> = {
  // 1. LOCAL SERVICE
  home_services: {
    title: 'Add Home Service',
    subtitle: 'Seller Type: Local Service Provider • Subcategories: Home Services',
    under_products: ['plumbing_service', 'electrical_service', 'ac_repair_service', 'home_cleaning_service']
  },
  personal_services: {
    title: 'Add Personal Service',
    subtitle: 'Seller Type: Local Service Provider • Subcategories: Personal Services',
    under_products: ['personal_training', 'private_tutoring', 'pet_sitting', 'photography_session']
  },
  automotive: {
    title: 'Add Automotive Service',
    subtitle: 'Seller Type: Local Service Provider • Subcategories: Automotive Services',
    under_products: ['car_wash_detailing', 'engine_diagnostic_repair', 'tire_rotation_alignment', 'automotive_maintenance']
  },
  repair_maintenance: {
    title: 'Add Repair & Maintenance Service',
    subtitle: 'Seller Type: Local Service Provider • Subcategories: Repair & Maintenance',
    under_products: ['appliance_repair_job', 'furniture_refinishing', 'handyman_general_fix', 'hvac_maintenance']
  },

  // 2. IN-SHOP SERVICE
  salon_spa: {
    title: 'Add Salon & Spa Service',
    subtitle: 'Seller Type: In-Shop Service Provider • Subcategories: Salon & Spa',
    under_products: ['haircut_styling_session', 'facial_skin_treatment', 'manicure_pedicure_spa', 'massage_therapy']
  },
  restaurant: {
    title: 'Add Restaurant & Catering Deal',
    subtitle: 'Seller Type: In-Shop Service Provider • Subcategories: Restaurant & Cafe',
    under_products: ['catering_event_service', 'table_booking_package', 'chef_private_dining', 'restaurant_buffet_deal']
  },
  repair_shop: {
    title: 'Add Shop Repair Service',
    subtitle: 'Seller Type: In-Shop Service Provider • Subcategories: Repair Shop',
    under_products: ['smartphone_screen_repair', 'laptop_hardware_repair', 'watch_restoration', 'shoe_leather_repair']
  },
  print_shop: {
    title: 'Add Print Shop Job Option',
    subtitle: 'Seller Type: In-Shop Service Provider • Subcategories: Print & Copy Shop',
    under_products: ['custom_document_print', 'apparel_shirt_print', 'large_banner_print', 'business_card_design_print']
  },

  // 3. ONLINE SERVICE
  consulting: {
    title: 'Add Online Consulting Service',
    subtitle: 'Seller Type: Online Service Provider • Subcategories: Consulting',
    under_products: ['management_strategy_consulting', 'human_resources_advisory', 'career_resume_coaching', 'operations_consulting']
  },
  coaching: {
    title: 'Add Coaching / Training Course',
    subtitle: 'Seller Type: Online Service Provider • Subcategories: Coaching & Training',
    under_products: ['fitness_wellness_coaching', 'language_tutoring_class', 'leadership_mentorship', 'software_programming_bootcamp']
  },
  virtual_assistance: {
    title: 'Add Virtual Assistant Package',
    subtitle: 'Seller Type: Online Service Provider • Subcategories: Virtual Assistance',
    under_products: ['inbox_email_management', 'data_entry_processing', 'calendar_booking_schedule', 'customer_support_va_tasks']
  },
  digital_marketing: {
    title: 'Add Digital Marketing Service',
    subtitle: 'Seller Type: Online Service Provider • Subcategories: Digital Marketing',
    under_products: ['social_media_management', 'ppc_ad_campaigns', 'email_marketing_copy', 'content_seo_marketing']
  },
  it_support: {
    title: 'Add IT & Tech Support Service',
    subtitle: 'Seller Type: Online Service Provider • Subcategories: IT & Tech Support',
    under_products: ['remote_tech_troubleshooting', 'virus_malware_removal', 'software_license_setup', 'home_office_network_setup']
  },

  // 4. PROFESSIONAL SERVICE
  legal: {
    title: 'Add Legal Service Portfolio',
    subtitle: 'Seller Type: Licensed Professional Service • Subcategories: Legal Services',
    under_products: ['business_contract_drafting', 'trademark_patent_filing', 'family_estate_legal_consult', 'notary_public_witness']
  },
  accounting: {
    title: 'Add Accounting & Finance Service',
    subtitle: 'Seller Type: Licensed Professional Service • Subcategories: Accounting & Finance',
    under_products: ['bookkeeping_service', 'tax_filing_service', 'payroll_service']
  },
  healthcare: {
    title: 'Add Healthcare Service Session',
    subtitle: 'Seller Type: Licensed Professional Service • Subcategories: Healthcare Services',
    under_products: ['telehealth_doctor_consult', 'physiotherapy_rehab_session', 'nutrition_diet_coaching', 'wellness_health_screening']
  },
  architecture: {
    title: 'Add Architecture & Engineering Design',
    subtitle: 'Seller Type: Licensed Professional Service • Subcategories: Architecture & Engineering',
    under_products: ['architectural_floor_plan', 'interior_space_design', 'structural_blueprint_review', 'landscape_garden_design']
  },

  // 5. FREELANCER
  web_development: {
    title: 'Add Web Development Service',
    subtitle: 'Seller Type: Freelancer • Subcategories: Web Development',
    under_products: ['frontend_react_development', 'backend_node_development', 'fullstack_web_application', 'shopify_ecommerce_store']
  },
  app_development: {
    title: 'Add Mobile App Development Service',
    subtitle: 'Seller Type: Freelancer • Subcategories: App Development',
    under_products: ['ios_swift_app_dev', 'android_kotlin_app_dev', 'flutter_crossplatform_dev', 'smartwatch_app_build']
  },
  graphic_design: {
    title: 'Add Graphic Design Option',
    subtitle: 'Seller Type: Freelancer • Subcategories: Graphic Design',
    under_products: ['brand_logo_identity_design', 'flyer_brochure_print_design', 'ui_ux_wireframe_prototype', 'digital_illustration_vector']
  },
  content_writing: {
    title: 'Add Writing & Editing Service',
    subtitle: 'Seller Type: Freelancer • Subcategories: Content Writing',
    under_products: ['seo_blog_post_writing', 'copywriting_sales_landing', 'technical_manual_documentation', 'translation_localization']
  },
  video_editing: {
    title: 'Add Video Editing Service',
    subtitle: 'Seller Type: Freelancer • Subcategories: Video Editing',
    under_products: ['social_media_video_edit', 'corporate_promo_video_cut', 'wedding_event_highlights', 'color_grading_effects']
  },
  seo_specialist: {
    title: 'Add Search Engine Optimization Service',
    subtitle: 'Seller Type: Freelancer • Subcategories: SEO Specialist',
    under_products: ['seo_technical_website_audit', 'keyword_research_strategy', 'link_building_outreach', 'onpage_content_optimization']
  },

  // 6. AGENCY
  marketing: {
    title: 'Add Agency Marketing Campaign',
    subtitle: 'Seller Type: Agency • Subcategories: Marketing Agency',
    under_products: ['brand_positioning_strategy', 'pr_media_outreach', 'product_launch_campaign', 'market_competitor_research']
  },
  design: {
    title: 'Add Agency Design Package',
    subtitle: 'Seller Type: Agency • Subcategories: Design Agency',
    under_products: ['industrial_product_prototype', 'retail_packaging_box_design', 'commercial_interior_styling']
  },
  development: {
    title: 'Add Agency Custom Development Agreement',
    subtitle: 'Seller Type: Agency • Subcategories: Development Agency',
    under_products: ['custom_saas_software_dev', 'api_integration_service', 'database_schema_tuning']
  },
  recruitment: {
    title: 'Add Agency Recruitment Service',
    subtitle: 'Seller Type: Agency • Subcategories: Recruitment Agency',
    under_products: ['candidate_headhunting_sourcing', 'executive_talent_search', 'employee_onboarding_consult', 'resume_screening_shortlist']
  },
  event_management: {
    title: 'Add Agency Event Management Service',
    subtitle: 'Seller Type: Agency • Subcategories: Event Management Agency',
    under_products: ['wedding_coordination_planning', 'corporate_summit_event', 'private_celebration_mgmt', 'concert_festival_production']
  },

  // 7. CONSULTING FIRM
  business_consulting: {
    title: 'Add Business Consulting Program',
    subtitle: 'Seller Type: Consulting Firm • Subcategories: Business Consulting',
    under_products: ['business_scaling_strategy', 'operational_audit_efficiency', 'risk_management_assessment']
  },
  financial_consulting: {
    title: 'Add Financial Advisory Package',
    subtitle: 'Seller Type: Consulting Firm • Subcategories: Financial Consulting',
    under_products: ['wealth_management_portfolio', 'personal_investment_plan', 'retirement_advisory_session']
  },
  startup_consulting: {
    title: 'Add Startup Sourcing & Advisory',
    subtitle: 'Seller Type: Consulting Firm • Subcategories: Startup Consulting',
    under_products: ['investor_pitch_deck_design', 'business_model_canvas_validation', 'grant_funding_advisory']
  },

  // 8. ENTERPRISE SERVICE
  it_infrastructure: {
    title: 'Add Enterprise Infrastructure Service',
    subtitle: 'Seller Type: Enterprise Service Provider • Subcategories: IT Infrastructure Services',
    under_products: ['server_rack_deployment', 'enterprise_wifi_network_setup', 'database_clustering_replication']
  },
  cloud_services: {
    title: 'Add Enterprise Cloud & DevOps Service',
    subtitle: 'Seller Type: Enterprise Service Provider • Subcategories: Cloud Services',
    under_products: ['aws_cloud_migration', 'devops_cicd_pipeline', 'cloud_spending_cost_optimization']
  },
  logistics_services: {
    title: 'Add Enterprise Freight & Warehousing Deal',
    subtitle: 'Seller Type: Enterprise Service Provider • Subcategories: Logistics Services',
    under_products: ['freight_forwarding_customs', 'inventory_warehouse_logistics', 'last_mile_delivery_network']
  },
  bpo_services: {
    title: 'Add Enterprise BPO / Contact Center Contract',
    subtitle: 'Seller Type: Enterprise Service Provider • Subcategories: BPO / Outsourcing Services',
    under_products: ['customer_inbound_support', 'cold_outbound_lead_gen', 'ticket_email_moderation']
  }
};

// Form Config Getter for Services
export const getServiceFormConfig = (subcategoriesKey: string): CategoriesFormConfig => {
  const found = serviceSubcategoriesData[subcategoriesKey];
  if (found) {
    return {
      id: subcategoriesKey,
      ...found
    };
  }

  // Fallback for any other service subcategories
  const readableTitle = subcategoriesKey
    .split('_')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    id: subcategoriesKey,
    title: `Add ${readableTitle} Service`,
    subtitle: `Subcategories: ${subcategoriesKey.replace(/_/g, ' ')}`,
    under_products: [`generic_${subcategoriesKey}_service`]
  };
};
