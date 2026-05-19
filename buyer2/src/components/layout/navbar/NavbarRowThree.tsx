type ViewType = "shops" | "products" | "serviceProviders" | "allServices";
type ActiveTab = ViewType | "featured" | "deals" | "new";

type NavbarRowThreeProps = {
  activeTab: ActiveTab;
  onViewChange: (value: ViewType) => void;
  onFeaturedClick?: () => void;
  onDealsClick?: () => void;
  onNewClick?: () => void;
};

export function NavbarRowThree({ activeTab, onViewChange, onFeaturedClick, onDealsClick, onNewClick }: NavbarRowThreeProps) {
  return (
    <nav id="navbar-row-3" className="sticky top-[var(--navbar-row3-top)] z-40 bg-dark-tertiary py-1 text-white shadow-md md:py-1.5">
      <div className="mx-auto flex max-w-[1920px] items-center space-x-2 overflow-x-auto whitespace-nowrap px-3 md:px-4 lg:px-5 xl:px-6">
        <button
          id="view-shops"
          type="button"
          onClick={() => onViewChange("shops")}
          className={`flex flex-shrink-0 items-center space-x-2 rounded-md border-2 px-2.5 py-1.5 text-sm font-semibold transition-all md:px-3 md:py-1.5 ${activeTab === "shops" ? "border-transparent bg-primary text-dark-bg hover:bg-primary-dark" : "border-gray-500 bg-transparent text-white hover:border-white"}`}
        >
          <i className="fa-solid fa-store" />
          <span>All Shops</span>
        </button>
        <button
          id="view-products"
          type="button"
          onClick={() => onViewChange("products")}
          className={`flex flex-shrink-0 items-center space-x-2 rounded-md border-2 px-2.5 py-1.5 text-sm font-semibold transition-all md:px-3 md:py-1.5 ${activeTab === "products" ? "border-transparent bg-primary text-dark-bg hover:bg-primary-dark" : "border-gray-500 bg-transparent text-white hover:border-white"}`}
        >
          <i className="fa-solid fa-boxes-stacked" />
          <span>All Products</span>
        </button>
        <button
          id="view-service-providers"
          type="button"
          onClick={() => onViewChange("serviceProviders")}
          className={`flex flex-shrink-0 items-center space-x-2 rounded-md border-2 px-2.5 py-1.5 text-sm font-semibold transition-all md:px-3 md:py-1.5 ${activeTab === "serviceProviders" ? "border-transparent bg-indigo-500 text-white hover:bg-indigo-600" : "border-gray-500 bg-transparent text-white hover:border-white"}`}
        >
          <i className="fa-solid fa-briefcase" />
          <span>Service Providers</span>
        </button>
        <button
          id="view-all-services"
          type="button"
          onClick={() => onViewChange("allServices")}
          className={`flex flex-shrink-0 items-center space-x-2 rounded-md border-2 px-2.5 py-1.5 text-sm font-semibold transition-all md:px-3 md:py-1.5 ${activeTab === "allServices" ? "border-transparent bg-indigo-500 text-white hover:bg-indigo-600" : "border-gray-500 bg-transparent text-white hover:border-white"}`}
        >
          <i className="fa-solid fa-list-check" />
          <span>All Services</span>
        </button>
        <div className="hidden lg:flex flex-1" />
        <button
          type="button"
          onClick={onFeaturedClick}
          className={`flex flex-shrink-0 items-center space-x-1 rounded-md border-2 px-2 py-1.5 text-sm font-semibold transition-all sm:space-x-2 sm:px-3 ${activeTab === "featured" ? "border-transparent bg-primary text-dark-bg hover:bg-primary-dark" : "border-gray-500 bg-transparent text-white hover:border-white"}`}
        >
          <i className="fa-solid fa-star text-primary" />
          <span>Featured</span>
        </button>
        <button
          type="button"
          onClick={onDealsClick}
          className={`flex flex-shrink-0 items-center space-x-1 rounded-md border-2 px-2 py-1.5 text-sm font-semibold transition-all sm:space-x-2 sm:px-3 ${activeTab === "deals" ? "border-transparent bg-primary text-dark-bg hover:bg-primary-dark" : "border-gray-500 bg-transparent text-white hover:border-white"}`}
        >
          <i className="fa-solid fa-tags text-red-500" />
          <span>Deals</span>
        </button>
        <button
          type="button"
          onClick={onNewClick}
          className={`flex flex-shrink-0 items-center space-x-1 rounded-md border-2 px-2 py-1.5 text-sm font-semibold transition-all sm:space-x-2 sm:px-3 ${activeTab === "new" ? "border-transparent bg-primary text-dark-bg hover:bg-primary-dark" : "border-gray-500 bg-transparent text-white hover:border-white"}`}
        >
          <i className="fa-solid fa-sparkles text-yellow-400" />
          <span>New</span>
        </button>
      </div>
    </nav>
  );
}
