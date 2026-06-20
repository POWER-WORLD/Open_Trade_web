import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";

import { ResponseAlertViewport } from "@/components/ui/ResponseAlert";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "@/styles/globals.css";
import "@/styles/reviews.css";
import { IMAGES } from "@/constants/images";

export const metadata: Metadata = {
  title: "openedtrade Buyer",
  description: "openedtrade buyer storefront frontend",
  icons: {
    icon: IMAGES.FAVICON_ICO,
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
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-900 antialiased" suppressHydrationWarning>
        <Script id="strip-fdprocessedid" strategy="beforeInteractive">
          {`(() => {
            const ATTR = "fdprocessedid";

            const stripFromRoot = (root) => {
              if (!root || !root.querySelectorAll) {
                return;
              }

              root.querySelectorAll("[" + ATTR + "]").forEach((element) => {
                element.removeAttribute(ATTR);
              });
            };

            const stripNode = (node) => {
              if (!node || node.nodeType !== 1) {
                return;
              }

              if (node.hasAttribute && node.hasAttribute(ATTR)) {
                node.removeAttribute(ATTR);
              }

              stripFromRoot(node);
            };

            stripFromRoot(document);

            const observer = new MutationObserver((mutations) => {
              for (const mutation of mutations) {
                if (mutation.type === "attributes" && mutation.target && mutation.target.removeAttribute) {
                  mutation.target.removeAttribute(ATTR);
                }

                if (mutation.type === "childList") {
                  mutation.addedNodes.forEach(stripNode);
                }
              }
            });

            observer.observe(document.documentElement, {
              subtree: true,
              childList: true,
              attributes: true,
              attributeFilter: [ATTR],
            });
          })();`}
        </Script>
        <Script id="global-image-fallback" strategy="beforeInteractive">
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
