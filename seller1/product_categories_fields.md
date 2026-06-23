# Product Categories & Dynamic Form Fields Specification

This document details the universal and category-specific fields required for adding products across various business types in the Seller Application. 

The Seller Application uses a dynamic form engine (`DynamicCategoryForm.tsx`) driven by configurations defined in `subcategoryFields.ts`. All fields listed under the **Attributes** sections are stored in the product's flexible `attributes` object in MongoDB, ensuring a schema-less backend that handles arbitrary metadata without database modifications.

---

## Universal Base Fields
No matter the category, every product addition form includes these foundational fields at the top or bottom of the page:
1. **Product Name** (`productName`): `text` | Required | Minimum 3 chars.
2. **Brand** (`brand`): `text` | Required.
3. **Description** (`description`): `richtext` | Required | Minimum 15 chars.
4. **Product Images** (`images`): `image-upload` | Optional.

---

## Product Category Field Mappings

### 1. Individual Retail (Individual Retail Seller)

#### A. Fashion & Apparel (`fashion`)
*Universal for men's, women's, kids' clothing, footwear, and accessories.*
* **Fashion Category** (`fashionCategory`): `select` | Required
  * Options: `mens_wear` (Men's Wear), `womens_wear` (Women's Wear), `kids_wear` (Kids Wear), `ethnic_wear` (Ethnic Wear), `footwear` (Footwear), `accessories` (Fashion Accessories)
* **Target Gender** (`gender`): `select` | Required
  * Options: `men` (Men), `women` (Women), `unisex` (Unisex), `kids` (Kids)
* **Material** (`material`): `text` | Required
* **Color** (`color`): `text` | Required
* **Size Type** (`sizeType`): `select` | Required
  * Options: `alpha` (Alpha (XS, S, M, L, XL)), `numeric` (Numeric), `free_size` (Free Size)
* **Season** (`season`): `select` | Optional | Default: `all_season`
  * Options: `all_season` (All Season), `summer` (Summer), `winter` (Winter), `festive` (Festive)
* **Wash Care Instructions** (`washCare`): `text` | Required

#### B. Electronics & Gadgets (`electronics`)
*Universal for mobile phones, laptops, audio equipment, smart home devices, and wearables.*
* **Electronics Category** (`electronicsCategory`): `select` | Required
  * Options: `mobiles` (Mobile Phones), `laptops` (Laptops), `audio` (Audio Devices), `home_appliances_small` (Small Home Appliances), `wearables` (Wearables), `accessories` (Electronics Accessories)
* **Model Number** (`modelNumber`): `text` | Required
* **Warranty Type** (`warrantyType`): `select` | Required
  * Options: `manufacturer` (Manufacturer Warranty), `seller` (Seller Warranty), `none` (No Warranty)
* **Warranty (Months)** (`warrantyMonths`): `number` | Required | Default: `12`
* **Power Source** (`powerSource`): `select` | Required
  * Options: `battery` (Battery), `corded_electric` (Corded Electric), `rechargeable` (Rechargeable Battery), `hybrid` (Corded + Battery)
* **Connectivity** (`connectivity`): `text` | Optional
* **Replacement Policy** (`replacementPolicy`): `text` | Required

#### C. Home & Decor (`home_decor`)
*Universal for furniture, lighting, kitchenware, bedding, and home accessories.*
* **Decor Category** (`decorCategory`): `select` | Required
  * Options: `furniture` (Furniture), `lighting` (Lighting), `home_textiles` (Home Textiles), `kitchenware` (Kitchen & Dining), `wall_decor` (Wall Decor), `garden` (Garden & Patio)
* **Primary Material** (`material`): `text` | Required
* **Dimensions (LxWxH in cm)** (`dimensions`): `text` | Required
* **Color** (`color`): `text` | Required
* **Weight (kg)** (`weight`): `number` | Optional
* **Care Instructions** (`careInstructions`): `text` | Optional

#### D. Handmade & Crafts (`handmade`)
*Universal for artisanal, custom-made, art, and custom crafts.*
* **Craft Category** (`craftCategory`): `select` | Required
  * Options: `jewelry` (Jewelry), `art` (Art & Painting), `pottery` (Pottery & Ceramics), `woodworking` (Woodworking), `textiles` (Handwoven Textiles), `custom` (Custom Crafts)
* **Creation Method** (`creationMethod`): `text` | Required
* **Primary Material** (`material`): `text` | Required
* **Customization Available** (`customizationAvailable`): `select` | Required | Default: `no`
  * Options: `yes` (Yes), `no` (No)
