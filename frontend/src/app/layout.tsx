import type { Metadata } from "next";
import { Fraunces, Nunito_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { STORE_NAME } from "@/lib/utils";
import "./globals.css";

const heading = Fraunces({ subsets: ["latin"], variable: "--font-heading", display: "swap" });
const body = Nunito_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${STORE_NAME} · Handmade felt goods`, template: `%s · ${STORE_NAME}` },
  description: "Handmade felt toys, decor, ornaments and gifts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body>
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
