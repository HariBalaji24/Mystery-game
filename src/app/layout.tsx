import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource-variable/inter";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: { default: "Two of a Kind — Date Night Mysteries", template: "%s · Two of a Kind" },
  description: "Two detectives. Two sets of clues. One truth. A cooperative murder-mystery for two phones.",
  applicationName: "Two of a Kind",
  appleWebApp: { capable: true, title: "Two of a Kind", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0b1020",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="relative z-[1]">{children}</div>
        </Providers>
      </body>
    </html>
  );
}