* **Production Lead Time (Days)** (`productionTimeDays`): `number` | Required | Default: `3`

#### E. Beauty & Personal Care (`beauty`)
*Universal for skincare, makeup, haircare, and personal hygiene products.*
* **Beauty Category** (`beautyCategory`): `select` | Required
  * Options: `skincare` (Skincare), `haircare` (Haircare), `makeup` (Makeup), `bodycare` (Body Care), `fragrance` (Fragrance)
* **Product Form** (`productForm`): `select` | Required
  * Options: `cream` (Cream), `gel` (Gel), `serum` (Serum), `oil` (Oil), `liquid` (Liquid)
* **Target Skin Type** (`skinType`): `select` | Required | Default: `all`
  * Options: `all` (All Skin Types), `dry` (Dry Skin), `oily` (Oily Skin), `combination` (Combination Skin)
* **Key Ingredients** (`keyIngredients`): `text` | Required
* **Net Quantity** (`netQuantity`): `text` | Required (e.g. '100 ml', '50 g')
* **Fragrance Type** (`fragrance`): `select` | Required
  * Options: `fragrance_free` (Fragrance Free), `mild` (Mild Fragrance), `strong` (Strong Fragrance)
* **Expiry Period (Months)** (`expiryMonths`): `number` | Required | Default: `24`
* **Batch Code** (`batchCode`): `text` | Required
* **How To Use** (`howToUse`): `text` | Required

#### F. Sports & Outdoor (`sports`)
*Universal for gym gear, sportswear, team sports equipment, and camping gear.*
* **Sports Category** (`sportsCategory`): `select` | Required
  * Options: `fitness` (Fitness & Gym), `outdoor_camping` (Outdoor & Camping), `team_sports` (Team Sports), `indoor_games` (Indoor Games), `sportswear` (Sportswear)
* **Size / Dimensions** (`size`): `text` | Optional
* **Material** (`material`): `text` | Required
* **Skill Level** (`skillLevel`): `select` | Required | Default: `all`
  * Options: `beginner` (Beginner), `intermediate` (Intermediate), `advanced` (Advanced), `all` (All Skill Levels)
* **Weight Capacity (kg)** (`weightCapacity`): `number` | Optional

#### G. Books & Stationery (`books`)
*Universal for novels, educational materials, school/office supplies, and greeting cards.*
* **Item Category** (`itemCategory`): `select` | Required
  * Options: `book` (Books & Novels), `stationery` (Writing & Drawing Instruments), `office_supplies` (Office Supplies & Organizers), `art_craft_supplies` (Art & Craft Supplies)
* **Format / Binding** (`formatBinding`): `select` | Required
  * Options: `paperback` (Paperback), `hardcover` (Hardcover), `spiral_bound` (Spiral Bound), `loose_leaf` (Loose Leaf), `not_applicable` (Not Applicable)
* **Publisher / Brand** (`publisherBrand`): `text` | Required
* **Author / Designer** (`authorDesigner`): `text` | Required
* **Language** (`language`): `text` | Required | Default: `English`
* **ISBN / Product Code** (`isbnProductCode`): `text` | Optional
* **Page Count / Quantity** (`pageCountQty`): `number` | Required | Default: `1`

---

### 2. Registered Business Seller (Business Seller)

#### A. Multi-Category Store (`multi_category`)
*Universal for departmental stores, catalog items, and general merchants.*
* **Department** (`department`): `select` | Required
  * Options: `grocery` (Grocery), `home` (Home & Living), `electronics` (Electronics), `clothing` (Clothing), `general` (General Merchandise)
* **Target Audience** (`targetAudience`): `text` | Optional
* **Return Window (Days)** (`returnWindowDays`): `number` | Required | Default: `7`
* **Storage Condition** (`storageCondition`): `select` | Required | Default: `ambient`
  * Options: `dry` (Dry Storage), `refrigerated` (Refrigerated), `frozen` (Frozen), `ambient` (Ambient/Room Temp)

#### B. Specialty Store (`specialty_store`)
*Universal for niche stores (e.g., pet food, organic products, medical supplies).*
* **Specialty Area** (`specialtyArea`): `text` | Required (e.g. 'Pet Care', 'Organic Foods')
* **Certification Standards** (`certifications`): `text` | Required
* **Shelf Life (Days)** (`shelfLifeDays`): `number` | Optional | Default: `180`
* **Storage Instructions** (`storageInstructions`): `text` | Required

