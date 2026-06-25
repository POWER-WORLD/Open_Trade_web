export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea';
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  defaultValue?: any;
  valueAsNumber?: boolean;
}

export interface FormSection {
  title: string;
  fields: FieldDef[];
}

export interface CategoryFormConfig {
  id: string;
  title: string;
  subtitle: string;
  under_products: string[];
}

// Subcategory Configuration Database (title, subtitle, under_products)
const subcategoryData: Record<string, { title: string; subtitle: string; under_products: string[] }> = {
  // -------------------------------------------------------------
  // PRODUCTS
  // -------------------------------------------------------------
  fashion: {
    title: 'Add Fashion Product',
    subtitle: 'Seller Type: Individual Retail • Subcategory: Fashion & Apparel',
    under_products: ['shoes', 't_shirt', 'jeans', 'accessories', 'ethnic_wear', 'lower_wear', 'other_fashion']
  },
  electronics: {
    title: 'Add Electronics Product',
    subtitle: 'Seller Type: Individual Retail • Subcategory: Electronics & Gadgets',
    under_products: ['mobile_phone', 'laptop', 'audio_device', 'wearable_device', 'accessories']
  },
  beauty: {
    title: 'Add Beauty Product',
    subtitle: 'Seller Type: Individual Retail • Subcategory: Beauty & Personal Care',
    under_products: ['skincare_cream', 'makeup_set', 'fragrance_perfume', 'haircare_shampoo']
  },
  b2b_supplier: {
    title: 'Add B2B Supplier Product',
    subtitle: 'Seller Type: Wholesaler • Subcategory: B2B Supplier',
    under_products: ['raw_materials', 'wholesale_inventory', 'procurement_supplies']
  },
  home_decor: {
    title: 'Add Home Decor Product',
    subtitle: 'Seller Type: Individual Retail • Subcategory: Home & Decor',
    under_products: ['furniture', 'lighting', 'kitchenware', 'wall_art']
  },
  handmade: {
    title: 'Add Handmade Product',
    subtitle: 'Seller Type: Individual Retail • Subcategory: Handmade & Crafts',
    under_products: ['art_jewelry', 'pottery_clay', 'woodwork_craft', 'paintings']
  },
  sports: {
    title: 'Add Sports Product',
    subtitle: 'Seller Type: Individual Retail • Subcategory: Sports & Outdoor',
    under_products: ['fitness_gear', 'camping_equipment', 'sportswear', 'indoor_games']
  },
  books: {
    title: 'Add Books & Stationery',
    subtitle: 'Seller Type: Individual Retail • Subcategory: Books & Stationery',
    under_products: ['novel_book', 'textbook', 'office_stationery', 'art_supplies']
  },
  multi_category: {
    title: 'Add Multi-Category Product',
    subtitle: 'Seller Type: Business Seller • Subcategory: Multi-Category Store',
    under_products: ['general_grocery', 'general_apparel', 'general_merchandise']
  },
  specialty_store: {
    title: 'Add Specialty Product',
    subtitle: 'Seller Type: Business Seller • Subcategory: Specialty Store',
    under_products: ['pet_food', 'organic_supplement', 'niche_health_product']
  },
  brand_store: {
    title: 'Add Brand Product',
    subtitle: 'Seller Type: Business Seller • Subcategory: Authorized Brand Store',
    under_products: ['branded_apparel', 'branded_electronics', 'luxury_watch']
  },
  franchise_store: {
    title: 'Add Franchise Product',
    subtitle: 'Seller Type: Business Seller • Subcategory: Franchise Store',
    under_products: ['franchise_ingredient', 'franchise_branded_item']
  },
  supermarket: {
    title: 'Add Supermarket Product',
    subtitle: 'Seller Type: Business Seller • Subcategory: Supermarket / Grocery Store',
    under_products: ['milk', 'fresh_vegetables', 'beverages', 'packaged_snacks', 'household_fmcg']
  },
  consumer_goods: {
    title: 'Add Manufactured Consumer Goods',
    subtitle: 'Seller Type: Manufacturer • Subcategory: Consumer Goods Manufacturing',
    under_products: ['manufactured_toy', 'plastic_goods', 'packaged_clothing']
  },
  industrial: {
    title: 'Add Industrial Product',
    subtitle: 'Seller Type: Manufacturer • Subcategory: Industrial Manufacturing',
    under_products: ['industrial_part', 'heavy_machinery_tool', 'chemical_solvent']
  },
  custom_manufacturing: {
    title: 'Add Custom Manufacturing Option',
    subtitle: 'Seller Type: Manufacturer • Subcategory: Custom / OEM Manufacturing',
    under_products: ['oem_molded_part', 'custom_printed_packaging']
  },
  white_label: {
    title: 'Add White Label Product',
    subtitle: 'Seller Type: Manufacturer • Subcategory: White Label Production',
    under_products: ['white_label_shampoo', 'white_label_shirt']
  },
  private_brand_production: {
    title: 'Add Private Brand Contract Product',
    subtitle: 'Seller Type: Manufacturer • Subcategory: Private Brand Production',
    under_products: ['private_brand_beverage', 'private_brand_apparel']
  },
  bulk_distributor: {
    title: 'Add Bulk Distributor Product',
    subtitle: 'Seller Type: Wholesaler • Subcategory: Bulk Distributor',
    under_products: ['bulk_rice_pallet', 'bulk_beverage_crates']
  },
  regional_distributor: {
    title: 'Add Regional Distribution Product',
    subtitle: 'Seller Type: Wholesaler • Subcategory: Regional Distributor',
    under_products: ['regional_consignment_batch']
  },
  national_distributor: {
    title: 'Add National Distribution Product',
    subtitle: 'Seller Type: Wholesaler • Subcategory: National Distributor',
    under_products: ['national_freight_cargo']
  },
  international_importer: {
    title: 'Add Imported Product',
    subtitle: 'Seller Type: Importer / Exporter • Subcategory: International Importer',
    under_products: ['imported_wine', 'imported_electronics']
  },
  international_exporter: {
    title: 'Add Exported Product',
    subtitle: 'Seller Type: Importer / Exporter • Subcategory: International Exporter',
    under_products: ['exported_handicraft', 'exported_spices']
  },
  global_trader: {
    title: 'Add Global Trade Product',
    subtitle: 'Seller Type: Importer / Exporter • Subcategory: Global Trader',
    under_products: ['cross_border_commodity']
  },
  own_brand: {
    title: 'Add Brand Owned Product',
    subtitle: 'Seller Type: Private Label • Subcategory: Own Brand Owner',
    under_products: ['exclusive_apparel', 'trademarked_accessory']
  },
  rebranded_products: {
    title: 'Add Rebranded Product',
    subtitle: 'Seller Type: Private Label • Subcategory: Rebranded Products Seller',
    under_products: ['rebranded_smartwatch', 'rebranded_shoes']
  },
  d2c_brand: {
    title: 'Add D2C Brand Product',
    subtitle: 'Seller Type: Private Label • Subcategory: Direct-to-Consumer Brand',
    under_products: ['d2c_cosmetics', 'd2c_clothing']
  },
  domestic_dropshipper: {
    title: 'Add Domestic Dropship Product',
    subtitle: 'Seller Type: Dropshipper • Subcategory: Domestic Dropshipper',
    under_products: ['dropshipped_phone_case', 'dropshipped_decor']
  },
  international_dropshipper: {
    title: 'Add International Dropship Product',
    subtitle: 'Seller Type: Dropshipper • Subcategory: International Dropshipper',
    under_products: ['intl_dropshipped_gadget']
  },
  multi_supplier: {
    title: 'Add Multi-Supplier Dropship Product',
    subtitle: 'Seller Type: Dropshipper • Subcategory: Multi-Supplier Dropshipping',
    under_products: ['multi_supplier_inventory']
  },
  software: {
    title: 'Add Software Product',
    subtitle: 'Seller Type: Digital Product • Subcategory: Software & Apps',
    under_products: ['desktop_app', 'mobile_app', 'saas_subscription']
  },
  digital_content: {
    title: 'Add Digital Content',
    subtitle: 'Seller Type: Digital Product • Subcategory: Digital Content',
    under_products: ['video_footage', 'sound_effect_pack', 'stock_photo_album']
  },
  courses: {
    title: 'Add Online Course',
    subtitle: 'Seller Type: Digital Product • Subcategory: Online Courses',
    under_products: ['coding_course', 'marketing_bootcamp']
  },
  templates: {
    title: 'Add Design Template / Asset',
    subtitle: 'Seller Type: Digital Product • Subcategory: Templates & Design Assets',
    under_products: ['figma_ui_kit', 'excel_financial_planner', 'notion_dashboard']
  },
  ebooks: {
    title: 'Add E-Book / Guide',
    subtitle: 'Seller Type: Digital Product • Subcategory: E-books & Guides',
    under_products: ['cooking_ebook', 'tech_guide_pdf']
  }
};

// Form Config Getters
export const getProductFormConfig = (subcategory: string): CategoryFormConfig => {
  const found = subcategoryData[subcategory];
  if (found) {
    return {
      id: subcategory,
      ...found
    };
  }

  // Fallback for any product subcategory
  const readableTitle = subcategory
    .split('_')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    id: subcategory,
    title: `Add ${readableTitle} Product`,
    subtitle: `Subcategory: ${subcategory.replace(/_/g, ' ')}`,
    under_products: [`generic_${subcategory}_product`]
  };
};

export const getServiceFormConfig = (subcategory: string): CategoryFormConfig => {
  const found = subcategoryData[subcategory];
  if (found) {
    return {
      id: subcategory,
      ...found
    };
  }

  // Fallback for any service subcategory
  const readableTitle = subcategory
    .split('_')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    id: subcategory,
    title: `Add ${readableTitle} Service`,
    subtitle: `Subcategory: ${subcategory.replace(/_/g, ' ')}`,
    under_products: [`generic_${subcategory}_service`]
  };
};
