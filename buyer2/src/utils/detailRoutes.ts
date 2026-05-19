export const getProductDetailHref = (idOrSlug: string) => `/product/${idOrSlug}`;

export const getServiceDetailHref = (idOrSlug: string) => `/service/${idOrSlug}`;

export const getProviderDetailHref = (slug: string) => `/provider/${slug}`;

export const getShopDetailHref = (slug: string) => `/shop/${slug}`;

export const getShopProductDetailHref = (shopSlug: string, productIdOrSlug: string) => `/shop/${shopSlug}/${productIdOrSlug}`;
