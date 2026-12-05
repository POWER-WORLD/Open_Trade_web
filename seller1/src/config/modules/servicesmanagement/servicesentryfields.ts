import { FormSection } from '../subcategoriesFields';

export interface ServiceTypeConfig {
  label: string;
  sections: FormSection[];
}

// Helpers for options
const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const consultationMediumOptions = [
  { value: 'online_zoom', label: 'Video Call (Zoom/Teams)' },
  { value: 'phone_call', label: 'Phone Call' },
  { value: 'in_person', label: 'In-Person / Office Visit' }
];

const bookingRequirementOptions = [
  { value: 'appointment_only', label: 'Appointment Only' },
  { value: 'walk_in', label: 'Walk-ins Welcome' },
  { value: 'both', label: 'Appointment or Walk-in' }
];

const reportingFrequencyOptions = [
  { value: 'weekly', label: 'Weekly Reports' },
  { value: 'monthly', label: 'Monthly Reports' },
  { value: 'end_of_project', label: 'Final Delivery Report' }
];

const pricingModelOptions = [
  { value: 'fixed_price', label: 'Fixed Price Contract' },
  { value: 'hourly_rate', label: 'Hourly Billing' },
  { value: 'retainer', label: 'Monthly Retainer' }
];

// Builder functions for sector-specific service configurations
const buildTechService = (label: string, techPlaceholder: string): ServiceTypeConfig => ({
  label,
  sections: [
    {
      title: 'Service Scope & Tech Stack',
      fields: [
        { name: 'serviceName', label: 'Service Details *', type: 'text', required: true },
        { name: 'price', label: 'Starting Price (USD) *', type: 'number', required: true, valueAsNumber: true },
        { name: 'techStack', label: 'Technologies Used *', type: 'text', required: true, placeholder: techPlaceholder },
        { name: 'deliveryTimeDays', label: 'Estimated Delivery (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 10 },
        { name: 'postDevSupportMonths', label: 'Support Period (Months)', type: 'number', valueAsNumber: true, defaultValue: 1 },
        { name: 'sourceCodeIncluded', label: 'Source Code Handover *', type: 'select', required: true, options: yesNoOptions, defaultValue: 'yes' }
      ]
    }
  ]
});

const buildDesignService = (label: string, softwarePlaceholder: string): ServiceTypeConfig => ({
  label,
  sections: [
    {
      title: 'Creative Specs',
      fields: [
        { name: 'serviceName', label: 'Design Deliverable *', type: 'text', required: true },
        { name: 'price', label: 'Service Fee *', type: 'number', required: true, valueAsNumber: true },
        { name: 'softwareUsed', label: 'Software / Tools *', type: 'text', required: true, placeholder: softwarePlaceholder },
        { name: 'deliveryTimeDays', label: 'Delivery Turnaround (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 5 },
        { name: 'revisionsAllowed', label: 'Revisions Count *', type: 'number', required: true, valueAsNumber: true, defaultValue: 3 },
        { name: 'commercialRights', label: 'Commercial Rights Included *', type: 'select', required: true, options: yesNoOptions, defaultValue: 'yes' }
      ]
    }
  ]
});

const buildConsultingService = (label: string): ServiceTypeConfig => ({
  label,
  sections: [
    {
      title: 'Consulting & Session Details',
      fields: [
        { name: 'serviceName', label: 'Consultation Subject *', type: 'text', required: true },
        { name: 'price', label: 'Consultation Fee *', type: 'number', required: true, valueAsNumber: true },
        { name: 'yearsOfExperience', label: 'Consultant Experience (Years) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 5 },
        { name: 'sessionDuration', label: 'Session Duration (Minutes) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 60 },
        { name: 'consultationMedium', label: 'Session Medium *', type: 'select', required: true, options: consultationMediumOptions, defaultValue: 'online_zoom' },
        { name: 'sessionReport', label: 'Written Follow-up Report *', type: 'select', required: true, options: yesNoOptions, defaultValue: 'yes' }
      ]
    }
  ]
});

const buildLocalConsumerService = (label: string): ServiceTypeConfig => ({
  label,
  sections: [
    {
      title: 'Local Service Details',
      fields: [
        { name: 'serviceName', label: 'Service Details *', type: 'text', required: true },
        { name: 'price', label: 'Base Service Fee *', type: 'number', required: true, valueAsNumber: true },
        { name: 'serviceDurationMinutes', label: 'SLA Duration (Minutes) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 60 },
        { name: 'bookingRequirement', label: 'Booking Protocol *', type: 'select', required: true, options: bookingRequirementOptions, defaultValue: 'appointment_only' },
        { name: 'serviceCoverage', label: 'Coverage Area / Location *', type: 'text', required: true, placeholder: 'e.g. City limits, 15 miles radius' }
      ]
    }
  ]
});

const buildEnterpriseService = (label: string): ServiceTypeConfig => ({
  label,
  sections: [
    {
      title: 'Enterprise SLAs & Operations',
      fields: [
        { name: 'serviceName', label: 'Contract Scope *', type: 'text', required: true },
        { name: 'price', label: 'Monthly Base Value *', type: 'number', required: true, valueAsNumber: true },
        { name: 'slaPercentage', label: 'SLA Uptime/Quality SLA (%) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 99 },
        { name: 'minimumContractMonths', label: 'Min Contract Period (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 6 },
        { name: 'pricingModel', label: 'Pricing Model Scheme *', type: 'select', required: true, options: pricingModelOptions, defaultValue: 'retainer' }
      ]
    }
  ]
});

const buildHomeServiceType = (label: string): ServiceTypeConfig => ({
  label,
  sections: [
    {
      title: 'Service Basics',
      fields: [
        { name: 'serviceName', label: 'Service Name *', type: 'text', required: true },
        {
          name: 'serviceMode',
          label: 'Service Mode *',
          type: 'select',
          required: true,
          options: [
            { value: 'on_site', label: 'On-site (Customer Location)' },
            { value: 'remote_support', label: 'Remote Guidance / Support' }
          ]
        },
        {
          name: 'serviceAreaType',
          label: 'Service Area Type *',
          type: 'select',
          required: true,
          options: [
            { value: 'locality', label: 'Within Locality' },
            { value: 'city', label: 'Entire City' }
          ]
        },
        { name: 'serviceCoverage', label: 'Service Coverage Area *', type: 'text', required: true, placeholder: 'e.g. Ahmedabad West' }
      ]
    },
    {
      title: 'Service Terms & Delivery',
      fields: [
        { name: 'experienceYears', label: 'Experience (Years) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 2 },
        { name: 'responseTimeHours', label: 'Response SLA (Hours) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 2 },
        {
          name: 'operatingDays',
          label: 'Operating Days *',
          type: 'select',
          required: true,
          options: [
            { value: 'weekdays', label: 'Weekdays (Mon-Fri)' },
            { value: 'all_week', label: 'All Days (Mon-Sun)' }
          ]
        },
        { name: 'operatingHours', label: 'Operating Hours *', type: 'text', required: true, placeholder: 'e.g. 9:00 AM - 7:00 PM' },
        { name: 'price', label: 'Base Price *', type: 'number', required: true, valueAsNumber: true },
        { name: 'location', label: 'Location / Area', type: 'text' }
      ]
    }
  ]
});

const buildAccountingServiceType = (label: string): ServiceTypeConfig => ({
  label,
  sections: [
    {
      title: 'Professional Basics',
      fields: [
        { name: 'serviceName', label: 'Service Name *', type: 'text', required: true },
        {
          name: 'clientType',
          label: 'Client Type *',
          type: 'select',
          required: true,
          options: [
            { value: 'individual', label: 'Individual' },
            { value: 'sme', label: 'SME' },
            { value: 'enterprise', label: 'Enterprise' }
          ],
          defaultValue: 'sme'
        },
        {
          name: 'serviceMode',
          label: 'Service Mode *',
          type: 'select',
          required: true,
          options: [
            { value: 'online_only', label: 'Online Only' },
            { value: 'hybrid', label: 'Hybrid' }
          ],
          defaultValue: 'hybrid'
        },
        {
          name: 'qualificationType',
          label: 'Qualification Type *',
          type: 'select',
          required: true,
          options: [
            { value: 'ca', label: 'Chartered Accountant (CA)' },
            { value: 'cpa', label: 'Certified Public Accountant (CPA)' }
          ]
        },
        { name: 'certificationNumber', label: 'Certification Number *', type: 'text', required: true },
        { name: 'yearsOfExperience', label: 'Years of Experience *', type: 'number', required: true, valueAsNumber: true, defaultValue: 3 }
      ]
    },
    {
      title: 'Service Terms & Delivery',
      fields: [
        { name: 'industrySpecialization', label: 'Industry Specialization *', type: 'text', required: true, placeholder: 'e.g. Retail, Tech' },
        { name: 'bookkeepingIncluded', label: 'Bookkeeping Included *', type: 'select', required: true, options: yesNoOptions, defaultValue: 'yes' },
        { name: 'taxFilingIncluded', label: 'Tax Filing Included *', type: 'select', required: true, options: yesNoOptions, defaultValue: 'yes' },
        { name: 'responseSlaHours', label: 'Response SLA (Hours) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 24 },
        { name: 'turnaroundDays', label: 'Turnaround (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 3 },
        { name: 'price', label: 'Consultation Fee *', type: 'number', required: true, valueAsNumber: true }
      ]
    }
  ]
});

// Master Registry containing exact mapping schemas for all 35 services subcategories
export const serviceEntryFields: Record<string, ServiceTypeConfig> = {
  // 1. LOCAL SERVICE
  plumbing_service: buildHomeServiceType('Plumbing Services'),
  electrical_service: buildHomeServiceType('Electrical Services'),
  ac_repair_service: buildHomeServiceType('AC Repair & Servicing'),
  home_cleaning_service: buildHomeServiceType('Deep Home Cleaning'),
  personal_training: buildLocalConsumerService('Fitness / Personal Training'),
  private_tutoring: buildLocalConsumerService('Private Academic Tutoring'),
  pet_sitting: buildLocalConsumerService('Pet Sitting & Boarding'),
  photography_session: buildLocalConsumerService('Professional Photography Session'),
  car_wash_detailing: buildLocalConsumerService('Car Washing & Detailing'),
  engine_diagnostic_repair: buildLocalConsumerService('Engine Diagnostic & Tuning'),
  tire_rotation_alignment: buildLocalConsumerService('Tire Rotation & Wheel Alignment'),
  automotive_maintenance: buildLocalConsumerService('General Automotive Maintenance'),
  appliance_repair_job: buildLocalConsumerService('Home Appliance Repair'),
  furniture_refinishing: buildLocalConsumerService('Furniture Refinishing & Carpentry'),
  handyman_general_fix: buildLocalConsumerService('General Handyman Maintenance'),
  hvac_maintenance: buildLocalConsumerService('HVAC Repair & Servicing'),

  // 2. IN-SHOP SERVICE
  haircut_styling_session: buildLocalConsumerService('Haircut & Styling Session'),
  facial_skin_treatment: buildLocalConsumerService('Facial & Skin Care Treatment'),
  manicure_pedicure_spa: buildLocalConsumerService('Manicure, Pedicure & Spa'),
  massage_therapy: buildLocalConsumerService('Therapeutic Massage Session'),
  catering_event_service: buildLocalConsumerService('Food Catering Service'),
  table_booking_package: buildLocalConsumerService('Restaurant Table Booking'),
  chef_private_dining: buildLocalConsumerService('Private Chef Dining'),
  restaurant_buffet_deal: buildLocalConsumerService('Buffet Deal & Special Menu'),
  smartphone_screen_repair: buildLocalConsumerService('Smartphone Repair'),
  laptop_hardware_repair: buildLocalConsumerService('Laptop Repair'),
  watch_restoration: buildLocalConsumerService('Luxury Watch Restoration'),
  shoe_leather_repair: buildLocalConsumerService('Shoe & Leather Restoration'),
  custom_document_print: buildLocalConsumerService('Custom Document Printing'),
  apparel_shirt_print: buildLocalConsumerService('Apparel / Shirt Custom Printing'),
  large_banner_print: buildLocalConsumerService('Large Banner Printing'),
  business_card_design_print: buildLocalConsumerService('Business Card Design & Print'),

  // 3. ONLINE SERVICE
  management_strategy_consulting: buildConsultingService('Management & Strategy Consulting'),
  human_resources_advisory: buildConsultingService('Human Resources Advisory'),
  career_resume_coaching: buildConsultingService('Career & Resume Coaching'),
  operations_consulting: buildConsultingService('Operations Consulting'),
  fitness_wellness_coaching: buildConsultingService('Online Fitness Coaching'),
  language_tutoring_class: buildConsultingService('Online Language Tutoring'),
  leadership_mentorship: buildConsultingService('Executive Leadership Mentorship'),
  software_programming_bootcamp: buildConsultingService('Software Programming Bootcamp'),
  inbox_email_management: buildConsultingService('Inbox / Email Management'),
  data_entry_processing: buildConsultingService('Data Entry & Spreadsheet Work'),
  calendar_booking_schedule: buildConsultingService('Calendar Management & Booking'),
  customer_support_va_tasks: buildConsultingService('Customer Support VA Tasks'),
  social_media_management: buildDesignService('Social Media Management', 'Canva, Photoshop, Buffer'),
  ppc_ad_campaigns: buildConsultingService('PPC Ad Campaigns (Google / Meta)'),
  email_marketing_copy: buildDesignService('Email Marketing Copywriting', 'Mailchimp, Klaviyo'),
  content_seo_marketing: buildConsultingService('Content Marketing & Copywriting'),
  remote_tech_troubleshooting: buildTechService('Remote Tech Troubleshooting', 'AnyDesk, TeamViewer'),
  virus_malware_removal: buildTechService('Virus & Malware Removal', 'Malwarebytes, Bitdefender'),
  software_license_setup: buildTechService('Software Installation & Licensing', 'Office 365, Adobe CC'),
  home_office_network_setup: buildTechService('Home Office Network Setup', 'Wi-Fi configuration, VPN setup'),

  // 4. PROFESSIONAL SERVICE
  business_contract_drafting: buildConsultingService('Business Contract Drafting'),
  trademark_patent_filing: buildConsultingService('Trademark & Patent Filing'),
  family_estate_legal_consult: buildConsultingService('Family & Estate Legal Consult'),
  notary_public_witness: buildLocalConsumerService('Notary Public Services'),
  bookkeeping_service: buildAccountingServiceType('Bookkeeping & Audits'),
  tax_filing_service: buildAccountingServiceType('Tax Planning & Filing'),
  payroll_service: buildAccountingServiceType('Payroll Management'),
  telehealth_doctor_consult: buildConsultingService('Telehealth Medical Consultation'),
  physiotherapy_rehab_session: buildLocalConsumerService('Physiotherapy Session'),
  nutrition_diet_coaching: buildConsultingService('Nutrition & Diet Coaching'),
  wellness_health_screening: buildConsultingService('Wellness Screening & Consulting'),
  architectural_floor_plan: buildDesignService('Architectural Floor Planning', 'AutoCAD, Revit'),
  interior_space_design: buildDesignService('Interior Design & 3D Styling', 'SketchUp, V-Ray'),
  structural_blueprint_review: buildConsultingService('Structural Blueprint Review'),
  landscape_garden_design: buildDesignService('Landscape & Garden Design', 'AutoCAD, SketchUp'),

  // 5. FREELANCER
  frontend_react_development: buildTechService('Frontend React Development', 'React, Next.js, Tailwind CSS'),
  backend_node_development: buildTechService('Backend Node Development', 'Node.js, Express, PostgreSQL'),
  fullstack_web_application: buildTechService('Fullstack Web Application', 'MERN Stack, Next.js, TypeScript'),
  shopify_ecommerce_store: buildTechService('Shopify E-Commerce Store Setup', 'Shopify Liquid, HTML/CSS'),
  ios_swift_app_dev: buildTechService('iOS Swift App Build', 'Swift, SwiftUI, Xcode'),
  android_kotlin_app_dev: buildTechService('Android Kotlin App Build', 'Kotlin, Jetpack Compose, Android Studio'),
  flutter_crossplatform_dev: buildTechService('Flutter Cross-Platform Build', 'Dart, Flutter SDK'),
  smartwatch_app_build: buildTechService('Smartwatch App Build', 'WatchOS, WearOS'),
  brand_logo_identity_design: buildDesignService('Brand Logo & Identity Design', 'Adobe Illustrator, Photoshop'),
  flyer_brochure_print_design: buildDesignService('Flyer / Brochure Print Design', 'Adobe InDesign, Illustrator'),
  ui_ux_wireframe_prototype: buildDesignService('UI/UX Wireframes & Prototypes', 'Figma, Adobe XD'),
  digital_illustration_vector: buildDesignService('Digital Illustration & Vectors', 'Procreate, Adobe Illustrator'),
  seo_blog_post_writing: buildDesignService('SEO Blog Post Writing', 'SurferSEO, Grammarly'),
  copywriting_sales_landing: buildDesignService('Sales Copywriting', 'Google Docs, Figma'),
  technical_manual_documentation: buildDesignService('Technical Manual Writing', 'GitBook, MS Word'),
  translation_localization: buildDesignService('Translation & Localization', 'SDL Trados, Google Docs'),
  social_media_video_edit: buildDesignService('Social Media Video Editing', 'Premiere Pro, CapCut'),
  corporate_promo_video_cut: buildDesignService('Corporate Promo Video Editing', 'DaVinci Resolve, Premiere Pro'),
  wedding_event_highlights: buildDesignService('Wedding Highlights Video Cut', 'DaVinci Resolve, FCPX'),
  color_grading_effects: buildDesignService('Color Grading & Visual Effects', 'DaVinci Resolve, After Effects'),
  seo_technical_website_audit: buildConsultingService('Technical SEO Website Audit'),
  keyword_research_strategy: buildConsultingService('Keyword Research & SEO Strategy'),
  link_building_outreach: buildConsultingService('Link Building & Outreach'),
  onpage_content_optimization: buildConsultingService('On-Page Content Optimization'),

  // 6. AGENCY
  brand_positioning_strategy: buildConsultingService('Agency Brand Positioning'),
  pr_media_outreach: buildConsultingService('Agency PR & Media Outreach'),
  product_launch_campaign: buildConsultingService('Agency Product Launch Marketing'),
  market_competitor_research: buildConsultingService('Agency Competitor Research'),
  industrial_product_prototype: buildDesignService('Agency Industrial Product Prototyping', 'SolidWorks, AutoCAD'),
  retail_packaging_box_design: buildDesignService('Agency Retail Packaging Box Design', 'Adobe Illustrator, Esko'),
  commercial_interior_styling: buildDesignService('Agency Commercial Interior Design', 'Revit, 3ds Max'),
  custom_saas_software_dev: buildTechService('Agency Custom SaaS Development', 'Next.js, Python, AWS'),
  api_integration_service: buildTechService('Agency API Integration Service', 'Node.js, GraphQL, REST APIs'),
  database_schema_tuning: buildTechService('Agency Database Tuning & Schema Design', 'PostgreSQL, MySQL, Redis'),
  candidate_headhunting_sourcing: buildConsultingService('Agency Candidate Headhunting'),
  executive_talent_search: buildConsultingService('Agency Executive Talent Search'),
  employee_onboarding_consult: buildConsultingService('Agency Employee Onboarding Consulting'),
  resume_screening_shortlist: buildConsultingService('Agency Resume Screening & Shortlist'),
  wedding_coordination_planning: buildLocalConsumerService('Agency Wedding Coordination'),
  corporate_summit_event: buildLocalConsumerService('Agency Corporate Summit Planning'),
  private_celebration_mgmt: buildLocalConsumerService('Agency Private Celebration Mgmt'),
  concert_festival_production: buildLocalConsumerService('Agency Concert & Festival Production'),

  // 7. CONSULTING FIRM
  business_scaling_strategy: buildConsultingService('Business Scaling Strategy'),
  operational_audit_efficiency: buildConsultingService('Operational Efficiency Audit'),
  risk_management_assessment: buildConsultingService('Risk Management Assessment'),
  wealth_management_portfolio: buildConsultingService('Wealth Portfolio Management'),
  personal_investment_plan: buildConsultingService('Personal Investment Planning'),
  retirement_advisory_session: buildConsultingService('Retirement Advisory Session'),
  investor_pitch_deck_design: buildDesignService('Investor Pitch Deck Design', 'PowerPoint, Figma'),
  business_model_canvas_validation: buildConsultingService('Business Model Validation'),
  grant_funding_advisory: buildConsultingService('Grant & Funding Advisory'),

  // 8. ENTERPRISE SERVICE
  server_rack_deployment: buildEnterpriseService('Server Rack Deployments'),
  enterprise_wifi_network_setup: buildEnterpriseService('Enterprise Wi-Fi Networks'),
  database_clustering_replication: buildEnterpriseService('Database Clustering & Replication'),
  aws_cloud_migration: buildEnterpriseService('AWS Cloud Migrations'),
  devops_cicd_pipeline: buildEnterpriseService('DevOps CI/CD Pipelines'),
  cloud_spending_cost_optimization: buildEnterpriseService('Cloud Cost Optimization'),
  freight_forwarding_customs: buildEnterpriseService('Freight Forwarding & Customs'),
  inventory_warehouse_logistics: buildEnterpriseService('Inventory Warehousing Logistics'),
  last_mile_delivery_network: buildEnterpriseService('Last Mile Delivery Networks'),
  customer_inbound_support: buildEnterpriseService('Customer Inbound Support'),
  cold_outbound_lead_gen: buildEnterpriseService('Outbound Lead Generation'),
  ticket_email_moderation: buildEnterpriseService('Ticketing & Moderation Support'),

  // GENERAL FALLBACKS
  generic_service: buildLocalConsumerService('Generic Service')
};

export const getServiceTypeConfig = (serviceKey: string): ServiceTypeConfig => {
  const found = serviceEntryFields[serviceKey];
  if (found) return found;

  const readableLabel = serviceKey
    .split('_')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    label: readableLabel,
    sections: [
      {
        title: 'Service Details',
        fields: [
          { name: 'serviceName', label: 'Service Name *', type: 'text', required: true },
          { name: 'price', label: 'Base Price *', type: 'number', required: true, valueAsNumber: true }
        ]
      }
    ]
  };
};
