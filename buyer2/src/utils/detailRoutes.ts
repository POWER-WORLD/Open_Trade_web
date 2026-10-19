export const getProductDetailHref = (idOrSlug: string) => `/product/${idOrSlug}`;

export const getServiceDetailHref = (idOrSlug: string) => `/service/${idOrSlug}`;

export const getProviderDetailHref = (slug: string) => `/provider/${slug}`;

export const getShopDetailHref = (slug: string) => `/shop/${slug}`;

export const getShopProductDetailHref = (shop_slug: string, product_id_or_slug: string) => `/shop/${shop_slug}/${product_id_or_slug}`;
