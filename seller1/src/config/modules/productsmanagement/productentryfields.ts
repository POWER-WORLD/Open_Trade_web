import { FormSection } from './subcategoriesFields';

export interface ProductTypeConfig {
  label: string;
  sections: FormSection[];
}

// Helpers for options
const yesNoOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' }
];

const genderOptions = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'unisex', label: 'Unisex' },
  { value: 'kids', label: 'Kids' }
];

const sizeTypeOptions = [
  { value: 'alpha', label: 'Alpha (XS, S, M, L, XL)' },
  { value: 'numeric', label: 'Numeric (28, 30, 32...)' },
  { value: 'free_size', label: 'Free Size' }
];

const warrantyOptions = [
  { value: 'manufacturer', label: 'Manufacturer Warranty' },
  { value: 'seller', label: 'Seller Warranty' },
  { value: 'none', label: 'No Warranty' }
];

const powerSourceOptions = [
  { value: 'battery', label: 'Battery' },
  { value: 'corded_electric', label: 'Corded Electric' },
  { value: 'rechargeable', label: 'Rechargeable Battery' },
  { value: 'hybrid', label: 'Corded + Battery' }
];

const licenseOptions = [
  { value: 'single_user', label: 'Single User' },
  { value: 'multi_user', label: 'Multi-User Pack' },
  { value: 'enterprise', label: 'Enterprise Site' },
  { value: 'subscription', label: 'Subscription Plan' }
];

// Builder functions for product categories
const buildHomeDecorOrCraft = (label: string, materialDefault: string): ProductTypeConfig => ({
  label,
  sections: [
    {
      title: 'Physical Specifications',
      fields: [
        { name: 'productName', label: 'Product Name *', type: 'text', required: true },
        { name: 'brand', label: 'Brand / Creator *', type: 'text', required: true },
        { name: 'material', label: 'Primary Material *', type: 'text', required: true, defaultValue: materialDefault },
        { name: 'color', label: 'Color / Pattern *', type: 'text', required: true },
        { name: 'dimensions', label: 'Dimensions (LxWxH in cm) *', type: 'text', required: true, placeholder: 'e.g. 50 x 30 x 15 cm' },
        { name: 'weight', label: 'Weight (kg)', type: 'number', valueAsNumber: true },
        { name: 'careInstructions', label: 'Care Instructions', type: 'text' }
      ]
    }
  ]
});

