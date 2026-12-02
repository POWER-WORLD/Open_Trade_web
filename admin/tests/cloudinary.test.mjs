import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCloudinaryUrl } from '../src/services/cloudinary.ts';

describe('buildCloudinaryUrl', () => {
  it('injects width, height, crop, format, and quality into Cloudinary upload URLs', () => {
    const url = 'https://res.cloudinary.com/wlvji4hx/image/upload/v1712345678/products/shoe.jpg';
    const transformed = buildCloudinaryUrl(url, {
      width: 72,
      height: 72,
      crop: 'fill',
      format: 'auto',
      quality: 'auto',
    });

    assert.equal(
      transformed,
      'https://res.cloudinary.com/wlvji4hx/image/upload/w_72,h_72,c_fill,f_auto,q_auto/v1712345678/products/shoe.jpg'
    );
  });

  it('builds transformed URLs from Cloudinary public IDs', () => {
    const transformed = buildCloudinaryUrl('shops/logo-1', {
      width: 72,
      height: 72,
      crop: 'fill',
      format: 'auto',
      quality: 'auto',
    });

    assert.match(
      transformed,
      /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/w_72,h_72,c_fill,f_auto,q_auto\/shops\/logo-1$/
    );
  });

  it('passes through data URIs, local paths, and non-Cloudinary URLs safely', () => {
    assert.equal(buildCloudinaryUrl('data:image/png;base64,abc123', { width: 72 }), 'data:image/png;base64,abc123');
    assert.equal(buildCloudinaryUrl('/images/image_not_available.png', { width: 72 }), '/images/image_not_available.png');
    assert.equal(buildCloudinaryUrl('https://example.com/pic.png', { width: 72 }), 'https://example.com/pic.png');
    assert.equal(buildCloudinaryUrl(''), '');
  });
});

