import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";

import { ResponseAlertViewport } from "@/components/ui/ResponseAlert";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "@/styles/globals.css";
import "@/styles/reviews.css";
import { IMAGES } from "@/constants/images";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OpenedTrade.com — One Marketplace. Endless Opportunities.",
  description: "Buy, Sell, Hire, and Grow on OpenedTrade. Discover verified shops, premium products, expert services, and freelance specialists.",
  icons: {
    icon: "/images/openedtrade-logo.png",
    apple: "/images/openedtrade-logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-white text-slate-900 antialiased" suppressHydrationWarning>
        <Script id="global-image-fallback" strategy="afterInteractive">
          {`(() => {
            const FALLBACK_SRC = "${IMAGES.IMAGE_NOT_AVAILABLE}";
            const FALLBACK_FLAG = "data-fallback-applied";

            const applyFallback = (img) => {
              if (!img || img.tagName !== "IMG") {
                return;
              }

              const currentSrc = img.currentSrc || img.getAttribute("src") || "";

              if (img.getAttribute(FALLBACK_FLAG) === "1") {
                return;
              }

              if (currentSrc.includes(FALLBACK_SRC)) {
                return;
              }

              img.setAttribute(FALLBACK_FLAG, "1");
              img.removeAttribute("srcset");
              img.setAttribute("srcset", "");
              img.src = FALLBACK_SRC;
            };

            document.addEventListener(
              "error",
              (event) => {
                const target = event.target;
                if (target instanceof HTMLImageElement) {
                  applyFallback(target);
                }
              },
              true,
            );
          })();`}
        </Script>
        <ResponseAlertViewport />
        {children}
      </body>
    </html>
  );
}