#### C. Brand Store (`brand_store`)
*Universal for authorized outlets, single-brand flagships, and luxury retail.*
* **Trademark / Authorization ID** (`authId`): `text` | Required
* **Brand Tier** (`brandTier`): `select` | Required | Default: `premium`
  * Options: `luxury` (Luxury / Designer), `premium` (Premium), `mass_market` (Mass Market)
* **Country of Origin** (`originCountry`): `text` | Required
* **Warranty Support Level** (`warrantySupport`): `text` | Required

#### D. Franchise Store (`franchise_store`)
*Universal for chain outlets, quick service retail products, and franchise catalog additions.*
* **Franchise Code** (`franchiseCode`): `text` | Required
* **Territory Code** (`territoryCode`): `text` | Required
* **Supply Chain Cycle** (`supplyCycle`): `select` | Required | Default: `weekly`
  * Options: `daily` (Daily Supply), `weekly` (Weekly Supply), `monthly` (Monthly Supply)
* **Franchise Tier** (`franchiseTier`): `text` | Optional

#### E. Supermarket / Grocery Store (`supermarket`)
*Universal for food items, beverages, fresh greens, and household FMCG.*
* **Supermarket Segment** (`supermarketSegment`): `select` | Required
  * Options: `fresh_produce` (Fresh Produce), `packaged_food` (Packaged Foods), `beverages` (Beverages), `household_fmcg` (Household Essentials), `personal_care` (Personal Care)
* **Expiry Period (Days)** (`expiryPeriodDays`): `number` | Required | Default: `30`
* **Temperature Class** (`tempClass`): `select` | Required | Default: `ambient`
  * Options: `ambient` (Ambient / Room Temp), `chilled` (Chilled / Refrigerated), `frozen` (Frozen)
* **Allergen Details** (`allergens`): `text` | Optional
* **Dietary Tag** (`dietaryTag`): `select` | Required | Default: `veg`
  * Options: `veg` (Vegetarian), `non_veg` (Non-Vegetarian), `vegan` (Vegan), `gluten_free` (Gluten Free), `organic` (Organic)

---

### 3. Manufacturer / Producer

#### A. Consumer Goods Manufacturing (`consumer_goods`)
*Universal for bulk consumer goods like toys, small appliances, packaged clothes.*
* **FMCG Segment** (`fmcgSegment`): `select` | Required
  * Options: `packaged_food` (Packaged Food), `apparel` (Apparel), `personal_care` (Personal Care), `household_goods` (Household Goods)
* **Monthly Production Capacity** (`productionCapacity`): `number` | Required
* **Quality Certification** (`qualityCert`): `text` | Required (e.g. 'ISO 9001')
* **Material Composition** (`materials`): `text` | Required

#### B. Industrial Manufacturing (`industrial`)
*Universal for industrial parts, tooling, components, machinery, and raw industrial materials.*
* **Industrial Sector** (`industrialSector`): `select` | Required
  * Options: `machinery` (Machinery & Equipment), `automotive` (Automotive Parts), `chemical` (Chemicals & Plastics), `construction` (Construction Materials), `metallurgy` (Metallurgy & Metal Parts)
* **Part / Model Number** (`partNumber`): `text` | Required
* **Technical Standards Complied** (`standards`): `text` | Required (e.g. 'ANSI', 'DIN', 'CE')
* **Safe Operating Parameters** (`operatingSpecs`): `text` | Required
* **Unit Net Weight (kg)** (`netWeightKg`): `number` | Required

#### C. Custom / OEM Manufacturing (`custom_manufacturing`)
*Universal for bespoke contract manufacturing, custom designs, and raw print jobs.*
* **OEM Customization Tier** (`oemTier`): `select` | Required
  * Options: `full_custom` (Full Customization), `semi_custom` (Semi Custom/Labeling), `design_only` (Design Integration)
* **Minimum Order Quantity (MOQ)** (`moq`): `number` | Required | Default: `500`
* **Setup/Tooling Cost** (`setupCost`): `number` | Optional | Default: `0`
* **Sample Lead Time (Days)** (`sampleLeadTimeDays`): `number` | Required | Default: `14`

