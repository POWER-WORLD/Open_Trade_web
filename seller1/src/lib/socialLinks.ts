export interface SocialLinkItem {
  name: string;
  url: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;

export const isValidEmailAddress = (email: string): boolean => EMAIL_REGEX.test(email.trim());

export const isValidPhoneNumber = (phone: string): boolean => {
  const trimmed = phone.trim();
  return trimmed.length >= 10 && PHONE_REGEX.test(trimmed.replace(/\s/g, ''));
};

export const isValidSocialUrl = (url: string): boolean => {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    new URL(trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`);
    return true;
  } catch {
    return false;
  }
};

export const inferSocialPlatformName = (url: unknown): string => {
  const value = typeof url === 'string' ? url.trim() : '';
  if (!value) return '';

  try {
    const normalized =
      value.startsWith('http://') || value.startsWith('https://') ? value : `https://${value}`;
    const hostname = new URL(normalized).hostname.replace(/^www\./i, '');
    const firstSegment = hostname.split('.').filter(Boolean)[0] || '';
    return firstSegment ? firstSegment.charAt(0).toUpperCase() + firstSegment.slice(1) : '';
  } catch {
    return '';
  }
};

export const normalizeSocialLinks = (links: unknown, maxLinks: number): SocialLinkItem[] => {
  if (!Array.isArray(links)) return [];

  return links
    .slice(0, maxLinks)
    .map((entry): SocialLinkItem | null => {
      if (typeof entry === 'string') {
        const url = entry.trim();
        return url ? { name: inferSocialPlatformName(url), url } : null;
      }

      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return null;
      }

      const record = entry as Record<string, unknown>;
      const url = typeof record.url === 'string' ? record.url.trim() : '';
      const rawName =
        typeof record.name === 'string'
          ? record.name.trim()
          : typeof record.platform === 'string'
            ? record.platform.trim()
            : '';

      if (!url && !rawName) return null;
      return {
        name: rawName || inferSocialPlatformName(url),
        url,
      };
    })
    .filter((item): item is SocialLinkItem => item !== null);
};

export const validateSocialLinks = (
  links: SocialLinkItem[],
  errorPrefix: string
): Record<string, string> => {
  const errors: Record<string, string> = {};
  links.forEach((link, index) => {
    const trimmedUrl = link.url.trim();
    if (trimmedUrl && !isValidSocialUrl(trimmedUrl)) {
      errors[`${errorPrefix}_${index}`] = 'Please enter a valid URL (e.g. https://...)';
    }
  });
  return errors;
};

export const sanitizeSocialLinksPayload = (links: SocialLinkItem[]): SocialLinkItem[] =>
  links
    .map((link) => {
      const url = link.url.trim();
      const name = link.name.trim() || inferSocialPlatformName(url);
      return { name, url };
    })
    .filter((link) => Boolean(link.url));

