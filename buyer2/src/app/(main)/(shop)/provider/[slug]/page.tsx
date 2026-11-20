import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProviders, getProviderBySlug } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildBreadcrumbSchema } from "@/config/site";

type ProviderRoutePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProviderRoutePageProps): Promise<Metadata> {
  const { slug } = await params;
  const provider = await getProviderBySlug(slug);

  if (!provider) {
    return {
      title: "Provider Not Found",
    };
  }

  const title = `${provider.provider_name} — Professional Profile | OpenedTrade`;
  const description =
    provider.provider_description?.slice(0, 160) ||
    `Connect with ${provider.provider_name} on OpenedTrade. Check verified services, experience, client ratings, and request quotes.`;
  const logo = provider.provider_logo_url || SITE_CONFIG.images.logo;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.canonicalUrl}/provider/${provider.provider_id}`,
      languages: {
        "en-US": `${SITE_CONFIG.canonicalUrl}/provider/${provider.provider_id}`,
        "en-IN": `${SITE_CONFIG.alternateUrl}/provider/${provider.provider_id}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_CONFIG.canonicalUrl}/provider/${provider.provider_id}`,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: logo,
          alt: provider.provider_name,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      site: SITE_CONFIG.social.twitterHandle,
      images: [logo],
    },
  };
}

export default async function ProviderRoutePage({ params }: ProviderRoutePageProps) {
  const { slug } = await params;
  const [provider, providers, services] = await Promise.all([
    getProviderBySlug(slug),
    getAllProviders(),
    getAllServices(),
  ]);

  if (!provider) {
    notFound();
  }

  const providerSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_CONFIG.canonicalUrl}/provider/${provider.provider_id}#provider`,
    name: provider.provider_name,
    description: provider.provider_description || provider.provider_name,
    url: `${SITE_CONFIG.canonicalUrl}/provider/${provider.provider_id}`,
    image: provider.provider_logo_url || SITE_CONFIG.images.logo,
    telephone: provider.provider_phone_number,
    email: provider.provider_email,
  };

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Providers", url: "/providers" },
    { name: provider.provider_name, url: `/provider/${provider.provider_id}` },
  ]);

  return (
    <>
      <JsonLd id="ld-provider" data={providerSchema} />
      <JsonLd id="ld-provider-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        selectedProvider={provider}
        providersData={providers}
        servicesData={services}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
