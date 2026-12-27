import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { I18nProvider } from "@/components/providers/I18nProvider";
import { MobileNavProvider } from "@/components/providers/MobileNavProvider";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import { OfflineIndicator } from "@/components/pwa/OfflineIndicator";
import { InstallPromptBanner } from "@/components/pwa/InstallPromptBanner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#141415" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "HuntBoard — Engineering Hiring & Application Workbench",
  description:
    "Track engineering applications, audit ATS resume parseability, and receive direct invitations from domain-verified hiring teams.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "HuntBoard",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get("huntboard_locale")?.value;
  const locale = rawLocale === "ru" || rawLocale === "pl" ? rawLocale : "en";

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-background text-foreground font-sans antialiased selection:bg-[#0f766e]/20 dark:selection:bg-[#2dd4bf]/20 selection:text-foreground transition-colors duration-150"
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <I18nProvider initialLocale={locale}>
            <QueryProvider>
              <PwaProvider>
                <MobileNavProvider>
                  <OfflineIndicator />
                  {children}
                  <InstallPromptBanner />
                </MobileNavProvider>
              </PwaProvider>
            </QueryProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
