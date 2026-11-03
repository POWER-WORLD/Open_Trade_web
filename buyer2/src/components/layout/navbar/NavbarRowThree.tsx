import type { ActiveTab, ViewType } from "@/types/navigation";

type NavbarRowThreeProps = {
  activeTab: ActiveTab;
  onViewChange: (value: ViewType) => void;
  onFeaturedClick?: () => void;
  onDealsClick?: () => void;
  onNewClick?: () => void;
};

export function NavbarRowThree({ activeTab, onViewChange, onFeaturedClick, onDealsClick, onNewClick }: NavbarRowThreeProps) {
  const getButtonClass = (isActive: boolean) =>
    `flex flex-shrink-0 items-center space-x-2 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold transition-all ${
      isActive
        ? "border-transparent bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-sm"
        : "border-slate-200/90 bg-slate-50/80 text-slate-700 hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-950"
    }`;

  return (
    <nav id="navbar-row-3" className="sticky top-[var(--navbar-row3-top)] z-40 bg-white/95 backdrop-blur-md py-1.5 text-slate-800 border-b border-gray-200/80 shadow-xs md:py-2">
      <div className="mx-auto flex max-w-[1920px] items-center space-x-2 overflow-x-auto whitespace-nowrap px-3 md:px-4 lg:px-5 xl:px-6 scrollbar-thin">
        <button
          id="view-shops"
          type="button"
          onClick={() => onViewChange("shops")}
          className={getButtonClass(activeTab === "shops")}
        >
          <i className="fa-solid fa-store" />
          <span>All Shops</span>
        </button>

        <button
          id="view-products"
          type="button"
          onClick={() => onViewChange("products")}
          className={getButtonClass(activeTab === "products")}
        >
          <i className="fa-solid fa-boxes-stacked" />
          <span>All Products</span>
        </button>

        <button
          id="view-service-providers"
          type="button"
          onClick={() => onViewChange("serviceProviders")}
          className={getButtonClass(activeTab === "serviceProviders")}
        >
          <i className="fa-solid fa-briefcase" />
          <span>All Service Providers</span>
        </button>

        <button
          id="view-all-services"
          type="button"
          onClick={() => onViewChange("allServices")}
          className={getButtonClass(activeTab === "allServices")}
        >
          <i className="fa-solid fa-list-check" />
          <span>All Services</span>
        </button>

        <div className="hidden lg:flex flex-1" />

        <button
          type="button"
          onClick={onFeaturedClick}
          className={getButtonClass(activeTab === "featured")}
        >
          <i className={`fa-solid fa-star ${activeTab === "featured" ? "text-slate-950" : "text-amber-500"}`} />
          <span>Featured</span>
        </button>

        <button
          type="button"
          onClick={onDealsClick}
          className={getButtonClass(activeTab === "deals")}
        >
          <i className={`fa-solid fa-tags ${activeTab === "deals" ? "text-slate-950" : "text-rose-500"}`} />
          <span>Deals</span>
        </button>

        <button
          type="button"
          onClick={onNewClick}
          className={getButtonClass(activeTab === "new")}
        >
          <i className={`fa-solid fa-sparkles ${activeTab === "new" ? "text-slate-950" : "text-amber-500"}`} />
          <span>New</span>
        </button>
      </div>
    </nav>
  );
}
