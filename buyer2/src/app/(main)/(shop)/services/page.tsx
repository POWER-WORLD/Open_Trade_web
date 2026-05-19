import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllServices } from "@/lib/serviceData";

export default async function ServicesPage() {
  const services = await getAllServices();

  return <MainSiteShell servicesData={services}>{null}</MainSiteShell>;
}
