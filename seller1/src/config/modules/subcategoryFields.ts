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
  const baseSections = (title: string, subLabel: string, attrFields: FieldDef[]): FormSection[] => [
    {
      title: 'Basic Information',
      fields: [
        { name: 'productName', label: 'Product Name *', type: 'text', required: true },
        { name: 'brand', label: 'Brand *', type: 'text', required: true },
        ...attrFields.slice(0, 3)
      ]
    },
    {
      title: 'Product Attributes',
      fields: [
        ...attrFields.slice(3),
        { name: 'mrp', label: 'MRP', type: 'number', valueAsNumber: true },
        { name: 'sellingPrice', label: 'Selling Price', type: 'number', valueAsNumber: true },
        { name: 'stock', label: 'Stock Units', type: 'number', valueAsNumber: true }
      ]
    }
  ];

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
              { name: 'brand', label: 'Brand *', type: 'text', required: true },
              { name: 'mrp', label: 'MRP', type: 'number', valueAsNumber: true },
              { name: 'sellingPrice', label: 'Selling Price', type: 'number', valueAsNumber: true },
              { name: 'stock', label: 'Stock Quantity', type: 'number', valueAsNumber: true }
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
