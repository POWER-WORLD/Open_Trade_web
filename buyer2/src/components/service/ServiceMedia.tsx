"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

type ServiceMediaProps = {
  images: string[];
  serviceName: string;
  previewVideoUrl?: string;
};

export function ServiceMedia({ images, serviceName, previewVideoUrl }: ServiceMediaProps) {
  const [activeImage, setActiveImage] = useState(images[0] ?? "");
  const [isVideo, setIsVideo] = useState(false);
  const [zoomPosition, setZoomPosition] = useState("50% 50%");
  const [isZooming, setIsZooming] = useState(false);

  const resolvedImage = useMemo(() => {
    if (images.includes(activeImage)) {
      return activeImage;
    }

    return images[0] ?? "";
  }, [activeImage, images]);

  const mediaList = useMemo(() => {
    return images.slice(0, 6);
  }, [images]);

  return (
    <section className="space-y-3 lg:space-y-0">
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[6rem_minmax(0,1fr)] lg:items-start lg:gap-4">
        <div
          className="group relative order-1 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:order-2"
          onMouseMove={(event) => {
            if (isVideo) {
              return;
            }

            const rect = event.currentTarget.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * 100;
            const y = ((event.clientY - rect.top) / rect.height) * 100;
            setZoomPosition(`${x}% ${y}%`);
          }}
          onMouseEnter={() => setIsZooming(true)}
          onMouseLeave={() => setIsZooming(false)}
        >
          <div className="relative aspect-[16/10] w-full">
            {isVideo && previewVideoUrl ? (
              <video className="h-full w-full object-cover" controls preload="metadata" poster={resolvedImage}>
                <source src={previewVideoUrl} type="video/mp4" />
              </video>
            ) : (
              <Image src={resolvedImage} alt={serviceName} fill sizes="(max-width: 1024px) 100vw, 58vw" className="object-cover" unoptimized loading="eager" />
            )}
          </div>

          {!isVideo && isZooming ? (
            <div
              className="pointer-events-none absolute inset-0 hidden bg-no-repeat md:block"
              style={{
                backgroundImage: `url(${resolvedImage})`,
                backgroundSize: "180%",
                backgroundPosition: zoomPosition,
              }}
            />
          ) : null}
        </div>

        <div className="order-2 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:order-1 lg:flex lg:max-h-[30rem] lg:w-24 lg:flex-col lg:overflow-y-auto lg:pr-1">
          {previewVideoUrl ? (
            <button
              type="button"
              onClick={() => setIsVideo(true)}
              className={`inline-flex aspect-square items-center justify-center rounded-xl border text-xs font-semibold transition lg:w-full ${isVideo ? "border-primary bg-primary text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"}`}
            >
              <i className="fa-solid fa-play mr-1 text-[10px]" />
              Video
            </button>
          ) : null}

          {mediaList.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => {
                setActiveImage(image);
                setIsVideo(false);
              }}
              className={`relative overflow-hidden rounded-xl border lg:w-full ${!isVideo && image === resolvedImage ? "border-primary ring-2 ring-primary/20" : "border-slate-200"}`}
            >
              <div className="relative aspect-square w-full">
                <Image src={image} alt={`${serviceName} image ${index + 1}`} fill sizes="120px" className="object-cover" unoptimized loading="lazy" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
