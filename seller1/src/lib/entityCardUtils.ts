type PlainObject = Record<string, any>;

const isPlainObject = (value: unknown): value is PlainObject => Object.prototype.toString.call(value) === '[object Object]';

const hasMeaningfulValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string' && value.trim() === '') return false;
  if (Array.isArray(value) && value.length === 0) return false;
  return true;
};

export const toLabel = (key: unknown): string => {
  return String(key || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[._-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const formatValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '-';

  if (Array.isArray(value)) {
    if (value.length === 0) return '-';

    if (value.every((item) => ['string', 'number', 'boolean'].includes(typeof item))) {
      return value.join(', ');
    }

    return JSON.stringify(value);
  }

  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);

  return String(value);
};

const flattenObjectEntries = (input: unknown, prefix = ''): Array<[string, unknown]> => {
  if (!isPlainObject(input)) {
    return [];
  }

  return Object.entries(input).flatMap(([key, value]) => {
    const nextKey = prefix ? `${prefix}.${key}` : key;

    if (isPlainObject(value)) {
      return flattenObjectEntries(value, nextKey);
    }

    return [[nextKey, value]];
  });
};

export const getImageList = (entity: PlainObject | null | undefined, imageKeys: string[] = ['images', 'imageUrls']): string[] => {
  if (!entity || typeof entity !== 'object') return [];

  const fromTopLevel = imageKeys.flatMap((key) => (Array.isArray((entity as any)[key]) ? (entity as any)[key] : []));
  const attributes = isPlainObject((entity as any).attributes) ? (entity as any).attributes : {};
  const fromAttributes = imageKeys.flatMap((key) => (Array.isArray(attributes[key]) ? attributes[key] : []));

  return [...fromTopLevel, ...fromAttributes]
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .filter((item, index, array) => array.indexOf(item) === index);
};

const getValueByPath = (source: unknown, path: string): unknown => {
  const segments = String(path || '').split('.').filter(Boolean);
  if (!segments.length) return undefined;

  return segments.reduce((accumulator: any, segment) => {
    if (!accumulator || typeof accumulator !== 'object') return undefined;
    return accumulator[segment];
  }, source as any);
};

export const findFirstValue = (entity: PlainObject | null | undefined, candidatePaths: string[] = []): unknown => {
  const attributes = isPlainObject(entity?.attributes) ? entity?.attributes : null;

  for (const path of candidatePaths) {
    const directValue = getValueByPath(entity, path);
    if (hasMeaningfulValue(directValue)) return directValue;

    if (attributes) {
      const attributeValue = getValueByPath(attributes, path);
      if (hasMeaningfulValue(attributeValue)) return attributeValue;
    }
  }

  return undefined;
};

export const buildAtoZDetails = (entity: PlainObject | null | undefined, options: { attributeKey?: string; excludeKeys?: string[] } = {}) => {
  const attributeKey = options.attributeKey || 'attributes';
  const excludedKeys = new Set(
    [attributeKey, ...(options.excludeKeys || [])].map((key) => String(key || '').trim()).filter(Boolean)
  );

  const detailsByKey = new Map<string, { key: string; label: string; value: string }>();

  const appendField = (key: unknown, value: unknown) => {
    const normalizedKey = String(key || '').trim();
    if (!normalizedKey) return;
    if (excludedKeys.has(normalizedKey)) return;
    if (!hasMeaningfulValue(value)) return;

    const dedupeKey = normalizedKey.toLowerCase();
    if (detailsByKey.has(dedupeKey)) return;

    detailsByKey.set(dedupeKey, {
      key: normalizedKey,
      label: toLabel(normalizedKey),
      value: formatValue(value)
    });
  };

  if (isPlainObject(entity)) {
    Object.entries(entity).forEach(([key, value]) => {
      if (excludedKeys.has(key)) return;

      if (isPlainObject(value)) {
        flattenObjectEntries(value, key).forEach(([nestedKey, nestedValue]) => appendField(nestedKey, nestedValue));
        return;
      }

      appendField(key, value);
    });
  }

  const attributes = isPlainObject((entity as any)?.[attributeKey]) ? (entity as any)[attributeKey] : null;

  if (attributes) {
    Object.entries(attributes).forEach(([key, value]) => {
      if (excludedKeys.has(key)) return;

      if (isPlainObject(value)) {
        flattenObjectEntries(value, key).forEach(([nestedKey, nestedValue]) => appendField(nestedKey, nestedValue));
        return;
      }

      appendField(key, value);
    });
  }

  return Array.from(detailsByKey.values()).sort((a, b) => a.label.localeCompare(b.label));
};
