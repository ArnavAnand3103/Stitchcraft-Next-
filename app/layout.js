import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import ToastProvider from "@/components/common/ToastProvider";

export const metadata = {
  title: "StitchCraft — Tailor Measurement & Stitch Booking Platform",
  description: "Bespoke tailoring, precise customer measurements, and curated fabric selection.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-ivory font-sans text-espresso antialiased">
        <AuthProvider>
          {children}
          <ToastProvider />
        </AuthProvider>
      </body>
    </html>
  );
}
