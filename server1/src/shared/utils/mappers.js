export const mapSellerPayload = ({ user, shop }) => {
  const normalizedSellerId = user.seller_id || shop?.seller_id || user.user_id;

  const categoryValues = Array.isArray(shop.categories)
    ? shop.categories.filter(Boolean)
    : shop.category
      ? [shop.category]
      : [];

  const subcategoryValues = Array.isArray(shop.subcategories)
    ? shop.subcategories.filter(Boolean)
    : shop.subcategory
      ? [shop.subcategory]
      : [];

  return {
    user_id: user.user_id,
    shop_id: shop.shop_id,
    seller_id: normalizedSellerId,
    fullName: user.full_name,
    dateOfBirth: user.date_of_birth,
    email: user.email,
    phone: user.phone,
    email_verified: user.email_verified,
    phone_verified: user.phone_verified,
    shop_status: shop.status || 'active',
    spaceName: shop.space_name,
    space_type: shop.space_type,
    categories: categoryValues,
    subcategories: subcategoryValues,
    business_info: {
      business_name: shop.space_name,
      description: shop.shop_description,
      business_email: shop.business_email,
      business_phone: shop.business_phone
    }
  };
};

const inferSocialMediaNameFromUrl = (url) => {
  const value = typeof url === 'string' ? url.trim() : '';
  if (!value) {
    return '';
  }

  try {
    const normalized = value.startsWith('http://') || value.startsWith('https://') ? value : `https://${value}`;
    const hostname = new URL(normalized).hostname.replace(/^www\./i, '');
    const firstSegment = hostname.split('.').filter(Boolean)[0] || '';
    return firstSegment ? firstSegment.charAt(0).toUpperCase() + firstSegment.slice(1) : '';
  } catch {
    return '';
  }
};

const normalizePersonalSocialMediaLinks = (links) => {
  if (!Array.isArray(links)) {
    return [];
  }

  return links
    .map((entry) => {
      if (typeof entry === 'string') {
        const url = entry.trim();
        return {
          name: inferSocialMediaNameFromUrl(url),
          url
        };
      }

      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return null;
      }

      const url = typeof entry.url === 'string' ? entry.url.trim() : '';
      const nameCandidate =
        typeof entry.name === 'string'
          ? entry.name.trim()
          : typeof entry.platform === 'string'
            ? entry.platform.trim()
            : '';

      return {
        name: nameCandidate || inferSocialMediaNameFromUrl(url),
        url
      };
    })
    .filter((entry) => entry && entry.name && entry.url);
};

export const mapProfileInfo = (user) => {
  const personalSocialMediaLinks = normalizePersonalSocialMediaLinks(user.social_media_links || []);
  const normalizedProfilePhoto =
    typeof user.profile_photo_url === 'string' ? user.profile_photo_url.trim() || null : user.profile_photo_url ?? null;

  return {
    userId: user.user_id,
    sellerId: user.seller_id || user.user_id,
    fullName: user.full_name,
    profilePhoto: normalizedProfilePhoto,
    emailAddress: user.email,
    phoneNumber: user.phone,
    emailVerified: user.email_verified,
    phoneVerified: user.phone_verified,
    dateOfBirth: user.date_of_birth,
    gender: user.gender,
    nationality: user.nationality,
    alternateContactNumber: user.alternate_contact_number,
    address: user.personal_address || {},
    shortBio: user.short_bio,
    personalSocialMediaLinks,
    // Legacy support for old UI consumers.
    socialMediaLinks: personalSocialMediaLinks.map((entry) => entry.url)
  };
};

export const mapShopInfo = (shop) => ({
  ...(() => {
    const normalizedCategories = Array.isArray(shop.categories)
      ? shop.categories.filter(Boolean)
      : shop.category
        ? [shop.category]
        : [];

    const rawSubcategories = Array.isArray(shop.subcategories)
      ? shop.subcategories.filter(Boolean)
      : shop.subcategory
        ? [shop.subcategory]
        : [];

    return {
      shopId: shop.shop_id,
      sellerId: shop.seller_id,
      spaceName: shop.space_name,
      spaceType: shop.space_type,
      categories: normalizedCategories,
      subcategories: rawSubcategories,
      shopLogo: shop.shop_logo_url,
      coverBannerImage: shop.cover_banner_image_url,
      shopImages: Array.isArray(shop.shop_images) ? shop.shop_images.filter(Boolean) : [],
      shopDescription: shop.shop_description,
      establishedYear: shop.established_year,
      businessEmail: shop.business_email,
      businessPhone: shop.business_phone,
      customerSupportNumber: shop.customer_support_number,
      status: shop.status || 'active',
      locationType: shop.location_type,
      storeAddress: shop.store_address || {},
      operatingHours: shop.operating_hours || {},
      holidayMode: shop.holiday_mode
    };
  })()
});