const buildDigitalProduct = (label: string, defaultExtension: string): ProductTypeConfig => ({
  label,
  sections: [
    {
      title: 'Digital Package Specifications',
      fields: [
        { name: 'productName', label: 'Software / Asset Name *', type: 'text', required: true },
        { name: 'brand', label: 'Publisher / Brand *', type: 'text', required: true },
        { name: 'softwareVersion', label: 'Version *', type: 'text', required: true, defaultValue: '1.0.0' },
        { name: 'fileExtension', label: 'File Extension *', type: 'text', required: true, defaultValue: defaultExtension },
        { name: 'fileSizeMb', label: 'File Size (MB) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 10 },
        { name: 'licenseType', label: 'License Scheme *', type: 'select', required: true, options: licenseOptions, defaultValue: 'single_user' },
        { name: 'sysRequirements', label: 'Minimum System Requirements *', type: 'textarea', required: true }
      ]
    }
  ]
});

const buildBookOrGuide = (label: string, defaultBinding: string): ProductTypeConfig => ({
  label,
  sections: [
    {
      title: 'Book / Publication Specifications',
      fields: [
        { name: 'productName', label: 'Title *', type: 'text', required: true },
        { name: 'author', label: 'Author / Writer *', type: 'text', required: true },
        { name: 'publisher', label: 'Publisher House *', type: 'text', required: true },
        { name: 'language', label: 'Language *', type: 'text', required: true, defaultValue: 'English' },
        { name: 'pageCount', label: 'Total Pages *', type: 'number', required: true, valueAsNumber: true, defaultValue: 100 },
        {
          name: 'formatBinding',
          label: 'Format / Binding *',
          type: 'select',
          required: true,
          options: [
            { value: 'paperback', label: 'Paperback' },
            { value: 'hardcover', label: 'Hardcover' },
            { value: 'spiral_bound', label: 'Spiral Bound' },
            { value: 'epub', label: 'EPUB / Digital' },
            { value: 'pdf', label: 'PDF format' }
          ],
          defaultValue: defaultBinding
        }
      ]
    }
  ]
});

const buildIndustrialB2B = (label: string): ProductTypeConfig => ({
  label,
  sections: [
    {
      title: 'Industrial & B2B Specs',
      fields: [
        { name: 'productName', label: 'Item Name *', type: 'text', required: true },
        { name: 'brand', label: 'Brand / Manufacturer *', type: 'text', required: true },
        { name: 'partNumber', label: 'Part / Model Number *', type: 'text', required: true },
        { name: 'standards', label: 'Compliance Standards *', type: 'text', required: true, placeholder: 'e.g. ISO 9001, ANSI, CE' },
        { name: 'operatingSpecs', label: 'Operating Specs / Safe Parameters', type: 'textarea', required: true },
        { name: 'netWeightKg', label: 'Unit Net Weight (kg) *', type: 'number', required: true, valueAsNumber: true }
      ]
    }
  ]
});

export const productEntryFields: Record<string, ProductTypeConfig> = {
  // ==========================================
  // FASHION & APPAREL
  // ==========================================
  shoes: {
    label: 'Shoes / Footwear',
    sections: [
      {
        title: 'Footwear Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'gender', label: 'Target Gender *', type: 'select', required: true, options: genderOptions },
          { name: 'material', label: 'Material *', type: 'text', required: true },
          { name: 'color', label: 'Color *', type: 'text', required: true },
          { name: 'sizeType', label: 'Size Type *', type: 'select', required: true, options: sizeTypeOptions },
          { name: 'washCare', label: 'Wash Care / Cleaning *', type: 'text', required: true }
        ]
      }
    ]
  },
  t_shirt: {
    label: 'T-Shirts & Tops',
    sections: [
      {
        title: 'Apparel Attributes',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'gender', label: 'Target Gender *', type: 'select', required: true, options: genderOptions },
          { name: 'material', label: 'Fabric Material *', type: 'text', required: true },
          { name: 'color', label: 'Color *', type: 'text', required: true },
          { name: 'sizeType', label: 'Size Type *', type: 'select', required: true, options: sizeTypeOptions },
          { name: 'sleeveLength', label: 'Sleeve Length', type: 'text', placeholder: 'Short Sleeve, Full Sleeve, Sleeveless' },
          { name: 'washCare', label: 'Wash Care Instructions *', type: 'text', required: true }
        ]
      }
    ]
  },
  jeans: {
    label: 'Jeans & Denim',
    sections: [
      {
        title: 'Denim Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'gender', label: 'Target Gender *', type: 'select', required: true, options: genderOptions },
          { name: 'material', label: 'Denim Blend *', type: 'text', required: true },
          { name: 'color', label: 'Wash / Color *', type: 'text', required: true },
          { name: 'sizeType', label: 'Size Type *', type: 'select', required: true, options: sizeTypeOptions },
          { name: 'fitType', label: 'Fit Type', type: 'text', placeholder: 'Slim Fit, Straight Fit, Skinny' },
          { name: 'washCare', label: 'Wash Care Instructions *', type: 'text', required: true }
        ]
      }
    ]
  },
  ethnic_wear: {
    label: 'Ethnic Wear',
    sections: [
      {
        title: 'Ethnic Apparel Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'gender', label: 'Target Gender *', type: 'select', required: true, options: genderOptions },
          { name: 'material', label: 'Fabric / Material *', type: 'text', required: true },
          { name: 'color', label: 'Color *', type: 'text', required: true },
          { name: 'occasion', label: 'Occasion', type: 'text', placeholder: 'Festive, Wedding, Casual' },
          { name: 'washCare', label: 'Wash Care Instructions *', type: 'text', required: true }
        ]
      }
    ]
  },
  lower_wear: {
    label: 'Lower Wear',
    sections: [
      {
        title: 'Lower Wear Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'gender', label: 'Target Gender *', type: 'select', required: true, options: genderOptions },
          { name: 'material', label: 'Fabric / Material *', type: 'text', required: true },
          { name: 'color', label: 'Color *', type: 'text', required: true },
          { name: 'sizeType', label: 'Size Type *', type: 'select', required: true, options: sizeTypeOptions },
          { name: 'washCare', label: 'Wash Care Instructions *', type: 'text', required: true }
        ]
      }
    ]
  },
  other_fashion: {
    label: 'Other Fashion',
    sections: [
      {
        title: 'Other Fashion Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'material', label: 'Material *', type: 'text', required: true },
          { name: 'color', label: 'Color *', type: 'text', required: true }
        ]
      }
    ]
  },
  accessories: {
    label: 'Fashion Accessories',
    sections: [
      {
        title: 'Accessory Attributes',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'gender', label: 'Gender Target *', type: 'select', required: true, options: genderOptions },
          { name: 'material', label: 'Material *', type: 'text', required: true },
          { name: 'color', label: 'Color / Pattern', type: 'text' }
        ]
      }
    ]
  },

  // ==========================================
  // ELECTRONICS
  // ==========================================
  mobile_phone: {
    label: 'Mobile Phone',
    sections: [
      {
        title: 'Device Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'modelNumber', label: 'Model Number *', type: 'text', required: true },
          { name: 'ramSize', label: 'RAM *', type: 'text', required: true, placeholder: 'e.g. 8 GB' },
          { name: 'storageSize', label: 'Storage *', type: 'text', required: true, placeholder: 'e.g. 128 GB' }
        ]
      },
      {
        title: 'Technical & Warranty Details',
        fields: [
          { name: 'warrantyType', label: 'Warranty Type *', type: 'select', required: true, options: warrantyOptions },
          { name: 'warrantyMonths', label: 'Warranty (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 12 },
          { name: 'powerSource', label: 'Power Source *', type: 'select', required: true, options: powerSourceOptions },
          { name: 'connectivity', label: 'Connectivity', type: 'text', placeholder: 'Bluetooth, Wi-Fi, 5G' },
          { name: 'replacementPolicy', label: 'Replacement Policy *', type: 'text', required: true, defaultValue: '7 Days Replacement' }
        ]
      }
    ]
  },
  laptop: {
    label: 'Laptops & Computers',
    sections: [
      {
        title: 'Computing Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'modelNumber', label: 'Model Number *', type: 'text', required: true },
          { name: 'processor', label: 'Processor *', type: 'text', required: true, placeholder: 'e.g. Intel i7, Apple M2' },
          { name: 'ramSize', label: 'RAM *', type: 'text', required: true, placeholder: 'e.g. 16 GB' },
          { name: 'storageSize', label: 'Storage *', type: 'text', required: true, placeholder: 'e.g. 512 GB SSD' }
        ]
      },
      {
        title: 'System & Warranty Details',
        fields: [
          { name: 'warrantyType', label: 'Warranty Type *', type: 'select', required: true, options: warrantyOptions },
          { name: 'warrantyMonths', label: 'Warranty (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 12 },
          { name: 'powerSource', label: 'Power Source *', type: 'select', required: true, options: powerSourceOptions },
          { name: 'connectivity', label: 'Connectivity', type: 'text', placeholder: 'Wi-Fi 6, Bluetooth 5.2, USB-C' },
          { name: 'replacementPolicy', label: 'Replacement Policy *', type: 'text', required: true, defaultValue: '7 Days Replacement' }
        ]
      }
    ]
  },
  audio_device: {
    label: 'Audio Devices',
    sections: [
      {
        title: 'Audio Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'modelNumber', label: 'Model Number *', type: 'text', required: true }
        ]
      },
      {
        title: 'Technical & Warranty Details',
        fields: [
          { name: 'warrantyType', label: 'Warranty Type *', type: 'select', required: true, options: warrantyOptions },
          { name: 'warrantyMonths', label: 'Warranty (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 12 },
          { name: 'powerSource', label: 'Power Source *', type: 'select', required: true, options: powerSourceOptions },
          { name: 'connectivity', label: 'Connectivity', type: 'text', placeholder: 'e.g. Bluetooth 5.0, 3.5mm Aux' }
        ]
      }
    ]
  },
  wearable_device: {
    label: 'Smart Wearables',
    sections: [
      {
        title: 'Wearable Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'modelNumber', label: 'Model Number *', type: 'text', required: true },
          { name: 'displayType', label: 'Display Type', type: 'text', placeholder: 'e.g. AMOLED, LCD' }
        ]
      },
      {
        title: 'Technical & Warranty Details',
        fields: [
          { name: 'warrantyType', label: 'Warranty Type *', type: 'select', required: true, options: warrantyOptions },
          { name: 'warrantyMonths', label: 'Warranty (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 12 },
          { name: 'powerSource', label: 'Power Source *', type: 'select', required: true, options: powerSourceOptions }
        ]
      }
    ]
  },

  // ==========================================
  // BEAUTY & PERSONAL CARE
  // ==========================================
  skincare_cream: {
    label: 'Skincare Cream & Serum',
    sections: [
      {
        title: 'Skincare Attributes',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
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
          { name: 'netQuantity', label: 'Net Quantity *', type: 'text', required: true, placeholder: 'e.g. 50 g, 100 ml' },
          { name: 'expiryMonths', label: 'Expiry (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 24 },
          { name: 'howToUse', label: 'How To Use *', type: 'text', required: true }
        ]
      }
    ]
  },
  makeup_set: {
    label: 'Makeup & Cosmetics',
    sections: [
      {
        title: 'Cosmetics Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'shadeColor', label: 'Shade / Color *', type: 'text', required: true },
          { name: 'netQuantity', label: 'Net Quantity *', type: 'text', required: true, placeholder: 'e.g. 10 g, 5 ml' },
          { name: 'expiryMonths', label: 'Expiry (Months) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 18 }
        ]
      }
    ]
  },
  fragrance_perfume: {
    label: 'Fragrance & Perfumes',
    sections: [
      {
        title: 'Fragrance Details',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'fragranceNotes', label: 'Fragrance Notes', type: 'text', placeholder: 'e.g. Citrus, Floral, Woody' },
          { name: 'netQuantity', label: 'Volume *', type: 'text', required: true, placeholder: 'e.g. 50 ml, 100 ml' }
        ]
      }
    ]
  },
  haircare_shampoo: {
    label: 'Haircare Products',
    sections: [
      {
        title: 'Haircare Details',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'hairType', label: 'Target Hair Type', type: 'text', placeholder: 'e.g. Dry, Oily, Normal' },
          { name: 'netQuantity', label: 'Net Quantity *', type: 'text', required: true, placeholder: 'e.g. 200 ml' }
        ]
      }
    ]
  },

  // ==========================================
  // SUPERMARKET & GROCERY
  // ==========================================
  milk: {
    label: 'Milk / Dairy',
    sections: [
      {
        title: 'Milk Details',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          {
            name: 'milkType',
            label: 'Milk Type *',
            type: 'select',
            required: true,
            options: [
              { value: 'full_cream', label: 'Full Cream' },
              { value: 'toned', label: 'Toned' },
              { value: 'double_toned', label: 'Double Toned' },
              { value: 'skimmed', label: 'Skimmed' },
              { value: 'organic', label: 'Organic' }
            ]
          },
          { name: 'netQuantity', label: 'Net Quantity *', type: 'text', required: true, placeholder: 'e.g. 500 ml, 1 Litre' },
          { name: 'expiryPeriodDays', label: 'Expiry Period (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 2 },
          {
            name: 'tempClass',
            label: 'Temperature Class *',
            type: 'select',
            required: true,
            options: [
              { value: 'chilled', label: 'Chilled / Refrigerated' },
              { value: 'ambient', label: 'Ambient / Room Temp' }
            ],
            defaultValue: 'chilled'
          }
        ]
      }
    ]
  },
  fresh_vegetables: {
    label: 'Fresh Produce / Vegetables',
    sections: [
      {
        title: 'Produce Information',
        fields: [
          { name: 'productName', label: 'Vegetable Name *', type: 'text', required: true },
          { name: 'origin', label: 'Origin Farm / Source', type: 'text' },
          { name: 'netQuantity', label: 'Pack Weight *', type: 'text', required: true, placeholder: 'e.g. 500 g, 1 kg' },
          { name: 'expiryPeriodDays', label: 'Shelf Life (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 3 },
          {
            name: 'tempClass',
            label: 'Storage Temperature *',
            type: 'select',
            required: true,
            options: [
              { value: 'ambient', label: 'Ambient Room Temp' },
              { value: 'chilled', label: 'Chilled' }
            ],
            defaultValue: 'ambient'
          }
        ]
      }
    ]
  },
  beverages: {
    label: 'Soft Drinks & Beverages',
    sections: [
      {
        title: 'Beverage Details',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'netQuantity', label: 'Volume *', type: 'text', required: true, placeholder: 'e.g. 250 ml, 1 Litre' },
          { name: 'expiryPeriodDays', label: 'Best Before (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 180 },
          { name: 'isCarbonated', label: 'Carbonated? *', type: 'select', required: true, options: yesNoOptions, defaultValue: 'no' }
        ]
      }
    ]
  },
  packaged_snacks: {
    label: 'Packaged Snacks / Food',
    sections: [
      {
        title: 'Snack Details',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'netQuantity', label: 'Net Weight *', type: 'text', required: true, placeholder: 'e.g. 100 g' },
          { name: 'expiryPeriodDays', label: 'Best Before (Days) *', type: 'number', required: true, valueAsNumber: true, defaultValue: 90 },
          {
            name: 'dietaryTag',
            label: 'Dietary Tag *',
            type: 'select',
            required: true,
            options: [
              { value: 'veg', label: 'Vegetarian' },
              { value: 'non_veg', label: 'Non-Vegetarian' },
              { value: 'vegan', label: 'Vegan' },
              { value: 'gluten_free', label: 'Gluten Free' }
            ],
            defaultValue: 'veg'
          }
        ]
      }
    ]
  },

  // ==========================================
  // HOME & DECOR
  // ==========================================
  furniture: buildHomeDecorOrCraft('Furniture', 'Wood'),
  lighting: buildHomeDecorOrCraft('Lighting & Lamps', 'Metal & Glass'),
  kitchenware: buildHomeDecorOrCraft('Kitchen & Dining', 'Stainless Steel'),
  wall_art: buildHomeDecorOrCraft('Wall Decor & Paintings', 'Canvas'),

  // ==========================================
  // HANDMADE & CRAFTS
  // ==========================================
  art_jewelry: buildHomeDecorOrCraft('Artisanal Jewelry', 'Silver & Gemstones'),
  pottery_clay: buildHomeDecorOrCraft('Pottery & Ceramics', 'Clay'),
  woodwork_craft: buildHomeDecorOrCraft('Woodworked Crafts', 'Teak Wood'),
  paintings: buildHomeDecorOrCraft('Fine Art Paintings', 'Canvas'),

  // ==========================================
  // SPORTS & OUTDOOR
  // ==========================================
  fitness_gear: buildHomeDecorOrCraft('Fitness & Gym Gear', 'Steel & Rubber'),
  camping_equipment: buildHomeDecorOrCraft('Camping & Outdoor Gear', 'Nylon & Aluminum'),
  sportswear: {
    label: 'Sportswear & Apparel',
    sections: [
      {
        title: 'Sportswear Specifications',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true },
          { name: 'gender', label: 'Target Gender *', type: 'select', required: true, options: genderOptions },
          { name: 'material', label: 'Fabric Composition *', type: 'text', required: true, defaultValue: 'Polyester Blend' },
          { name: 'color', label: 'Color *', type: 'text', required: true },
          { name: 'sizeType', label: 'Size Type *', type: 'select', required: true, options: sizeTypeOptions }
        ]
      }
    ]
  },
  indoor_games: buildHomeDecorOrCraft('Indoor Games & Boardgames', 'Cardboard & Plastic'),

  // ==========================================
  // BOOKS & STATIONERY
  // ==========================================
  novel_book: buildBookOrGuide('Novels & Literature', 'paperback'),
  textbook: buildBookOrGuide('Educational Textbooks', 'paperback'),
  office_stationery: buildHomeDecorOrCraft('Office & School Stationery', 'Paper'),
  art_supplies: buildHomeDecorOrCraft('Art & Craft Supplies', 'Mixed'),

  // ==========================================
  // DIGITAL PRODUCTS
  // ==========================================
  desktop_app: buildDigitalProduct('Desktop Application', '.exe / .dmg'),
  mobile_app: buildDigitalProduct('Mobile Application', '.apk / .ipa'),
  saas_subscription: buildDigitalProduct('SaaS / Cloud Subscription', 'Cloud License'),
  video_footage: buildDigitalProduct('Digital Video Footage', '.mp4'),
  sound_effect_pack: buildDigitalProduct('Sound Effect / Audio Pack', '.wav'),
  stock_photo_album: buildDigitalProduct('Stock Photo Album', '.zip / .jpg'),
  coding_course: buildDigitalProduct('Coding / Programming Course', 'Online Course License'),
  marketing_bootcamp: buildDigitalProduct('Marketing Bootcamp Access', 'Online Bootcamp License'),
  figma_ui_kit: buildDigitalProduct('Figma UI Kit / Template', '.fig'),
  excel_financial_planner: buildDigitalProduct('Excel Financial Planner', '.xlsx'),
  notion_dashboard: buildDigitalProduct('Notion Dashboard Template', 'Notion Link'),
  cooking_ebook: buildBookOrGuide('Cooking & Recipe E-book', 'epub'),
  tech_guide_pdf: buildBookOrGuide('Technical Guide PDF', 'pdf'),

  // ==========================================
  // WHOLESALE & B2B / INDUSTRIAL
  // ==========================================
  raw_materials: buildIndustrialB2B('Raw Manufacturing Materials'),
  wholesale_inventory: buildIndustrialB2B('Wholesale Inventory Batch'),
  procurement_supplies: buildIndustrialB2B('Enterprise Procurement Supplies'),
  general_grocery: buildHomeDecorOrCraft('Bulk General Grocery', 'Organic'),
  general_apparel: buildHomeDecorOrCraft('Bulk Apparel Inventory', 'Cotton'),
  general_merchandise: buildHomeDecorOrCraft('Bulk General Merchandise', 'Mixed'),
  pet_food: buildHomeDecorOrCraft('Specialty Pet Food', 'Organic'),
  organic_supplement: buildHomeDecorOrCraft('Organic Health Supplement', 'Powder/Capsules'),
  niche_health_product: buildHomeDecorOrCraft('Specialty Health Device', 'Plastic & Electronics'),
  branded_apparel: buildHomeDecorOrCraft('Branded Apparel', 'Cotton'),
  branded_electronics: buildIndustrialB2B('Branded Electronics / Gadgets'),
  luxury_watch: buildHomeDecorOrCraft('Luxury / Branded Watches', 'Stainless Steel & Sapphire'),
  franchise_ingredient: buildHomeDecorOrCraft('Franchise Core Ingredients', 'Food Grade'),
  franchise_branded_item: buildHomeDecorOrCraft('Franchise Branded Merchandise', 'Mixed'),
  manufactured_toy: buildHomeDecorOrCraft('Manufactured Toys & Games', 'ABS Plastic'),
  plastic_goods: buildHomeDecorOrCraft('Manufactured Plastic Products', 'Polyethylene'),
  packaged_clothing: buildHomeDecorOrCraft('Manufactured Packaged Clothing', 'Polyester'),
  industrial_part: buildIndustrialB2B('Industrial Machine Part'),
  heavy_machinery_tool: buildIndustrialB2B('Heavy Machinery / Tooling'),
  chemical_solvent: buildIndustrialB2B('Industrial Chemical Solvent'),
  oem_molded_part: buildIndustrialB2B('OEM Custom Molded Part'),
  custom_printed_packaging: buildHomeDecorOrCraft('Custom Printed Packaging Boxes', 'Corrugated Cardboard'),
  white_label_shampoo: buildHomeDecorOrCraft('White Label Shampoo / Soap', 'Cosmetic Liquid'),
  white_label_shirt: buildHomeDecorOrCraft('White Label Shirt Apparel', 'Cotton'),
  private_brand_beverage: buildHomeDecorOrCraft('Private Brand Soda / Juice', 'PET Bottle'),
  private_brand_apparel: buildHomeDecorOrCraft('Private Brand Contract Apparel', 'Polyester'),
  bulk_rice_pallet: buildIndustrialB2B('Bulk Rice / Grains Pallet'),
  bulk_beverage_crates: buildIndustrialB2B('Bulk Beverage Crates'),
  regional_consignment_batch: buildIndustrialB2B('Regional Consignment Batch'),
  national_freight_cargo: buildIndustrialB2B('National Freight / Bulk Pallet'),
  imported_wine: buildHomeDecorOrCraft('Imported Wine & Spirits', 'Glass Bottle'),
  imported_electronics: buildIndustrialB2B('Imported Electronic Appliance'),
  exported_handicraft: buildHomeDecorOrCraft('Exported Traditional Handicraft', 'Clay & Wood'),
  exported_spices: buildHomeDecorOrCraft('Exported Organic Spices', 'Ground/Raw'),
  cross_border_commodity: buildIndustrialB2B('Cross-Border Trading Commodity'),
  exclusive_apparel: buildHomeDecorOrCraft('Exclusive Own Brand Apparel', 'Organic Cotton'),
  trademarked_accessory: buildHomeDecorOrCraft('Trademarked Brand Accessory', 'Leather'),
  rebranded_smartwatch: buildIndustrialB2B('Rebranded Smartwatch Device'),
  rebranded_shoes: buildHomeDecorOrCraft('Rebranded Fashion Shoes', 'Synthetic Leather'),
  d2c_cosmetics: buildHomeDecorOrCraft('D2C Cosmetics / Makeup', 'Organic Formula'),
  d2c_apparel: buildHomeDecorOrCraft('D2C Apparel / T-Shirt', 'Pima Cotton'),
  dropshipped_phone_case: buildHomeDecorOrCraft('Dropshipped Phone Case', 'TPU Silicone'),
  dropshipped_decor: buildHomeDecorOrCraft('Dropshipped Home Decor Lamp', 'Plastic & LED'),
  intl_dropshipped_gadget: buildIndustrialB2B('International Dropshipped Gadget'),
  multi_supplier_inventory: buildIndustrialB2B('Multi-Supplier Synced Inventory'),

  // ==========================================
  // GENERAL FALLBACK
  // ==========================================
  generic_product: {
    label: 'Generic Product Type',
    sections: [
      {
        title: 'Basic Information',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true }
        ]
      }
    ]
  }
};

// Generates dynamic fallback product config for unlisted product keys
export const getProductTypeConfig = (productKey: string): ProductTypeConfig => {
  const found = productEntryFields[productKey];
  if (found) return found;

  const readableLabel = productKey
    .split('_')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    label: readableLabel,
    sections: [
      {
        title: 'Product Details',
        fields: [
          { name: 'productName', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true }
        ]
      }
    ]
  };
};