#### D. White Label Production (`white_label`)
*Universal for products made for rebranding by other retailers (no brand mark).*
* **Product Base Category** (`baseCategory`): `text` | Required
* **Label Area Specifications** (`labelSpecs`): `text` | Required
* **Custom Packaging Offered** (`customPackaging`): `select` | Required | Default: `yes`
  * Options: `yes` (Yes), `no` (No)
* **Bulk Production Lead Time (Days)** (`bulkLeadTime`): `number` | Required | Default: `21`

#### E. Private Brand Production (`private_brand_production`)
*Universal for contract manufacturers making products under a proprietary contract brand.*
* **Branding Service Scope** (`brandingScope`): `select` | Required
  * Options: `custom_logo` (Custom Logo Printing), `custom_packaging` (Custom Packaging Design), `full_co_branding` (Full Co-Branding)
* **Contract Minimum Period (Months)** (`contractMonths`): `number` | Required | Default: `12`
* **Production Turnaround (Days)** (`productionTurnaroundDays`): `number` | Required | Default: `30`
* **Minimum Batch Run Qty** (`minBatchQty`): `number` | Required | Default: `1000`

---

### 4. Wholesaler / Distributor

#### A. Bulk Distributor (`bulk_distributor`)
*Universal for heavy cargo distribution, bulk cases, and bulk retail packs.*
* **Case Pack Size (Quantity per Box)** (`casePackSize`): `number` | Required | Default: `24`
* **Minimum Purchase Quantity (Cases)** (`minPurchaseCases`): `number` | Required | Default: `10`
* **Shipping Handling Class** (`handlingClass`): `text` | Required
* **Tiered Bulk Discount Structure** (`bulkDiscounts`): `text` | Optional

#### B. B2B Supplier (`b2b_supplier`)
*Universal for regular vendors supplying business enterprises with recurring inventory contracts.*
* **Product Category** (`productCategory`): `text` | Required
* **Industry Segment** (`industrySegment`): `select` | Required
  * Options: `retail_chain` (Retail Chain Supply), `hospitality` (Hospitality), `healthcare` (Healthcare), `manufacturing` (Manufacturing), `institutional` (Institutional Buyers)
* **Supplier Vendor Class** (`supplierClass`): `select` | Required
  * Options: `primary_vendor` (Primary Vendor), `secondary_vendor` (Secondary Vendor), `approved_vendor` (Approved Vendor)
* **Procurement Mode** (`procurementType`): `select` | Required
  * Options: `rate_contract` (Rate Contract), `spot_purchase` (Spot Purchase), `blanket_order` (Blanket Order)
* **Contract Type** (`contractType`): `select` | Required
  * Options: `annual` (Annual Contract), `quarterly` (Quarterly Contract)
* **Contract Term (Months)** (`contractTermMonths`): `number` | Required | Default: `12`
* **Minimum Contract Qty** (`minimumCommitmentQty`): `number` | Required
* **Lead Time (Days)** (`leadTimeDays`): `number` | Required | Default: `5`
* **Dispatch Terms** (`dispatchModel`): `select` | Required
  * Options: `ex_works` (Ex-Works), `supplier_delivered` (Supplier Delivered)
* **Payment Terms Allowed** (`paymentTerms`): `select` | Required
  * Options: `advance` (Advance Payment), `net_30` (Net 30)
* **Credit Period (Days)** (`creditDays`): `number` | Optional | Default: `0`
* **Incoterm Standard** (`incoterm`): `select` | Required
  * Options: `exw` (EXW), `fob` (FOB), `ddp` (DDP)

#### C. Regional Distributor (`regional_distributor`)
*Universal for regional distribution partners (state level, zone level).*
* **Distribution Zone** (`distributionZone`): `text` | Required (e.g. 'North Zone', 'Gujarat State')
* **Logistics Hub Class** (`hubClass`): `select` | Required | Default: `medium`
  * Options: `small` (Local Warehouse), `medium` (Regional Hub), `large` (Mega Fulfillment Center)
* **Average Transit Time (Days)** (`transitTimeDays`): `number` | Required | Default: `3`
* **Delivery Terms** (`deliveryTerms`): `text` | Required

#### D. National Distributor (`national_distributor`)
*Universal for nationwide product sales, supplying regional hubs.*
* **National Coverage Reach** (`coverageReach`): `text` | Required (e.g. 'Pan-India', 'All States')
* **Main Logistics Provider** (`logisticsPartner`): `text` | Required
* **Special Transit Permits Required** (`specialPermits`): `select` | Required | Default: `no`
  * Options: `yes` (Yes), `no` (No)
