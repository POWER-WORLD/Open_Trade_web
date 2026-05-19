import Image from "next/image";
import Link from "next/link";

type DefaultHeroBannerProps = {
  compact?: boolean;
  title?: string;
  subtitle?: string;
  image?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  overlayClassName?: string;
};

const defaultImage = "https://storage.googleapis.com/uxpilot-auth.appspot.com/63a79b8c58-a962a90e8122f7f456a8.png";

export function DefaultHeroBanner({
  compact = false,
  title = "Browse Everything",
  subtitle = "Explore all shops, products, services and providers in one place.",
  image = defaultImage,
  primaryCtaLabel = "Browse All Shops",
  primaryCtaHref = "/shops",
  secondaryCtaLabel = "Today's Deals",
  secondaryCtaHref = "/deals",
  overlayClassName,
}: DefaultHeroBannerProps) {
  if (compact) {
    return (
      <div className="bg-gradient-to-br from-gray-900 via-indigo-900 to-indigo-700 px-5 py-12 text-center text-white lg:py-10">
        <h1 className="mb-2.5 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mx-auto max-w-xl text-base text-indigo-100 sm:text-lg">{subtitle}</p>
      </div>
    );
  }

  return (
    <section id="hero-banner" className="relative min-h-[360px] overflow-hidden bg-gradient-to-r from-blue-600 to-purple-600 py-12 lg:h-[300px] lg:py-0 xl:h-[320px]">
      <div className="absolute inset-0">
        <Image
          className="w-full h-full object-cover opacity-40"
          src={image}
          alt="Modern e-commerce shopping banner with floating products, shopping bags, and digital elements, vibrant colors, professional photography"
          fill
          priority
          unoptimized={image.startsWith("http")}
          sizes="100vw"
        />
      </div>

      <div className={`absolute inset-0 ${overlayClassName ?? ""}`} />

      <div className="relative z-10 mx-auto flex h-full max-w-[1920px] items-center px-5 lg:px-6 xl:px-7">
        <div className="max-w-4xl text-white">
          <h1 className="mb-4 text-3xl font-bold leading-tight md:text-4xl lg:text-[2.75rem]">{title}</h1>
          <p className="mb-6 text-base text-gray-100 md:text-lg lg:text-[1.02rem]">{subtitle}</p>

          <div className="flex flex-col space-y-3 sm:flex-row sm:space-x-3 sm:space-y-0">
            <Link href={primaryCtaHref} className="w-full rounded-lg bg-primary px-6 py-3 text-center text-base font-semibold text-dark-bg shadow-lg transition-all duration-300 hover:bg-primary-dark hover:shadow-xl sm:w-auto">
              <i className="fa-solid fa-store mr-2" />
              {primaryCtaLabel}
            </Link>

            <Link href={secondaryCtaHref} className="w-full rounded-lg bg-white px-6 py-3 text-center text-base font-semibold text-dark-bg shadow-lg transition-all duration-300 hover:bg-gray-100 hover:shadow-xl sm:w-auto">
              <i className="fa-solid fa-tags mr-2" />
              {secondaryCtaLabel}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
