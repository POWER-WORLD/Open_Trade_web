"use client";

import { useState } from "react";
import { EcomImage } from "@/components/ui/EcomImage";

type ProductGalleryProps = {
  images: string[];
  productName: string;
};

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [activeImage, setActiveImage] = useState(images[0] ?? "");
  const [zoomPosition, setZoomPosition] = useState("50% 50%");
  const [isZooming, setIsZooming] = useState(false);
  const resolvedActiveImage = images.includes(activeImage) ? activeImage : (images[0] ?? "");

  return (
    <section className="space-y-3 lg:space-y-0">
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[6rem_minmax(0,1fr)] lg:items-start lg:gap-4">
        <div
          className="group relative order-1 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:order-2"
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * 100;
            const y = ((event.clientY - rect.top) / rect.height) * 100;
            setZoomPosition(`${x}% ${y}%`);
          }}
          onMouseEnter={() => setIsZooming(true)}
          onMouseLeave={() => setIsZooming(false)}
        >
          <div className="relative aspect-[16/10] w-full">
            <EcomImage src={resolvedActiveImage} alt={productName} fill sizes="(max-width: 1024px) 100vw, 48vw" className="object-cover" priority />
          </div>

          {isZooming ? (
            <div
              className="pointer-events-none absolute inset-0 hidden bg-no-repeat md:block"
              style={{
                backgroundImage: `url(${resolvedActiveImage})`,
                backgroundSize: "180%",
                backgroundPosition: zoomPosition,
              }}
            />
          ) : null}
        </div>

        <div className="order-2 grid grid-cols-4 gap-2 sm:grid-cols-5 lg:order-1 lg:flex lg:max-h-[30rem] lg:w-24 lg:flex-col lg:overflow-y-auto lg:pr-1">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveImage(image)}
              className={`relative overflow-hidden rounded-xl border lg:w-full ${image === resolvedActiveImage ? "border-primary ring-2 ring-primary/20" : "border-slate-200"}`}
            >
              <div className="relative aspect-square w-full">
                <EcomImage src={image} alt={`${productName} image ${index + 1}`} fill sizes="120px" className="object-cover" loading="lazy" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
