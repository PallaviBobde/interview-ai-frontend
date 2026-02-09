import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";
import { AuthProvider } from "../providers/AuthProvider";
import { Suspense } from "react";
import Footer from "./components/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "TalenHire | AI Interview Platform for Smart Hiring",
    template: "%s | TalenHire",
  },
  description:
    "TalenHire is an AI-powered interview platform that helps recruiters, startups, and companies conduct automated interviews, assess candidate skills, and hire faster with data-driven insights.",
  keywords: [
    "AI interview platform",
    "AI hiring platform",
    "automated interviews",
    "online interview software",
    "recruitment automation",
    "AI candidate assessment",
    "virtual interview tool",
    "tech hiring software",
    "TalenHire",
  ],
  authors: [{ name: "TalenHire" }],
  creator: "TalenHire",
  publisher: "TalenHire",
  metadataBase: new URL("https://talenhire.com"),

  openGraph: {
    title: "TalenHire | AI-Powered Interview & Hiring Platform",
    description:
      "Hire smarter with TalenHire. Conduct AI-based interviews, evaluate candidates automatically, and reduce hiring time with intelligent assessments.",
    url: "https://talenhire.com",
    siteName: "TalenHire",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "TalenHire AI Interview Platform",
      },
    ],
    locale: "en_IN",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "TalenHire | AI Interview Platform",
    description:
      "Automate interviews, assess talent, and hire faster with AI-powered interviews on TalenHire.",
    images: ["/og-image.png"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>
          <Suspense fallback={null}>
            <Header />
          </Suspense>
          {children}
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
