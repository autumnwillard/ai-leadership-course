import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/shell/site-header";
import { SvgDefs } from "@/components/ui/svg-defs";
import { PREFS_SCRIPT } from "@/lib/prefs";
// Fonts (Fontsource, self-hosted, variable). Reading/UI, menu/HUD, wide display, data, code.
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/atkinson-hyperlegible-next/wght-italic.css";
import "@fontsource-variable/jura";
import "@fontsource-variable/saira/wdth.css";
import "@fontsource-variable/kode-mono";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Starboard · AI Leadership Course", template: "%s · Starboard" },
  description: "Use it. Judge it. Lead with it. An interactive AI course for product and engineering leaders.",
};

/** Dark only: the palette lives on :root and the browser draws its own UI (scrollbars, form controls) dark too. */
export const viewport: Viewport = { colorScheme: "dark", themeColor: "#030a13" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className="dark h-full antialiased">
      <head>
        {/* Motion off and the once-per-session home boot, applied before first paint (hence suppressHydrationWarning). */}
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <SvgDefs />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-cyan focus:px-4 focus:py-2 focus:font-semibold focus:text-on-cyan"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
