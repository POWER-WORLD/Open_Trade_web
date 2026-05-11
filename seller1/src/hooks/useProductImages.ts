import { useEffect, useRef, useState } from 'react';

export const useProductImages = (initialImages: string[] = []) => {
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

  const getImagePayload = (): { images?: string[] } => {
    if (imagesTouched) return { images };
    return images.length ? { images } : {};
  };

  return {
    images,
    handleImagesChange,
    getImagePayload
  };
};

export default useProductImages;
