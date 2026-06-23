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
  title: string;
  subtitle: string;
  sections: FormSection[];
}

// Helpers for common options
const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const taxClassOptions = [
  { value: 'gst_18', label: 'GST 18%' },
  { value: 'gst_12', label: 'GST 12%' },
  { value: 'gst_5', label: 'GST 5%' },
  { value: 'exempt', label: 'Exempt' }
];

// -------------------------------------------------------------
// PRODUCTS CONFIGS
// -------------------------------------------------------------
export const getProductFormConfig = (subcategory: string): CategoryFormConfig => {
  const baseSections = (title: string, subLabel: string, attrFields: FieldDef[]): FormSection[] => {
    const sections: FormSection[] = [
      {
        title: 'Basic Information',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          ...attrFields.slice(0, 3)
        ]
      }
    ];

    const attributeFields = attrFields.slice(3);
    if (attributeFields.length > 0) {
      sections.push({
        title: 'Product Attributes',
        fields: attributeFields
      });
    }

    return sections;
  };

  switch (subcategory) {
    case 'fashion':
      return {
        title: 'Add Fashion Product',
        subtitle: 'Seller Type: Individual Retail • Subcategory: Fashion & Apparel',
        sections: baseSections('Basic Information', 'Fashion Attributes', [
          {
            name: 'fashionCategory',
            label: 'Fashion Category *',
            type: 'select',
            required: true,
            options: [
              { value: 'mens_wear', label: "Men's Wear" },
              { value: 'womens_wear', label: "Women's Wear" },
              { value: 'kids_wear', label: 'Kids Wear' },
              { value: 'ethnic_wear', label: 'Ethnic Wear' },
              { value: 'footwear', label: 'Footwear' },
              { value: 'accessories', label: 'Fashion Accessories' }
            ]
          },
          {
            name: 'gender',
            label: 'Target Gender *',
            type: 'select',
            required: true,
            options: [
              { value: 'men', label: 'Men' },
              { value: 'women', label: 'Women' },
              { value: 'unisex', label: 'Unisex' },
              { value: 'kids', label: 'Kids' }
            ]
          },
          { name: 'material', label: 'Material *', type: 'text', required: true },
          { name: 'color', label: 'Color *', type: 'text', required: true },
          {
            name: 'sizeType',
            label: 'Size Type *',
            type: 'select',
            required: true,
            options: [
              { value: 'alpha', label: 'Alpha (XS, S, M, L, XL)' },
              { value: 'numeric', label: 'Numeric (28, 30, 32...)' },
              { value: 'free_size', label: 'Free Size' }
            ]
          },
          {
            name: 'season',
            label: 'Season',
            type: 'select',
            options: [
              { value: 'all_season', label: 'All Season' },
              { value: 'summer', label: 'Summer' },
              { value: 'winter', label: 'Winter' },
              { value: 'festive', label: 'Festive' }
            ],
            defaultValue: 'all_season'
          },
          { name: 'washCare', label: 'Wash Care Instructions *', type: 'text', required: true }
        ])
      };

    case 'electronics':
      return {
        title: 'Add Electronics Product',
        subtitle: 'Seller Type: Individual Retail • Subcategory: Electronics & Gadgets',
        sections: baseSections('Basic Information', 'Technical Details', [
          {
            name: 'electronicsCategory',
            label: 'Electronics Category *',
            type: 'select',
            required: true,
            options: [
              { value: 'mobiles', label: 'Mobile Phones' },
              { value: 'laptops', label: 'Laptops' },
              { value: 'audio', label: 'Audio Devices' },
              { value: 'home_appliances_small', label: 'Small Home Appliances' },
              { value: 'wearables', label: 'Wearables' },
              { value: 'accessories', label: 'Electronics Accessories' }
            ]
          },
          { name: 'modelNumber', label: 'Model Number *', type: 'text', required: true },
          {
            name: 'warrantyType',
            label: 'Warranty Type *',
            type: 'select',
            required: true,
            options: [
              { value: 'manufacturer', label: 'Manufacturer Warranty' },
              { value: 'seller', label: 'Seller Warranty' },
              { value: 'none', label: 'No Warranty' }
            ]
          },
          { name: 'warrantyMonths', label: 'Warranty (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 12 },
          {
            name: 'powerSource',
            label: 'Power Source *',
            type: 'select',
            required: true,
            options: [
              { value: 'battery', label: 'Battery' },
              { value: 'corded_electric', label: 'Corded Electric' },
              { value: 'rechargeable', label: 'Rechargeable Battery' },
              { value: 'hybrid', label: 'Corded + Battery' }
            ]
          },
          { name: 'connectivity', label: 'Connectivity', type: 'text', placeholder: 'Bluetooth, Wi-Fi, USB-C' },
          { name: 'replacementPolicy', label: 'Replacement Policy *', type: 'text', required: true, placeholder: '7 days replacement' }
        ])
      };

    case 'beauty':
      return {
        title: 'Add Beauty Product',
        subtitle: 'Seller Type: Individual Retail • Subcategory: Beauty & Personal Care',
        sections: baseSections('Basic Information', 'Beauty Details', [
          {
            name: 'beautyCategory',
            label: 'Beauty Category *',
            type: 'select',
            required: true,
            options: [
              { value: 'skincare', label: 'Skincare' },
              { value: 'haircare', label: 'Haircare' },
              { value: 'makeup', label: 'Makeup' },
              { value: 'bodycare', label: 'Body Care' },
              { value: 'fragrance', label: 'Fragrance' }
            ]
          },
          {
            name: 'productForm',
            label: 'Product Form *',
            type: 'select',
            required: true,
            options: [
              { value: 'cream', label: 'Cream' },
              { value: 'gel', label: 'Gel' },
              { value: 'serum', label: 'Serum' },
              { value: 'oil', label: 'Oil' },
              { value: 'liquid', label: 'Liquid' }
            ]
          },
          {
            name: 'skinType',
            label: 'Target Skin Type *',
            type: 'select',
            required: true,
            options: [
              { value: 'all', label: 'All Skin Types' },
              { value: 'dry', label: 'Dry Skin' },
              { value: 'oily', label: 'Oily Skin' },
              { value: 'combination', label: 'Combination Skin' }
            ],
            defaultValue: 'all'
          },
          { name: 'keyIngredients', label: 'Key Ingredients *', type: 'text', required: true },
          { name: 'netQuantity', label: 'Net Quantity *', type: 'text', required: true, placeholder: 'e.g. 100 ml / 50 g' },
          { name: 'fragrance', label: 'Fragrance *', type: 'select', required: true, options: [
            { value: 'fragrance_free', label: 'Fragrance Free' },
            { value: 'mild', label: 'Mild Fragrance' },
            { value: 'strong', label: 'Strong Fragrance' }
          ]},
          { name: 'expiryMonths', label: 'Expiry (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 24 },
          { name: 'batchCode', label: 'Batch Code *', type: 'text', required: true },
          { name: 'howToUse', label: 'How To Use *', type: 'text', required: true }
        ])
      };

    case 'b2b_supplier':
      return {
        title: 'Add B2B Supplier Product',
        subtitle: 'Seller Type: Wholesaler • Subcategory: B2B Supplier',
        sections: [
          {
            title: 'Supplier & Product Profile',
            fields: [
              { name: 'productName', label: 'Product Name *', type: 'text', required: true },
              { name: 'brand', label: 'Brand *', type: 'text', required: true },
              { name: 'productCategory', label: 'Product Category *', type: 'text', required: true },
              {
                name: 'industrySegment',
                label: 'Industry Segment *',
                type: 'select',
                required: true,
                options: [
                  { value: 'retail_chain', label: 'Retail Chain Supply' },
                  { value: 'hospitality', label: 'Hospitality' },
                  { value: 'healthcare', label: 'Healthcare' },
                  { value: 'manufacturing', label: 'Manufacturing' },
                  { value: 'institutional', label: 'Institutional Buyers' }
                ]
              },
              {
                name: 'supplierClass',
                label: 'Supplier Class *',
                type: 'select',
                required: true,
                options: [
                  { value: 'primary_vendor', label: 'Primary Vendor' },
                  { value: 'secondary_vendor', label: 'Secondary Vendor' },
                  { value: 'approved_vendor', label: 'Approved Vendor' }
                ]
              }
            ]
          },
          {
            title: 'Contract & Procurement Terms',
            fields: [
              {
                name: 'procurementType',
                label: 'Procurement Type *',
                type: 'select',
                required: true,
                options: [
                  { value: 'rate_contract', label: 'Rate Contract' },
                  { value: 'spot_purchase', label: 'Spot Purchase' },
                  { value: 'blanket_order', label: 'Blanket Order' }
                ]
              },
              {
                name: 'contractType',
                label: 'Contract Type *',
                type: 'select',
                required: true,
                options: [
                  { value: 'annual', label: 'Annual Contract' },
                  { value: 'quarterly', label: 'Quarterly Contract' }
                ]
              },
              { name: 'contractTermMonths', label: 'Contract Term (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 12 },
              { name: 'minimumCommitmentQty', label: 'Minimum Commitment Qty *', type: 'number', required: true, valueAsNumber: true, defaultValue: 100 },
              { name: 'leadTimeDays', label: 'Lead Time (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 5 },
              {
                name: 'dispatchModel',
                label: 'Dispatch Model *',
                type: 'select',
                required: true,
                options: [
                  { value: 'ex_works', label: 'Ex-Works' },
                  { value: 'supplier_delivered', label: 'Supplier Delivered' }
                ]
              },
              {
                name: 'paymentTerms',
                label: 'Payment Terms *',
                type: 'select',
                required: true,
                options: [
                  { value: 'advance', label: 'Advance Payment' },
                  { value: 'net_30', label: 'Net 30' }
                ]
              },
              { name: 'creditDays', label: 'Credit Days', type: 'number', valueAsNumber: true, defaultValue: 0 },
              {
                name: 'incoterm',
                label: 'Incoterm *',
                type: 'select',
                required: true,
                options: [
                  { value: 'exw', label: 'EXW' },
                  { value: 'fob', label: 'FOB' },
                  { value: 'ddp', label: 'DDP' }
                ]
              }
            ]
          }
        ]
      };

    case 'home_decor':
      return {
        title: 'Add Home Decor Product',
        subtitle: 'Seller Type: Individual Retail • Subcategory: Home & Decor',
        sections: baseSections('Basic Information', 'Decor Attributes', [
          {
            name: 'decorCategory',
            label: 'Decor Category *',
            type: 'select',
            required: true,
            options: [
              { value: 'furniture', label: 'Furniture' },
              { value: 'lighting', label: 'Lighting' },
              { value: 'home_textiles', label: 'Home Textiles' },
              { value: 'kitchenware', label: 'Kitchen & Dining' },
              { value: 'wall_decor', label: 'Wall Decor' },
              { value: 'garden', label: 'Garden & Patio' }
            ]
          },
          { name: 'material', label: 'Material *', type: 'text', required: true },
          { name: 'dimensions', label: 'Dimensions (LxWxH in cm) *', type: 'text', required: true },
          { name: 'color', label: 'Color *', type: 'text', required: true },
          { name: 'weight', label: 'Weight (kg)', type: 'number', valueAsNumber: true },
          { name: 'careInstructions', label: 'Care Instructions', type: 'text' }
        ])
      };

    case 'handmade':
      return {
        title: 'Add Handmade Product',
        subtitle: 'Seller Type: Individual Retail • Subcategory: Handmade & Crafts',
        sections: baseSections('Basic Information', 'Craft Attributes', [
          {
            name: 'craftCategory',
            label: 'Craft Category *',
            type: 'select',
            required: true,
            options: [
              { value: 'jewelry', label: 'Jewelry' },
              { value: 'art', label: 'Art & Painting' },
              { value: 'pottery', label: 'Pottery & Ceramics' },
              { value: 'woodworking', label: 'Woodworking' },
              { value: 'textiles', label: 'Handwoven Textiles' },
              { value: 'custom', label: 'Custom Crafts' }
            ]
          },
          { name: 'creationMethod', label: 'Creation Method *', type: 'text', required: true },
          { name: 'material', label: 'Material *', type: 'text', required: true },
          {
            name: 'customizationAvailable',
            label: 'Customization Available *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'no'
          },
          { name: 'productionTimeDays', label: 'Production Lead Time (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 3 }
        ])
      };

    case 'sports':
      return {
        title: 'Add Sports Product',
        subtitle: 'Seller Type: Individual Retail • Subcategory: Sports & Outdoor',
        sections: baseSections('Basic Information', 'Sports Attributes', [
          {
            name: 'sportsCategory',
            label: 'Sports Category *',
            type: 'select',
            required: true,
            options: [
              { value: 'fitness', label: 'Fitness & Gym' },
              { value: 'outdoor_camping', label: 'Outdoor & Camping' },
              { value: 'team_sports', label: 'Team Sports' },
              { value: 'indoor_games', label: 'Indoor Games' },
              { value: 'sportswear', label: 'Sportswear' }
            ]
          },
          { name: 'size', label: 'Size / Dimensions', type: 'text' },
          { name: 'material', label: 'Material *', type: 'text', required: true },
          {
            name: 'skillLevel',
            label: 'Skill Level *',
            type: 'select',
            required: true,
            options: [
              { value: 'beginner', label: 'Beginner' },
              { value: 'intermediate', label: 'Intermediate' },
              { value: 'advanced', label: 'Advanced' },
              { value: 'all', label: 'All Skill Levels' }
            ],
            defaultValue: 'all'
          },
          { name: 'weightCapacity', label: 'Weight Capacity (kg)', type: 'number', valueAsNumber: true }
        ])
      };

    case 'books':
      return {
        title: 'Add Books & Stationery',
        subtitle: 'Seller Type: Individual Retail • Subcategory: Books & Stationery',
        sections: baseSections('Basic Information', 'Book/Stationery Attributes', [
          {
            name: 'itemCategory',
            label: 'Item Category *',
            type: 'select',
            required: true,
            options: [
              { value: 'book', label: 'Books & Novels' },
              { value: 'stationery', label: 'Writing & Drawing Instruments' },
              { value: 'office_supplies', label: 'Office Supplies & Organizers' },
              { value: 'art_craft_supplies', label: 'Art & Craft Supplies' }
            ]
          },
          {
            name: 'formatBinding',
            label: 'Format / Binding *',
            type: 'select',
            required: true,
            options: [
              { value: 'paperback', label: 'Paperback' },
              { value: 'hardcover', label: 'Hardcover' },
              { value: 'spiral_bound', label: 'Spiral Bound' },
              { value: 'loose_leaf', label: 'Loose Leaf' },
              { value: 'not_applicable', label: 'Not Applicable' }
            ]
          },
          { name: 'publisherBrand', label: 'Publisher / Brand *', type: 'text', required: true },
          { name: 'authorDesigner', label: 'Author / Designer *', type: 'text', required: true },
          { name: 'language', label: 'Language *', type: 'text', required: true, defaultValue: 'English' },
          { name: 'isbnProductCode', label: 'ISBN / Product Code', type: 'text' },
          { name: 'pageCountQty', label: 'Page Count / Qty *', type: 'number', required: true, valueAsNumber: true, defaultValue: 1 }
        ])
      };

    case 'multi_category':
      return {
        title: 'Add Multi-Category Product',
        subtitle: 'Seller Type: Business Seller • Subcategory: Multi-Category Store',
        sections: baseSections('Basic Information', 'Store Attributes', [
          {
            name: 'department',
            label: 'Department *',
            type: 'select',
            required: true,
            options: [
              { value: 'grocery', label: 'Grocery' },
              { value: 'home', label: 'Home & Living' },
              { value: 'electronics', label: 'Electronics' },
              { value: 'clothing', label: 'Clothing' },
              { value: 'general', label: 'General Merchandise' }
            ]
          },
          { name: 'targetAudience', label: 'Target Audience', type: 'text' },
          { name: 'returnWindowDays', label: 'Return Window (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 7 },
          {
            name: 'storageCondition',
            label: 'Storage Condition *',
            type: 'select',
            required: true,
            options: [
              { value: 'dry', label: 'Dry Storage' },
              { value: 'refrigerated', label: 'Refrigerated' },
              { value: 'frozen', label: 'Frozen' },
              { value: 'ambient', label: 'Ambient/Room Temp' }
            ],
            defaultValue: 'ambient'
          }
        ])
      };

    case 'specialty_store':
      return {
        title: 'Add Specialty Product',
        subtitle: 'Seller Type: Business Seller • Subcategory: Specialty Store',
        sections: baseSections('Basic Information', 'Specialty Attributes', [
          { name: 'specialtyArea', label: 'Specialty Area *', type: 'text', placeholder: 'e.g. Pet Care, Organic Foods' },
          { name: 'certifications', label: 'Certification Standards *', type: 'text' },
          { name: 'shelfLifeDays', label: 'Shelf Life (Days)', type: 'number', valueAsNumber: true, defaultValue: 180 },
          { name: 'storageInstructions', label: 'Storage Instructions *', type: 'text' }
        ])
      };

    case 'brand_store':
      return {
        title: 'Add Brand Product',
        subtitle: 'Seller Type: Business Seller • Subcategory: Authorized Brand Store',
        sections: baseSections('Basic Information', 'Brand Store Attributes', [
          { name: 'authId', label: 'Brand Authorization ID *', type: 'text' },
          {
            name: 'brandTier',
            label: 'Brand Tier *',
            type: 'select',
            required: true,
            options: [
              { value: 'luxury', label: 'Luxury / Designer' },
              { value: 'premium', label: 'Premium' },
              { value: 'mass_market', label: 'Mass Market' }
            ],
            defaultValue: 'premium'
          },
          { name: 'originCountry', label: 'Country of Origin *', type: 'text', required: true },
          { name: 'warrantySupport', label: 'Warranty Support Level *', type: 'text' }
        ])
      };

    case 'franchise_store':
      return {
        title: 'Add Franchise Product',
        subtitle: 'Seller Type: Business Seller • Subcategory: Franchise Store',
        sections: baseSections('Basic Information', 'Franchise Attributes', [
          { name: 'franchiseCode', label: 'Franchise Code *', type: 'text', required: true },
          { name: 'territoryCode', label: 'Territory Code *', type: 'text', required: true },
          {
            name: 'supplyCycle',
            label: 'Supply Chain Cycle *',
            type: 'select',
            required: true,
            options: [
              { value: 'daily', label: 'Daily Supply' },
              { value: 'weekly', label: 'Weekly Supply' },
              { value: 'monthly', label: 'Monthly Supply' }
            ],
            defaultValue: 'weekly'
          },
          { name: 'franchiseTier', label: 'Franchise Tier', type: 'text' }
        ])
      };

    case 'supermarket':
      return {
        title: 'Add Supermarket Product',
        subtitle: 'Seller Type: Business Seller • Subcategory: Supermarket / Grocery Store',
        sections: baseSections('Basic Information', 'Grocery Attributes', [
          {
            name: 'supermarketSegment',
            label: 'Supermarket Segment *',
            type: 'select',
            required: true,
            options: [
              { value: 'fresh_produce', label: 'Fresh Produce' },
              { value: 'packaged_food', label: 'Packaged Foods' },
              { value: 'beverages', label: 'Beverages' },
              { value: 'household_fmcg', label: 'Household Essentials' },
              { value: 'personal_care', label: 'Personal Care' }
            ]
          },
          { name: 'expiryPeriodDays', label: 'Expiry Period (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 30 },
          {
            name: 'tempClass',
            label: 'Temperature Class *',
            type: 'select',
            required: true,
            options: [
              { value: 'ambient', label: 'Ambient / Room Temp' },
              { value: 'chilled', label: 'Chilled / Refrigerated' },
              { value: 'frozen', label: 'Frozen' }
            ],
            defaultValue: 'ambient'
          },
          { name: 'allergens', label: 'Allergen Details', type: 'text' },
          {
            name: 'dietaryTag',
            label: 'Dietary Tag *',
            type: 'select',
            required: true,
            options: [
              { value: 'veg', label: 'Vegetarian' },
              { value: 'non_veg', label: 'Non-Vegetarian' },
              { value: 'vegan', label: 'Vegan' },
              { value: 'gluten_free', label: 'Gluten Free' },
              { value: 'organic', label: 'Organic' }
            ],
            defaultValue: 'veg'
          }
        ])
      };

    case 'consumer_goods':
      return {
        title: 'Add Manufactured Consumer Goods',
        subtitle: 'Seller Type: Manufacturer • Subcategory: Consumer Goods Manufacturing',
        sections: baseSections('Basic Information', 'Manufacturing Attributes', [
          {
            name: 'fmcgSegment',
            label: 'FMCG Segment *',
            type: 'select',
            required: true,
            options: [
              { value: 'packaged_food', label: 'Packaged Food' },
              { value: 'apparel', label: 'Apparel' },
              { value: 'personal_care', label: 'Personal Care' },
              { value: 'household_goods', label: 'Household Goods' }
            ]
          },
          { name: 'productionCapacity', label: 'Monthly Production Capacity *', type: 'number', required: true, valueAsNumber: true },
          { name: 'qualityCert', label: 'Quality Certification *', type: 'text', placeholder: 'e.g. ISO 9001' },
          { name: 'materials', label: 'Material Composition *', type: 'text' }
        ])
      };

    case 'industrial':
      return {
        title: 'Add Industrial Product',
        subtitle: 'Seller Type: Manufacturer • Subcategory: Industrial Manufacturing',
        sections: baseSections('Basic Information', 'Industrial Attributes', [
          {
            name: 'industrialSector',
            label: 'Industrial Sector *',
            type: 'select',
            required: true,
            options: [
              { value: 'machinery', label: 'Machinery & Equipment' },
              { value: 'automotive', label: 'Automotive Parts' },
              { value: 'chemical', label: 'Chemicals & Plastics' },
              { value: 'construction', label: 'Construction Materials' },
              { value: 'metallurgy', label: 'Metallurgy & Metal Parts' }
            ]
          },
          { name: 'partNumber', label: 'Part / Model Number *', type: 'text', required: true },
          { name: 'standards', label: 'Technical Standards Complied *', type: 'text', placeholder: 'e.g. ANSI, DIN, CE' },
          { name: 'operatingSpecs', label: 'Safe Operating Parameters *', type: 'text' },
          { name: 'netWeightKg', label: 'Unit Net Weight (kg) *', type: 'number', required: true, valueAsNumber: true }
        ])
      };

    case 'custom_manufacturing':
      return {
        title: 'Add Custom Manufacturing Option',
        subtitle: 'Seller Type: Manufacturer • Subcategory: Custom / OEM Manufacturing',
        sections: baseSections('Basic Information', 'OEM Attributes', [
          {
            name: 'oemTier',
            label: 'OEM Customization Tier *',
            type: 'select',
            required: true,
            options: [
              { value: 'full_custom', label: 'Full Customization' },
              { value: 'semi_custom', label: 'Semi Custom/Labeling' },
              { value: 'design_only', label: 'Design Integration' }
            ]
          },
          { name: 'moq', label: 'Minimum Order Quantity (MOQ) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 500 },
          { name: 'setupCost', label: 'Setup/Tooling Cost', type: 'number', valueAsNumber: true, defaultValue: 0 },
          { name: 'sampleLeadTimeDays', label: 'Sample Lead Time (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 14 }
        ])
      };

    case 'white_label':
      return {
        title: 'Add White Label Product',
        subtitle: 'Seller Type: Manufacturer • Subcategory: White Label Production',
        sections: baseSections('Basic Information', 'White Label Attributes', [
          { name: 'baseCategory', label: 'Product Base Category *', type: 'text' },
          { name: 'labelSpecs', label: 'Label Area Specifications *', type: 'text' },
          {
            name: 'customPackaging',
            label: 'Custom Packaging Offered *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'yes'
          },
          { name: 'bulkLeadTime', label: 'Bulk Production Lead Time (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 21 }
        ])
      };

    case 'private_brand_production':
      return {
        title: 'Add Private Brand Contract Product',
        subtitle: 'Seller Type: Manufacturer • Subcategory: Private Brand Production',
        sections: baseSections('Basic Information', 'Contract Brand Attributes', [
          {
            name: 'brandingScope',
            label: 'Branding Service Scope *',
            type: 'select',
            required: true,
            options: [
              { value: 'custom_logo', label: 'Custom Logo Printing' },
              { value: 'custom_packaging', label: 'Custom Packaging Design' },
              { value: 'full_co_branding', label: 'Full Co-Branding' }
            ]
          },
          { name: 'contractMonths', label: 'Contract Minimum Period (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 12 },
          { name: 'productionTurnaroundDays', label: 'Production Turnaround (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 30 },
          { name: 'minBatchQty', label: 'Minimum Batch Run Qty *', type: 'number', required: true, valueAsNumber: true, defaultValue: 1000 }
        ])
      };

    case 'bulk_distributor':
      return {
        title: 'Add Bulk Distributor Product',
        subtitle: 'Seller Type: Wholesaler • Subcategory: Bulk Distributor',
        sections: baseSections('Basic Information', 'Bulk Distribution Attributes', [
          { name: 'casePackSize', label: 'Case Pack Size (Qty per Box) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 24 },
          { name: 'minPurchaseCases', label: 'Min Purchase Quantity (Cases) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 10 },
          { name: 'handlingClass', label: 'Shipping Handling Class *', type: 'text' },
          { name: 'bulkDiscounts', label: 'Tiered Bulk Discount Structure', type: 'text' }
        ])
      };

    case 'regional_distributor':
      return {
        title: 'Add Regional Distribution Product',
        subtitle: 'Seller Type: Wholesaler • Subcategory: Regional Distributor',
        sections: baseSections('Basic Information', 'Regional Distribution Attributes', [
          { name: 'distributionZone', label: 'Distribution Zone *', type: 'text', placeholder: 'e.g. North Zone, Gujarat State' },
          {
            name: 'hubClass',
            label: 'Logistics Hub Class *',
            type: 'select',
            required: true,
            options: [
              { value: 'small', label: 'Local Warehouse' },
              { value: 'medium', label: 'Regional Hub' },
              { value: 'large', label: 'Mega Fulfillment Center' }
            ],
            defaultValue: 'medium'
          },
          { name: 'transitTimeDays', label: 'Average Transit Time (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 3 },
          { name: 'deliveryTerms', label: 'Delivery Terms *', type: 'text' }
        ])
      };

    case 'national_distributor':
      return {
        title: 'Add National Distribution Product',
        subtitle: 'Seller Type: Wholesaler • Subcategory: National Distributor',
        sections: baseSections('Basic Information', 'National Distribution Attributes', [
          { name: 'coverageReach', label: 'National Coverage Reach *', type: 'text', placeholder: 'e.g. Pan-India, All States' },
          { name: 'logisticsPartner', label: 'Main Logistics Provider *', type: 'text' },
          {
            name: 'specialPermits',
            label: 'Special Transit Permits Required *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'no'
          },
          { name: 'minFreightWeight', label: 'Minimum Freight Weight (kg) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 100 }
        ])
      };

    case 'international_importer':
      return {
        title: 'Add Imported Product',
        subtitle: 'Seller Type: Importer / Exporter • Subcategory: International Importer',
        sections: baseSections('Basic Information', 'Import Attributes', [
          { name: 'originCountry', label: 'Country of Origin *', type: 'text', required: true },
          { name: 'clearancePort', label: 'Customs Clearance Port *', type: 'text', required: true },
          { name: 'hsCode', label: 'Customs HS Code *', type: 'text', required: true },
          { name: 'dutyRate', label: 'Import Duty Rate (%) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 18 }
        ])
      };

    case 'international_exporter':
      return {
        title: 'Add Exported Product',
        subtitle: 'Seller Type: Importer / Exporter • Subcategory: International Exporter',
        sections: baseSections('Basic Information', 'Export Attributes', [
          { name: 'targetMarket', label: 'Target Export Country/Zone *', type: 'text', required: true },
          { name: 'exportLicenseId', label: 'Export License ID *', type: 'text', required: true },
          {
            name: 'certRequired',
            label: 'Phytosanitary/Sanitary Cert Required *',
            type: 'select',
            required: true,
            options: [
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'na', label: 'Not Applicable' }
            ],
            defaultValue: 'na'
          },
          { name: 'complianceSpecs', label: 'Compliance Regulations *', type: 'text', required: true }
        ])
      };

    case 'global_trader':
      return {
        title: 'Add Global Trade Product',
        subtitle: 'Seller Type: Importer / Exporter • Subcategory: Global Trader',
        sections: baseSections('Basic Information', 'Trading Attributes', [
          { name: 'tradeRoutes', label: 'Primary Trade Routes *', type: 'text' },
          { name: 'loadingPort', label: 'Port of Loading *', type: 'text', required: true },
          {
            name: 'currency',
            label: 'Settlement Currency *',
            type: 'select',
            required: true,
            options: [
              { value: 'usd', label: 'USD' },
              { value: 'eur', label: 'EUR' },
              { value: 'gbp', label: 'GBP' },
              { value: 'inr', label: 'INR' }
            ],
            defaultValue: 'usd'
          },
          {
            name: 'settlementMethod',
            label: 'Trade Settlement Protection *',
            type: 'select',
            required: true,
            options: [
              { value: 'letter_of_credit', label: 'Letter of Credit' },
              { value: 'escrow', label: 'Escrow Protection' },
              { value: 'bank_transfer', label: 'SWIFT / Bank Transfer' }
            ],
            defaultValue: 'letter_of_credit'
          }
        ])
      };

    case 'own_brand':
      return {
        title: 'Add Brand Owned Product',
        subtitle: 'Seller Type: Private Label • Subcategory: Own Brand Owner',
        sections: baseSections('Basic Information', 'Brand Attributes', [
          { name: 'trademarkNo', label: 'Trademark Registration Number *', type: 'text', required: true },
          { name: 'launchYear', label: 'Brand Origin Year', type: 'number', valueAsNumber: true },
          { name: 'qualityCert', label: 'Quality Assurance Certification *', type: 'text', required: true },
          { name: 'manufacturingBase', label: 'Primary Manufacturing Base *', type: 'text', required: true }
        ])
      };

    case 'rebranded_products':
      return {
        title: 'Add Rebranded Product',
        subtitle: 'Seller Type: Private Label • Subcategory: Rebranded Products Seller',
        sections: baseSections('Basic Information', 'Rebranding Attributes', [
          { name: 'originalManufacturer', label: 'Original Manufacturer Name *', type: 'text', required: true },
          { name: 'rebrandingCertId', label: 'Rebranding Rights Certificate ID *', type: 'text', required: true },
          { name: 'modifications', label: 'Modification Done (if any)', type: 'text' },
          {
            name: 'warrantyProvider',
            label: 'Warranty Provider *',
            type: 'select',
            required: true,
            options: [
              { value: 'brand_owner', label: 'Rebrander Brand Owner' },
              { value: 'manufacturer', label: 'Original Manufacturer' }
            ],
            defaultValue: 'brand_owner'
          }
        ])
      };

    case 'd2c_brand':
      return {
        title: 'Add D2C Brand Product',
        subtitle: 'Seller Type: Private Label • Subcategory: Direct-to-Consumer Brand',
        sections: baseSections('Basic Information', 'D2C Attributes', [
          {
            name: 'distributionModel',
            label: 'Distribution Model *',
            type: 'select',
            required: true,
            options: [
              { value: 'online_only', label: 'Direct Online Only' },
              { value: 'omnichannel', label: 'Online + Select Retailers' }
            ],
            defaultValue: 'online_only'
          },
          { name: 'returnWindowDays', label: 'Direct Return Policy Window (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 14 },
          {
            name: 'ecoPackaging',
            label: 'Eco-Friendly / Sustainable Packaging *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'no'
          },
          { name: 'packagingDetails', label: 'Signature Packaging Details', type: 'text' }
        ])
      };

    case 'domestic_dropshipper':
      return {
        title: 'Add Domestic Dropship Product',
        subtitle: 'Seller Type: Dropshipper • Subcategory: Domestic Dropshipper',
        sections: baseSections('Basic Information', 'Dropship Attributes', [
          { name: 'fulfillmentPartner', label: 'Dropship Supplier / 3PL Partner *', type: 'text', required: true },
          { name: 'fulfillmentDays', label: 'Fulfillment Lead Time (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 2 },
          {
            name: 'supplierReturns',
            label: 'Supplier-Covered Return Costs *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'no'
          },
          { name: 'shippingStructure', label: 'Shipping Pricing Structure *', type: 'text' }
        ])
      };

    case 'international_dropshipper':
      return {
        title: 'Add International Dropship Product',
        subtitle: 'Seller Type: Dropshipper • Subcategory: International Dropshipper',
        sections: baseSections('Basic Information', 'Intl Dropship Attributes', [
          { name: 'supplierCountry', label: 'Supplier Warehousing Country *', type: 'text', required: true },
          { name: 'carrierMethods', label: 'Carrier Methods Offered *', type: 'text', placeholder: 'e.g. ePacket, DHL, FedEx' },
          { name: 'transitTimeDays', label: 'Average Transit Time (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 15 },
          {
            name: 'dutiesIncluded',
            label: 'Customs / Import Tax Included *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'no'
          }
        ])
      };

    case 'multi_supplier':
      return {
        title: 'Add Multi-Supplier Dropship Product',
        subtitle: 'Seller Type: Dropshipper • Subcategory: Multi-Supplier Dropshipping',
        sections: baseSections('Basic Information', 'Multi-Supplier Attributes', [
          { name: 'supplierCount', label: 'Integrated Supplier Count *', type: 'number', required: true, valueAsNumber: true, defaultValue: 1 },
          { name: 'erpPlatform', label: 'Integration Platform / ERP *', type: 'text', placeholder: 'e.g. Dsers, Oberlo, Custom API' },
          { name: 'processingBuffer', label: 'Order Processing Delay Buffer (Hours) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 24 },
          {
            name: 'backupSupplier',
            label: 'Automated Backup Supplier Enabled *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'yes'
          }
        ])
      };

    case 'software':
      return {
        title: 'Add Software Product',
        subtitle: 'Seller Type: Digital Product • Subcategory: Software & Apps',
        sections: baseSections('Basic Information', 'Software Specifications', [
          { name: 'softwareVersion', label: 'Software Version *', type: 'text', required: true, defaultValue: '1.0.0' },
          { name: 'osCompatibility', label: 'OS Compatibility *', type: 'text', placeholder: 'e.g. Windows 10/11, macOS 13+, Ubuntu 22.04' },
          {
            name: 'licenseType',
            label: 'License Scheme *',
            type: 'select',
            required: true,
            options: [
              { value: 'single_user', label: 'Single User License' },
              { value: 'multi_user', label: 'Multi-User Pack' },
              { value: 'enterprise', label: 'Enterprise Site License' },
              { value: 'subscription', label: 'Recurring Subscription Plan' }
            ],
            defaultValue: 'single_user'
          },
          { name: 'sysRequirements', label: 'Minimum System Requirements *', type: 'textarea', required: true },
          { name: 'fileSizeMb', label: 'Installation File Size (MB) *', type: 'number', required: true, valueAsNumber: true }
        ])
      };

    case 'digital_content':
      return {
        title: 'Add Digital Content',
        subtitle: 'Seller Type: Digital Product • Subcategory: Digital Content',
        sections: baseSections('Basic Information', 'Content Attributes', [
          {
            name: 'contentFormat',
            label: 'Content File Format *',
            type: 'select',
            required: true,
            options: [
              { value: 'video', label: 'MP4 / MOV Video' },
              { value: 'audio', label: 'WAV / MP3 Audio' },
              { value: 'image', label: 'PNG / JPEG / RAW Image' },
              { value: 'document', label: 'PDF / ZIP Bundle' }
            ]
          },
          { name: 'resolution', label: 'Resolution / Spec Class *', type: 'text', placeholder: 'e.g. 4K UHD, 320kbps MP3, 300 DPI' },
          {
            name: 'commercialLicense',
            label: 'Commercial License Included *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'yes'
          },
          { name: 'rightsUsage', label: 'Rights & Usage Limit Guidelines *', type: 'textarea', required: true }
        ])
      };

    case 'courses':
      return {
        title: 'Add Online Course',
        subtitle: 'Seller Type: Digital Product • Subcategory: Online Courses',
        sections: baseSections('Basic Information', 'Course Details', [
          { name: 'courseLanguage', label: 'Primary Language of Course *', type: 'text', required: true, defaultValue: 'English' },
          { name: 'lecturesCount', label: 'Total Lectures / Chapters *', type: 'number', required: true, valueAsNumber: true, defaultValue: 10 },
          { name: 'totalHours', label: 'Total Runtime Duration (Hours) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 2 },
          {
            name: 'targetLevel',
            label: 'Target Audience Level *',
            type: 'select',
            required: true,
            options: [
              { value: 'beginner', label: 'Beginner' },
              { value: 'intermediate', label: 'Intermediate' },
              { value: 'advanced', label: 'Advanced' },
              { value: 'all', label: 'All Levels' }
            ],
            defaultValue: 'all'
          },
          {
            name: 'certificate',
            label: 'Certificate of Completion Included *',
            type: 'select',
            required: true,
            options: yesNoOptions,
            defaultValue: 'yes'
          }
        ])
      };

    case 'templates':
      return {
        title: 'Add Design Template / Asset',
        subtitle: 'Seller Type: Digital Product • Subcategory: Templates & Design Assets',
        sections: baseSections('Basic Information', 'Template Specifications', [
          {
            name: 'coreTool',
            label: 'Software Core Tool *',
            type: 'select',
            required: true,
            options: [
              { value: 'photoshop', label: 'Adobe Photoshop' },
              { value: 'illustrator', label: 'Adobe Illustrator' },
              { value: 'figma', label: 'Figma' },
              { value: 'word', label: 'MS Word' },
              { value: 'excel', label: 'MS Excel' },
              { value: 'powerpoint', label: 'MS PowerPoint' },
              { value: 'general', label: 'General / Platform Independent' }
            ],
            defaultValue: 'general'
          },
          { name: 'dimensions', label: 'Canvas Dimensions / Grid Layout', type: 'text' },
          { name: 'fileExtension', label: 'Raw Export Extension *', type: 'text', placeholder: 'e.g. .fig, .psd, .xlsx' },
          { name: 'assetsList', label: 'List of Assets Included in Zip *', type: 'textarea', required: true }
        ])
      };

    case 'ebooks':
      return {
        title: 'Add E-Book / Guide',
        subtitle: 'Seller Type: Digital Product • Subcategory: E-books & Guides',
        sections: baseSections('Basic Information', 'E-Book Details', [
          { name: 'author', label: 'Author / Writer Name *', type: 'text', required: true },
          {
            name: 'ebookFormat',
            label: 'E-book Format Type *',
            type: 'select',
            required: true,
            options: [
              { value: 'pdf', label: 'PDF format' },
              { value: 'epub', label: 'EPUB format' },
              { value: 'mobi', label: 'MOBI / Kindle format' }
            ],
            defaultValue: 'pdf'
          },
          { name: 'pageCount', label: 'Total Page Count *', type: 'number', required: true, valueAsNumber: true },
          { name: 'publisher', label: 'Publisher House', type: 'text' },
          { name: 'language', label: 'E-book Language *', type: 'text', required: true, defaultValue: 'English' }
        ])
      };

    default:
      // Generic Fallback configuration that works for any subcategory
      return {
        title: `Add ${subcategory.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} Product`,
        subtitle: `Subcategory: ${subcategory.replace(/_/g, ' ')}`,
        sections: [
          {
            title: 'Basic Information',
            fields: [
              { name: 'productName', label: 'Product Name *', type: 'text', required: true },
              { name: 'brand', label: 'Brand *', type: 'text', required: true }
            ]
          }
        ]
      };
  }
};

// -------------------------------------------------------------
// SERVICES CONFIGS
// -------------------------------------------------------------
export const getServiceFormConfig = (subcategory: string): CategoryFormConfig => {
  const baseServiceSections = (title: string, subLabel: string, attrFields: FieldDef[]): FormSection[] => [
    {
      title: 'Service Basics',
      fields: [
        { name: 'serviceName', label: 'Service Name *', type: 'text', required: true },
        ...attrFields.slice(0, 3)
      ]
    },
    {
      title: 'Service Terms & Delivery',
      fields: [
        ...attrFields.slice(3),
        { name: 'price', label: 'Base Price *', type: 'number', required: true, valueAsNumber: true },
        { name: 'location', label: 'Location / Area', type: 'text' }
      ]
    }
  ];

  switch (subcategory) {
    case 'home_services':
      return {
        title: 'Add Home Service',
        subtitle: 'Seller Type: Local Service Provider • Subcategory: Home Services',
        sections: baseServiceSections('Service Basics', 'Fulfillment details', [
          {
            name: 'homeServiceCategory',
            label: 'Home Service Category *',
            type: 'select',
            required: true,
            options: [
              { value: 'plumbing', label: 'Plumbing' },
              { value: 'electrical', label: 'Electrical Repair' },
              { value: 'ac_repair', label: 'AC Repair & Servicing' },
              { value: 'carpentry', label: 'Carpentry' },
              { value: 'painting', label: 'Painting' },
              { value: 'cleaning', label: 'Home Deep Cleaning' }
            ]
          },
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
          { name: 'serviceCoverage', label: 'Service Coverage Area *', type: 'text', required: true, placeholder: 'e.g. Ahmedabad West' },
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
          { name: 'operatingHours', label: 'Operating Hours *', type: 'text', required: true, placeholder: 'e.g. 9:00 AM - 7:00 PM' }
        ])
      };

    case 'accounting':
      return {
        title: 'Add Accounting & Finance Service',
        subtitle: 'Seller Type: Licensed Professional Service • Subcategory: Accounting & Finance',
        sections: [
          {
            title: 'Professional Basics',
            fields: [
              { name: 'serviceName', label: 'Service Name *', type: 'text', required: true },
              {
                name: 'accountingServiceType',
                label: 'Accounting Service Type *',
                type: 'select',
                required: true,
                options: [
                  { value: 'bookkeeping', label: 'Bookkeeping Services' },
                  { value: 'tax_planning_filing', label: 'Tax Planning & Filing' },
                  { value: 'payroll_management', label: 'Payroll Management' }
                ]
              },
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
      };

    default:
      // Generic Fallback configuration that works for any subcategory
      return {
        title: `Add ${subcategory.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} Service`,
        subtitle: `Subcategory: ${subcategory.replace(/_/g, ' ')}`,
        sections: [
          {
            title: 'Service Basics',
            fields: [
              { name: 'serviceName', label: 'Service Name *', type: 'text', required: true },
              { name: 'price', label: 'Base Price *', type: 'number', required: true, valueAsNumber: true },
              { name: 'location', label: 'Service Location', type: 'text' }
            ]
          }
        ]
      };
  }
};
