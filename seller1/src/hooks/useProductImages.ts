import { useEffect, useRef, useState } from 'react';

export const useProductImages = (
  initialImages: string[] = [],
  fieldName: 'product_images' | 'service_images' = 'product_images'
) => {
  const [images, setImages] = useState<string[]>([]);
  const [imagesTouched, setImagesTouched] = useState(false);
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    if (Array.isArray(initialImages) && initialImages.length > 0) {
      setImages(initialImages);
    }
    hasInitialized.current = true;
  }, [initialImages]);

  const handleImagesChange = (nextImages: string[]) => {
    setImages(nextImages);
    setImagesTouched(true);
  };

  const getImagePayload = (): Record<string, string[]> => {
    if (imagesTouched || images.length) {
      return { [fieldName]: images, images };
    }
    return {};
  };

  return {
    images,
    handleImagesChange,
    getImagePayload
  };
};

export default useProductImages;
