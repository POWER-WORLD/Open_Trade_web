import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getProviderBySlug } from "@/lib/providerData";
import { getServiceById, getServicesPage } from "@/lib/serviceData";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildServiceSchema, buildBreadcrumbSchema } from "@/config/site";

type ServiceRoutePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: ServiceRoutePageProps): Promise<Metadata> {
  const { id } = await params;
  const service = await getServiceById(id);

  if (!service) {
    return {
      title: "Service Not Found",
    };
  }

  const title = `${service.service_name} | OpenedTrade`;
  const description =
    service.service_description?.slice(0, 160) ||
    `Book ${service.service_name} on OpenedTrade. Reliable professionals, clear estimates, and verified reviews.`;
  const primaryImage =
    service.service_images && service.service_images.length > 0
      ? service.service_images[0]
      : SITE_CONFIG.images.heroBanner;

  const serviceSlug = service.service_slug || service.slug || service.service_id;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.canonicalUrl}/service/${serviceSlug}`,
      languages: {
        "en-US": `${SITE_CONFIG.canonicalUrl}/service/${serviceSlug}`,
        "en-IN": `${SITE_CONFIG.alternateUrl}/service/${serviceSlug}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_CONFIG.canonicalUrl}/service/${serviceSlug}`,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: primaryImage,
          alt: service.service_name,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      site: SITE_CONFIG.social.twitterHandle,
      images: [primaryImage],
    },
  };
}

export default async function ServiceRoutePage({ params }: ServiceRoutePageProps) {
  const { id } = await params;

  const service = await getServiceById(id);

  if (!service) {
    notFound();
  }

  const [relatedServicesPage, provider] = await Promise.all([
    getServicesPage({
      category: service.category || undefined,
      limit: 12,
      compact: true,
    }),
    service.provider_id ? getProviderBySlug(service.provider_id) : Promise.resolve(undefined),
  ]);

  const serviceSchema = buildServiceSchema({
    service_id: service.service_id,
    service_name: service.service_name,
    service_description: service.service_description,
    service_price: service.service_price,
    service_images: service.service_images,
    rating: service.rating,
    reviewsCount: service.reviewsCount,
  });

  const serviceSlug = service.service_slug || service.slug || service.service_id;

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: service.service_name, url: `/service/${serviceSlug}` },
  ]);

  return (
    <>
      <JsonLd id="ld-service" data={serviceSchema} />
      <JsonLd id="ld-service-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        selectedService={service}
        servicesData={relatedServicesPage.items}
        providersData={provider ? [provider] : undefined}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
