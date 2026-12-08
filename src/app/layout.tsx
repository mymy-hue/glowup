import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Backdrop } from "@/components/backdrop";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-cormorant" });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "The Wellness Diary",
  description: "A personal wellness, nutrition and fitness diary with Chic Chic, a gentle shih tzu coach.",
};
export const viewport: Viewport = { themeColor: "#fbf7f1", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-dvh">
        <Backdrop />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
