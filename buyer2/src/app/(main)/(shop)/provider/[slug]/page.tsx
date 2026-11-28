import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getProviderBySlug } from "@/lib/providerData";
import { getServicesPage } from "@/lib/serviceData";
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

  const providerSlug = provider.slug || provider.provider_slug || provider.provider_id;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.canonicalUrl}/provider/${providerSlug}`,
      languages: {
        "en-US": `${SITE_CONFIG.canonicalUrl}/provider/${providerSlug}`,
        "en-IN": `${SITE_CONFIG.alternateUrl}/provider/${providerSlug}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_CONFIG.canonicalUrl}/provider/${providerSlug}`,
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
  const provider = await getProviderBySlug(slug);

  if (!provider) {
    notFound();
  }

  const providerServicesPage = await getServicesPage({
    provider: provider.provider_id || slug,
    limit: 48,
    compact: true,
  });

  const providerSlug = provider.slug || provider.provider_slug || provider.provider_id;

  const providerSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${SITE_CONFIG.canonicalUrl}/provider/${providerSlug}#provider`,
    name: provider.provider_name,
    description: provider.provider_description || provider.provider_name,
    url: `${SITE_CONFIG.canonicalUrl}/provider/${providerSlug}`,
    image: provider.provider_logo_url || SITE_CONFIG.images.logo,
    telephone: provider.provider_phone_number,
    email: provider.provider_email,
  };

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Providers", url: "/providers" },
    { name: provider.provider_name, url: `/provider/${providerSlug}` },
  ]);

  return (
    <>
      <JsonLd id="ld-provider" data={providerSchema} />
      <JsonLd id="ld-provider-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        selectedProvider={provider}
        providersData={[provider]}
        servicesData={providerServicesPage.items}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
