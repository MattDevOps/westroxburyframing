import "./globals.css";
import type { Metadata } from "next";
import { Inter, Playfair_Display, Oswald } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import GoogleTags from "@/components/GoogleTags";
import { DELIVERY } from "@/lib/delivery";

// Google Ads tag always loads on the live domain; GA4 is added when
// NEXT_PUBLIC_GA_ID is set. Localhost and preview deploys never report.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.westroxburyframing.com"),
  title: {
    default: "West Roxbury Framing | Custom Picture Framing in West Roxbury, MA",
    template: "%s | West Roxbury Framing",
  },
  description:
    "Your local framer and custom frame shop in West Roxbury, MA since 1981. Picture framing for art, photos, diplomas, memorabilia, shadowboxes, restoration & more. Walk-ins welcome. Free parking.",
  keywords: [
    "framer",
    "frame",
    "frame shop",
    "picture frame",
    "custom framing",
    "picture framing",
    "framer near me",
    "frame shop near me",
    "custom framing near me",
    "West Roxbury framing",
    "Boston framing",
    "shadowbox",
    "diploma framing",
    "memorabilia framing",
    "photo restoration",
    "frame repair",
    "museum glass",
    "Roslindale",
    "Jamaica Plain",
    "Dedham",
    "Brookline",
    "Hyde Park",
    "Needham",
    "Newton",
  ],
  openGraph: {
    title: "West Roxbury Framing | Custom Picture Framing in West Roxbury, MA",
    description:
      "Family-owned custom picture framing shop serving Boston since 1981. Art, photos, diplomas, memorabilia, shadowboxes & more. Walk-ins welcome.",
    url: "https://www.westroxburyframing.com",
    siteName: "West Roxbury Framing",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.jpg",
        width: 482,
        height: 483,
        alt: "West Roxbury Framing — Custom Picture Framing",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "West Roxbury Framing | Custom Picture Framing in West Roxbury, MA",
    description:
      "Family-owned custom picture framing shop serving Boston since 1981. Walk-ins welcome.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://www.westroxburyframing.com",
  },
};

const SHOP_GEO = {
  "@type": "GeoCoordinates",
  latitude: 42.287442,
  longitude: -71.150185,
};

// Pickup & delivery radius around the shop.
const DELIVERY_AREA = {
  "@type": "GeoCircle",
  geoMidpoint: SHOP_GEO,
  geoRadius: DELIVERY.radiusMeters,
};

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://www.westroxburyframing.com",
  name: "West Roxbury Framing",
  description:
    "Your local framer in West Roxbury, MA. Custom picture frame shop specializing in art, photos, diplomas, memorabilia, shadowboxes, restoration and repair since 1981. Walk-ins welcome.",
  url: "https://www.westroxburyframing.com",
  telephone: "+1-617-327-3890",
  email: "jake@westroxburyframing.com",
  image: "https://www.westroxburyframing.com/og-image.jpg",
  logo: "https://www.westroxburyframing.com/logo.png",
  address: {
    "@type": "PostalAddress",
    streetAddress: "1741 Centre St",
    addressLocality: "West Roxbury",
    addressRegion: "MA",
    postalCode: "02132",
    addressCountry: "US",
  },
  geo: SHOP_GEO,
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:30",
      closes: "18:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Saturday",
      opens: "10:00",
      closes: "16:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Sunday",
      opens: "10:30",
      closes: "16:30",
    },
  ],
  priceRange: "$$",
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "5.0",
    reviewCount: "100",
    bestRating: "5",
  },
  sameAs: [
    "https://www.facebook.com/WestRoxburyFraming/",
    "https://www.instagram.com/westroxburyframing/",
    "https://www.yelp.com/biz/west-roxbury-framing-west-roxbury",
  ],
  areaServed: [
    DELIVERY_AREA,
    { "@type": "City", name: "West Roxbury" },
    { "@type": "City", name: "Roslindale" },
    { "@type": "City", name: "Jamaica Plain" },
    { "@type": "City", name: "Dedham" },
    { "@type": "City", name: "Brookline" },
    { "@type": "City", name: "Boston" },
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Framing Services",
    itemListElement: [
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Custom Picture Framing" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Shadowbox Framing" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Diploma & Certificate Framing" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Photo Restoration" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Canvas Stretching" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Frame Repair" } },
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: "Artwork Pickup & Delivery", areaServed: DELIVERY_AREA },
      },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${oswald.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
        />
      </head>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
        <GoogleTags gaId={GA_ID} />
      </body>
    </html>
  );
}
