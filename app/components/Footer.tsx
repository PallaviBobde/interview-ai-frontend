'use client';

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
   const pathname = usePathname();

  const shouldRenderFooter =
    !pathname.startsWith("/dashboard") &&
    !pathname.startsWith("/interviews");

  if (!shouldRenderFooter) return null;

  return (
    <>
      <div className="h-1 w-full bg-gradient-to-r from-[#39b7fb]/40 to-transparent" />

      <footer className="bg-gray-900 text-gray-400">
        <div className="max-w-7xl mx-auto px-4 pt-14 pb-10">
          {/* Top */}
          <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8 mb-10">
            {/* Logo + tagline */}
            <div className="flex flex-col items-center md:items-start gap-4">
              <Link href="/" className="flex items-center">
                <Image
                  src="/talenhirelogo.png"
                  alt="TalenHire"
                  width={140}
                  height={24}
                  priority
                />
              </Link>
              <p className="text-sm text-gray-500 max-w-xs text-center md:text-left">
                AI-powered interviews for faster, fairer, and smarter hiring
                decisions.
              </p>
            </div>

            {/* Links */}
            <div className="flex flex-wrap justify-center md:justify-end gap-x-8 gap-y-4 text-sm">
              <Link
                href="/privacy"
                className="hover:text-white transition-colors"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="hover:text-white transition-colors"
              >
                Terms of Service
              </Link>
              <Link
                href="/security"
                className="hover:text-white transition-colors"
              >
                Security
              </Link>
              <Link
                href="/contact"
                className="hover:text-white transition-colors"
              >
                Contact
              </Link>
            </div>
          </div>

          {/* Bottom */}
          <div className="pt-6 border-t border-gray-800 text-center text-xs text-gray-500">
            © {new Date().getFullYear()} TalenHire. All rights reserved.
          </div>
        </div>
      </footer>
    </>
  );
}