* **Minimum Freight Weight (kg)** (`minFreightWeight`): `number` | Required | Default: `100`

---

### 5. Importer / Exporter

#### A. International Importer (`international_importer`)
*Universal for foreign imports, clearance agents, and imported retail goods.*
* **Country of Origin** (`originCountry`): `text` | Required
* **Customs Clearance Port** (`clearancePort`): `text` | Required
* **Customs HS Code** (`hsCode`): `text` | Required
* **Import Duty Rate (%)** (`dutyRate`): `number` | Required | Default: `18`

#### B. International Exporter (`international_exporter`)
*Universal for exporting local crafts, textiles, industrial products to foreign markets.*
* **Target Export Country/Zone** (`targetMarket`): `text` | Required
* **Export License ID** (`exportLicenseId`): `text` | Required
* **Phytosanitary/Sanitary Certificate Required** (`certRequired`): `select` | Required | Default: `na`
  * Options: `yes` (Yes), `no` (No), `na` (Not Applicable)
* **Compliance Regulations** (`complianceSpecs`): `text` | Required

#### C. Global Trader (`global_trader`)
*Universal for multi-country sourcing, cross-border trading houses.*
* **Primary Trade Routes** (`tradeRoutes`): `text` | Required
* **Port of Loading** (`loadingPort`): `text` | Required
* **Settlement Currency** (`currency`): `select` | Required | Default: `usd`
  * Options: `usd` (USD), `eur` (EUR), `gbp` (GBP), `inr` (INR)
* **Trade Settlement Protection** (`settlementMethod`): `select` | Required | Default: `letter_of_credit`
  * Options: `letter_of_credit` (Letter of Credit), `escrow` (Escrow Protection), `bank_transfer` (SWIFT / Bank Transfer)

---

### 6. Private Label Brand Owner

#### A. Own Brand Owner (`own_brand`)
*Universal for proprietary brands launching their exclusive catalog.*
* **Trademark Registration Number** (`trademarkNo`): `text` | Required
* **Brand Origin Year** (`launchYear`): `number` | Optional
* **Quality Assurance Certification** (`qualityCert`): `text` | Required
* **Primary Manufacturing Base** (`manufacturingBase`): `text` | Required

#### B. Rebranded Products Seller (`rebranded_products`)
*Universal for businesses procuring generic products and rebranding them.*
* **Original Manufacturer Name** (`originalManufacturer`): `text` | Required
* **Rebranding Rights Certificate ID** (`rebrandingCertId`): `text` | Required
* **Modification Done (if any)** (`modifications`): `text` | Optional
* **Warranty Provider** (`warrantyProvider`): `select` | Required | Default: `brand_owner`
  * Options: `brand_owner` (Rebrander Brand Owner), `manufacturer` (Original Manufacturer)

#### C. Direct-to-Consumer Brand (`d2c_brand`)
*Universal for online D2C products, apparel, cosmetics, custom home accessories.*
* **Distribution Model** (`distributionModel`): `select` | Required | Default: `online_only`
  * Options: `online_only` (Direct Online Only), `omnichannel` (Online + Select Retailers)
* **Direct Return Policy Window (Days)** (`returnWindowDays`): `number` | Required | Default: `14`
* **Eco-Friendly / Sustainable Packaging** (`ecoPackaging`): `select` | Required | Default: `no`
  * Options: `yes` (Yes), `no` (No)
* **Signature Packaging Details** (`packagingDetails`): `text` | Optional

---

### 7. Dropshipper

#### A. Domestic Dropshipper (`domestic_dropshipper`)
*Universal for domestic dropshipping products (local warehousing).*
* **Dropship Supplier / 3PL Partner** (`fulfillmentPartner`): `text` | Required
* **Fulfillment Lead Time (Days)** (`fulfillmentDays`): `number` | Required | Default: `2`
* **Supplier-Covered Return Costs** (`supplierReturns`): `select` | Required | Default: `no`
  * Options: `yes` (Yes), `no` (No)
* **Shipping Pricing Structure** (`shippingStructure`): `text` | Required

#### B. International Dropshipper (`international_dropshipper`)
*Universal for international dropshipping (e.g. from China or USA).*
* **Supplier Warehousing Country** (`supplierCountry`): `text` | Required
* **Carrier Methods Offered** (`carrierMethods`): `text` | Required (e.g. 'ePacket, DHL, FedEx')
* **Average Transit Time (Days)** (`transitTimeDays`): `number` | Required | Default: `15`
* **Customs / Import Tax Included in Price** (`dutiesIncluded`): `select` | Required | Default: `no`
  * Options: `yes` (Yes), `no` (No)

