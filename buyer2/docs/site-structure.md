# Buyer2 Site Structure

## 1. Root Layout Structure

```text
html
- body
  - Script (beforeInteractive)
  - MarketplaceCategoryProvider
    - NavbarShell
      - NavbarRowTwo
      - NavbarRowThree
      - NavbarRowFour (list routes only)
        - NavbarAsSidebar (mobile)
    - Route Page Content
    - Footer
```

## 2. App Router Structure

```text
src/app
- layout.tsx                       -> shared root layout
- page.tsx                         -> /
- (shop)
  - shops/page.tsx                 -> /shops
  - shop/[slug]/page.tsx           -> /shop/[slug]
  - shop/[slug]/[productId]/page.tsx -> /shop/[slug]/[productId]
  - shop/[slug]/loading.tsx        -> loading UI for /shop/[slug]
  - products/page.tsx              -> /products
  - product/[id]/page.tsx          -> /product/[id]
  - providers/page.tsx             -> /providers
  - provider/[slug]/page.tsx       -> /provider/[slug]
  - services/page.tsx              -> /services
  - service/[id]/page.tsx          -> /service/[id]
  - featured/page.tsx              -> /featured
  - deals/page.tsx                 -> /deals
  - new/page.tsx                   -> /new
```

## 3. Route-to-Shell Structure

```text
/
- MainSiteShell
  - HeroBannerShell
  - MainAreaShell
    - SidebarShell (ShopSidebar)
    - MainSectionShell (shop cards)
  - TrendingShell

/shops
- MainSiteShell
  - HeroBannerShell
  - MainAreaShell
    - SidebarShell (ShopSidebar)
    - MainSectionShell (shop cards)
  - TrendingShell

/products
- MainSiteShell
  - HeroBannerShell
  - MainAreaShell
    - SidebarShell (ProductSidebar)
    - MainSectionShell (product cards)
  - TrendingShell

/services
- MainSiteShell
  - HeroBannerShell
  - MainAreaShell
    - SidebarShell (ServicesSidebar)
    - MainSectionShell (service cards)
  - TrendingShell

/providers
- MainSiteShell
  - HeroBannerShell
  - MainAreaShell
    - SidebarShell (ServiceProvidersSidebar)
    - MainSectionShell (provider cards)
  - TrendingShell

/shop/[slug]
- MainSiteShell
  - IndividualShopShell
  - TrendingShell

/shop/[slug]/[productId]
- MainSiteShell
  - IndividualProductShell
  - TrendingShell

/product/[id]
- MainSiteShell
  - IndividualProductShell
  - TrendingShell

/provider/[slug]
- MainSiteShell
  - IndividualProviderShell
  - TrendingShell

/service/[id]
- MainSiteShell
  - IndividualServiceShell
  - TrendingShell

/featured
- FeaturedShell

/deals
- DealsShell

/new
- NewThingsShell
```

## 4. Core Layout Modules

```text
src/components/layout
- navbar/
  - NavbarShell
  - NavbarRowTwo
  - NavbarRowThree
  - NavbarRowFour
  - NavbarAsSidebar
- hero/
  - HeroBannerShell
- main/
  - MainAreaShell
  - MainSectionShell
  - MainSectionHeader
  - MainSectionCards
  - MainSectionFooter
- sidebar/
  - SidebarShell
  - SidebarHeader
  - SidebarSection
  - SidebarItem
  - SidebarToggle
  - IndividualShopSidebar
  - IndividualServiceProviderSidebar
- shop/
  - IndividualShopShell
- product/
  - IndividualProductShell
- provider/
  - IndividualProviderShell
- service/
  - IndividualServiceShell
- featured/
  - FeaturedShell
- deals/
  - DealsShell
- new/
  - NewThingsShell
- trending/
  - TrendingShell
- footer/
  - Footer
  - FooterLinks
  - FooterBottom
```

## 5. Top-Level Source Structure

```text
src
- app/
- components/
- constants/
- data/
- features/
- hooks/
- lib/
- pages/
- services/
- store/
- styles/
- types/
- utils/
```