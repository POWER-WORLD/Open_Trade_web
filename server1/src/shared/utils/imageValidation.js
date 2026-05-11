export const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isValidBase64ImageDataUrl = (value) =>
  /^data:image\/(png|jpg|jpeg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/.test(value);

export const getBase64Bytes = (base64DataUrl) => {
  const base64 = (base64DataUrl.split(',')[1] || '').replace(/\s/g, '');
  if (!base64) return 0;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
};