#### C. Multi-Supplier Dropshipping (`multi_supplier`)
*Universal for inventory sourced dynamically from multiple warehouses/suppliers.*
* **Integrated Supplier Count** (`supplierCount`): `number` | Required | Default: `1`
* **Integration Platform / ERP** (`erpPlatform`): `text` | Required (e.g. 'Dsers, Oberlo, Custom API')
* **Order Processing Delay Buffer (Hours)** (`processingBuffer`): `number` | Required | Default: `24`
* **Automated Backup Supplier Enabled** (`backupSupplier`): `select` | Required | Default: `yes`
  * Options: `yes` (Yes), `no` (No)

---

### 8. Digital Product Seller

#### A. Software & Apps (`software`)
*Universal for software downloads, mobile apps, SaaS subscriptions, game files.*
* **Software Version** (`softwareVersion`): `text` | Required | Default: `1.0.0`
* **Operating System Compatibility** (`osCompatibility`): `text` | Required (e.g. 'Windows 10/11, macOS 13+, Ubuntu 22.04')
* **License Scheme** (`licenseType`): `select` | Required | Default: `single_user`
  * Options: `single_user` (Single User License), `multi_user` (Multi-User Pack), `enterprise` (Enterprise Site License), `subscription` (Recurring Subscription Plan)
* **Minimum System Requirements** (`sysRequirements`): `textarea` | Required
* **Installation File Size (MB)** (`fileSizeMb`): `number` | Required

#### B. Digital Content (`digital_content`)
*Universal for high-res images, stock photos, sound packs, video footage.*
* **Content File Format** (`contentFormat`): `select` | Required
  * Options: `video` (MP4 / MOV Video), `audio` (WAV / MP3 Audio), `image` (PNG / JPEG / RAW Image), `document` (PDF / ZIP Bundle)
* **Resolution / Spec Class** (`resolution`): `text` | Required (e.g. '4K UHD', '320kbps MP3', '300 DPI')
* **Commercial License Standard Included** (`commercialLicense`): `select` | Required | Default: `yes`
  * Options: `yes` (Yes), `no` (No)
* **Rights & Usage Limit Guidelines** (`rightsUsage`): `textarea` | Required

#### C. Online Courses (`courses`)
*Universal for course licenses, video classes, syllabus guides, bootcamps.*
* **Primary Language of Course** (`courseLanguage`): `text` | Required | Default: `English`
* **Total Lectures / Chapters** (`lecturesCount`): `number` | Required | Default: `10`
* **Total Video Runtime Duration (Hours)** (`totalHours`): `number` | Required | Default: `2`
* **Target Audience Level** (`targetLevel`): `select` | Required | Default: `all`
  * Options: `beginner` (Beginner), `intermediate` (Intermediate), `advanced` (Advanced), `all` (All Levels)
* **Certificate of Completion Included** (`certificate`): `select` | Required | Default: `yes`
  * Options: `yes` (Yes), `no` (No)

#### D. Templates & Design Assets (`templates`)
*Universal for Figma templates, Notion layouts, Excel planners, Canva graphics.*
* **Software Core Tool** (`coreTool`): `select` | Required | Default: `general`
  * Options: `photoshop` (Adobe Photoshop), `illustrator` (Adobe Illustrator), `figma` (Figma), `word` (MS Word), `excel` (MS Excel), `powerpoint` (MS PowerPoint), `general` (General Platform Independent)
* **Canvas Dimensions / Grid Layout** (`dimensions`): `text` | Optional
* **Raw Export Extension** (`fileExtension`): `text` | Required (e.g. '.fig', '.psd', '.xlsx')
* **List of Assets Included in Zip** (`assetsList`): `textarea` | Required

#### E. E-books & Guides (`ebooks`)
*Universal for PDFs, Epub textbooks, manuals, study material, whitepapers.*
* **Author / Writer Name** (`author`): `text` | Required
* **E-book Format Type** (`ebookFormat`): `select` | Required | Default: `pdf`
  * Options: `pdf` (PDF format), `epub` (EPUB format), `mobi` (MOBI / Kindle format)
* **Total Page Count** (`pageCount`): `number` | Required
* **Publisher House** (`publisher`): `text` | Optional
* **E-book Language** (`language`): `text` | Required | Default: `English`
