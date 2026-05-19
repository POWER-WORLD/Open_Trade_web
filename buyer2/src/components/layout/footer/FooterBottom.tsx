import Link from "next/link";

export function FooterBottom() {
  return (
    <>
      <div id="footer-horizontal-links" className="bg-dark-bg border-t border-dark-tertiary py-3">
        <div className="mx-auto max-w-[1920px] px-4 lg:px-5 xl:px-6">
          <div className="flex flex-wrap justify-center items-center space-x-6 gap-y-2 text-sm text-gray-400">
            <Link href="#" className="hover:text-primary hover:underline">Terms of Service</Link>
            <Link href="#" className="hover:text-primary hover:underline">Privacy Policy</Link>
            <Link href="#" className="hover:text-primary hover:underline">Cookie Policy</Link>
            <Link href="#" className="hover:text-primary hover:underline">Intellectual Property</Link>
            <Link href="#" className="hover:text-primary hover:underline">Accessibility</Link>
            <Link href="#" className="hover:text-primary hover:underline">Sitemap</Link>
          </div>
        </div>
      </div>

      <div id="footer-bottom" className="bg-dark-bg border-t border-dark-tertiary py-4 lg:py-3.5">
        <div className="mx-auto flex max-w-[1920px] flex-col items-center space-y-3 px-4 md:flex-row md:justify-between md:space-y-0 lg:px-5 xl:px-6">
          <div className="text-sm text-gray-400 text-center md:text-left">© 2025 ShopHub. All rights reserved.</div>

          <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6">
            <div className="flex items-center space-x-2 sm:space-x-6 w-full sm:w-auto">
              <select className="bg-dark-tertiary text-white px-2 sm:px-4 py-2 rounded-md text-xs sm:text-sm focus:outline-none cursor-pointer w-full sm:w-auto" defaultValue="United States" aria-label="Country selector">
                <option>United States</option>
                <option>United Kingdom</option>
                <option>Canada</option>
                <option>Australia</option>
              </select>
              <select className="bg-dark-tertiary text-white px-2 sm:px-4 py-2 rounded-md text-xs sm:text-sm focus:outline-none cursor-pointer w-full sm:w-auto" defaultValue="English" aria-label="Language selector">
                <option>English</option>
                <option>Spanish</option>
                <option>French</option>
                <option>German</option>
              </select>
              <select className="bg-dark-tertiary text-white px-2 sm:px-4 py-2 rounded-md text-xs sm:text-sm focus:outline-none cursor-pointer w-full sm:w-auto" defaultValue="USD $" aria-label="Currency selector">
                <option>USD $</option>
                <option>EUR €</option>
                <option>GBP £</option>
                <option>CAD $</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex items-center space-x-3 md:mt-0">
            <i className="fa-brands fa-cc-visa text-2xl text-gray-400" />
            <i className="fa-brands fa-cc-mastercard text-2xl text-gray-400" />
            <i className="fa-brands fa-cc-paypal text-2xl text-gray-400" />
            <i className="fa-brands fa-cc-amex text-2xl text-gray-400" />
            <i className="fa-brands fa-cc-discover text-2xl text-gray-400" />
          </div>
        </div>
      </div>
    </>
  );
}
