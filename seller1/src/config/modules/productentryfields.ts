import { FormSection } from './subcategoryFields';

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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
  accessories: {
    label: 'Fashion Accessories',
    sections: [
      {
        title: 'Accessory Attributes',
        fields: [
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Vegetable Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
  // GENERAL FALLBACK
  // ==========================================
  generic_product: {
    label: 'Generic Product Type',
    sections: [
      {
        title: 'Basic Information',
        fields: [
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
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
          { name: 'product_name', label: 'Product Name *', type: 'text', required: true },
          { name: 'brand', label: 'Brand *', type: 'text', required: true }
        ]
      }
    ]
  };
};
