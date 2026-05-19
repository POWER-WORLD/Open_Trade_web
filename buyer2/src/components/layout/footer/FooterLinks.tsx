import Image from "next/image";
import Link from "next/link";

export function FooterLinks() {
  return (
    <div id="footer-main-links" className="bg-dark-secondary py-7 lg:py-6">
      <div className="mx-auto grid max-w-[1920px] grid-cols-1 gap-5 px-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4 lg:px-5 xl:px-6">
        <div>
          <h4 className="mb-3 text-base font-semibold">Get to Know Us</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li><Link href="#" className="hover:text-primary hover:underline">About Us</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Careers</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Press Releases</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Company Blog</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Investor Relations</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-base font-semibold">For Buyers</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li><Link href="/profile" className="hover:text-primary hover:underline">Your Account</Link></li>
            <li><Link href="/orders" className="hover:text-primary hover:underline">Your Orders</Link></li>
            <li><Link href="/orders" className="hover:text-primary hover:underline">Track Orders</Link></li>
            <li><Link href="/orders" className="hover:text-primary hover:underline">Returns Center</Link></li>
            <li><Link href="/orders" className="hover:text-primary hover:underline">Customer Service</Link></li>
            <li><Link href="/wishlist" className="hover:text-primary hover:underline">Wishlist</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Help &amp; FAQs</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-base font-semibold">For Sellers</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li><Link href="#" className="hover:text-primary hover:underline">Sell on ShopHub</Link></li>
            <li><Link href="/signup" className="hover:text-primary hover:underline">Seller Registration</Link></li>
            <li><Link href="/login" className="hover:text-primary hover:underline">Seller Dashboard Login</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Seller Resources &amp; Training</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Seller Support</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Commission Structure</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Seller Policies</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-base font-semibold">Payment &amp; Shipping</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li><Link href="#" className="hover:text-primary hover:underline">Payment Methods</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Shipping Rates &amp; Policies</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Return &amp; Refund Policy</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Track Shipment</Link></li>
            <li><Link href="#" className="hover:text-primary hover:underline">Delivery Information</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-base font-semibold">Connect With Us</h4>
          <div className="mb-5 flex flex-wrap gap-2.5 sm:gap-3">
            <Link href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary" aria-label="Facebook"><i className="fa-brands fa-facebook-f" /></Link>
            <Link href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary" aria-label="Instagram"><i className="fa-brands fa-instagram" /></Link>
            <Link href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary" aria-label="Twitter"><i className="fa-brands fa-twitter" /></Link>
            <Link href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary" aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></Link>
            <Link href="#" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary" aria-label="Youtube"><i className="fa-brands fa-youtube" /></Link>
          </div>

          <div className="mb-4">
            <h5 className="text-sm font-semibold mb-2">Newsletter Signup</h5>
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-0">
              <input type="email" placeholder="Your email" className="w-full flex-1 px-3 py-2 bg-dark-tertiary text-white rounded-md sm:rounded-l-md sm:rounded-r-none focus:outline-none text-sm" aria-label="Newsletter email" />
              <button type="button" className="w-full sm:w-auto bg-primary hover:bg-primary-dark px-4 py-2 rounded-md sm:rounded-r-md sm:rounded-l-none transition-all" aria-label="Subscribe newsletter">
                <i className="fa-solid fa-paper-plane" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="#" className="hover:opacity-80 transition-all" aria-label="Google Play badge">
              <Image src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Get it on Google Play" width={135} height={40} className="h-10 w-auto" unoptimized />
            </Link>
            <Link href="#" className="hover:opacity-80 transition-all" aria-label="App Store badge">
              <Image src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" alt="Download on the App Store" width={120} height={40} className="h-10 w-auto" unoptimized />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
