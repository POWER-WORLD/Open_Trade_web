interface SelectOption {
  value: string;
  label: string;
}

const spaceOptions: SelectOption[] = [
  { value: 'goods', label: 'Goods' },
  { value: 'services', label: 'Services' },
  { value: 'hybrid_seller', label: 'Hybrid Seller (Goods + Services)' }
];

type SpaceType = 'goods' | 'services' | 'hybrid_seller';

const categoriesOptions: Record<SpaceType, SelectOption[]> = {
  goods: [
    { value: 'individual_retail', label: 'Individual Retail Seller' },
    { value: 'business_seller', label: 'Registered Business Seller' },
    { value: 'manufacturer', label: 'Manufacturer / Producer' },
    { value: 'wholesaler', label: 'Wholesaler / Distributor' },
    { value: 'import_export', label: 'Importer / Exporter' },
    { value: 'private_label', label: 'Private Label Brand Owner' },
    { value: 'dropshipper', label: 'Dropshipper' },
    { value: 'digital_product', label: 'Digital Product Seller' }
  ],

  services: [
    { value: 'local_service', label: 'Local Service Provider' },
    { value: 'in_shop_service', label: 'In-Shop Service Provider' },
    { value: 'online_service', label: 'Online Service Provider' },
    { value: 'professional_service', label: 'Licensed Professional Service' },
    { value: 'freelancer', label: 'Freelancer' },
    { value: 'agency', label: 'Agency' },
    { value: 'consulting_firm', label: 'Consulting Firm' },
    { value: 'enterprise_service', label: 'Enterprise Service Provider' }
  ],

  hybrid_seller: [
    { value: 'individual_retail', label: 'Individual Retail Seller' },
    { value: 'business_seller', label: 'Registered Business Seller' },
    { value: 'manufacturer', label: 'Manufacturer / Producer' },
    { value: 'wholesaler', label: 'Wholesaler / Distributor' },
    { value: 'import_export', label: 'Importer / Exporter' },
    { value: 'private_label', label: 'Private Label Brand Owner' },
    { value: 'dropshipper', label: 'Dropshipper' },
    { value: 'digital_product', label: 'Digital Product Seller' },
    { value: 'local_service', label: 'Local Service Provider' },
    { value: 'in_shop_service', label: 'In-Shop Service Provider' },
    { value: 'online_service', label: 'Online Service Provider' },
    { value: 'professional_service', label: 'Licensed Professional Service' },
    { value: 'freelancer', label: 'Freelancer' },
    { value: 'agency', label: 'Agency' },
    { value: 'consulting_firm', label: 'Consulting Firm' },
    { value: 'enterprise_service', label: 'Enterprise Service Provider' }
  ]
};

const subcategoriesOptions: Record<string, SelectOption[]> = {

  /* ---------------- GOODS ---------------- */

  individual_retail: [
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

  /* ---------------- SERVICES ---------------- */

  local_service: [
    { value: 'home_services', label: 'Home Services (Plumbing, Electrician)' },
    { value: 'personal_services', label: 'Personal Services' },
    { value: 'automotive', label: 'Automotive Services' },
    { value: 'repair_maintenance', label: 'Repair & Maintenance' }
  ],

  in_shop_service: [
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
  ]
};

export { spaceOptions, categoriesOptions, subcategoriesOptions };
export type { SelectOption, SpaceType };

const SellertypesPage = () => null;

export default SellertypesPage;
