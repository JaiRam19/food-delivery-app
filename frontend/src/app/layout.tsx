import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { AssistantWidget } from "@/components/ai/assistant-widget";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  title: "CodeWave Eats · Food delivery",
  description: "Food delivery app on Spring Boot microservices with AI agents",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-screen font-sans antialiased">
        <Providers>
          {/* client components read the URL (usePathname/useParams), so they stream inside Suspense */}
          <Suspense fallback={<div className="h-16 border-b border-royal-100/70 bg-white/80" />}>
            <Navbar />
          </Suspense>
          <main>
            <Suspense fallback={<div className="min-h-[60vh]" />}>{children}</Suspense>
          </main>
          <Footer />
          <Suspense>
            <AssistantWidget />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
