import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllShops } from "@/lib/shopData";

export default async function ShopsPage() {
  const shops = await getAllShops();

  return <MainSiteShell shopsData={shops}>{null}</MainSiteShell>;
}
