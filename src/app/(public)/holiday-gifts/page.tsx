import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import HolidayPromoSeal from "@/components/HolidayPromoSeal";
import { HOLIDAY_PROMO } from "@/lib/promotions";

const p = HOLIDAY_PROMO;

export const metadata: Metadata = {
  title: { absolute: "Holiday Framing Gifts in Boston | 15% Off Custom Framing | West Roxbury Framing" },
  description: `Framed gifts that last for generations: family photos, jerseys, diplomas, military flags and heirlooms, custom framed in West Roxbury. ${p.percentOff}% off all custom framing through ${p.endsLabel}. Gift cards available online.`,
  keywords: [
    "framed photo gift Boston",
    "custom framing gift",
    "jersey framing gift",
    "diploma framing gift",
    "shadow box gift",
    "framing gift card Boston",
    "Christmas framing West Roxbury",
    "holiday gift ideas Boston",
  ],
  openGraph: {
    title: `Holiday Framing Gifts — ${p.percentOff}% Off Custom Framing`,
    description: `Framed gifts that last for generations. ${p.percentOff}% off all custom framing through ${p.endsLabel}.`,
    url: "https://www.westroxburyframing.com/holiday-gifts",
    images: [{ url: "/promo/holiday-2026-social.jpg", width: 1080, height: 1080 }],
  },
  alternates: { canonical: "https://www.westroxburyframing.com/holiday-gifts" },
};

const IDEAS = [
  { img: "/framed-art/brady-jersey.webp", title: "Jerseys & Memorabilia", text: "Signed jerseys, game tickets and programs in a shadow box built to museum standards." },
  { img: "/framed-art/vintage-flag-large.webp", title: "Diplomas & Certificates", text: "Graduation, licenses and awards with conservation mats and UV-protective glass." },
  { img: "/framed-art/diploma-and-medal.webp", title: "Flags, Medals & Badges", text: "Honor a veteran or first responder with a preserved flag, medals or badge, framed with care." },
  { img: "/framed-art/marathon-shadowbox-collection.jpg", title: "Race Medals & Bibs", text: "Turn a Boston Marathon finish into something they'll see every day." },
  { img: "/framed-art/ballerina-painting.jpg", title: "Art, Prints & Kids' Artwork", text: "The right moulding and mat make a favorite piece look like it belongs in a gallery." },
  { img: "/framed-art/chopstick-fan-shadowbox.jpg", title: "Heirlooms & Keepsakes", text: "Fans, textiles, letters and family treasures, mounted safely and beautifully." },
];

const FAQ = [
  {
    q: "How long does custom framing take?",
    a: "Most jobs are ready in 5–10 business days. If you need a piece by a certain date, tell us when you come in and we'll confirm the timing before we start.",
  },
  {
    q: `How does the ${p.percentOff}% holiday discount work?`,
    a: `${p.terms} Just come in. There's no code to remember.`,
  },
  {
    q: "What if I can't bring the piece in before the holidays?",
    a: "Give a West Roxbury Framing gift card. You can buy it online in any amount and send it by email, and it never expires. The recipient brings in their own piece whenever they're ready.",
  },
  {
    q: "Do I need an appointment?",
    a: "No. Walk-ins are always welcome at 1741 Centre Street. You can also book a design consultation online if you'd like a set time.",
  },
];

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

const UTM = "?utm_source=site&utm_medium=holiday-gifts&utm_campaign=holiday-2026";

export default function HolidayGiftsPage() {
  return (
    <div className="bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#4A0D17] pt-36 pb-20">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse at 25% 30%, rgba(212,175,106,0.16), transparent 55%)" }}
        />
        <div className="relative max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12 items-center">
          <div className="flex justify-center">
            <HolidayPromoSeal
              percent={p.percentOff}
              endsShort={p.endsShort}
              className="w-60 h-60 md:w-72 md:h-72 drop-shadow-[0_20px_40px_rgba(0,0,0,0.45)]"
            />
          </div>
          <div className="text-center lg:text-left">
            <p className="text-[#D4AF6A] text-xs md:text-sm font-semibold tracking-[0.35em] uppercase mb-4">
              Holiday Gift Guide
            </p>
            <h1 className="font-serif text-4xl md:text-6xl font-bold text-[#F5EBD6] leading-tight mb-5">
              Framed Gifts That Last <span className="text-[#D4AF6A] italic">for Generations</span>
            </h1>
            <p className="text-[#F5EBD6]/85 text-lg leading-relaxed max-w-xl mx-auto lg:mx-0 mb-3">
              Hand-built in our West Roxbury shop since 1981. Bring in the photo, jersey, diploma or keepsake and
              we&rsquo;ll design the frame with you.
            </p>
            <p className="text-[#F5EBD6] font-semibold mb-8">
              {p.percentOff}% off all custom framing through <span className="text-[#D4AF6A]">{p.endsLabel}</span>
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link
                href={`/book${UTM}`}
                className="px-8 py-3.5 bg-[#D4AF6A] text-[#4A0D17] font-semibold tracking-wide uppercase text-sm rounded-sm hover:bg-[#E3C489] transition-colors text-center"
              >
                Book a Design Consultation
              </Link>
              <Link
                href={`/gift-cards${UTM}`}
                className="px-8 py-3.5 border border-[#D4AF6A] text-[#D4AF6A] font-semibold tracking-wide uppercase text-sm rounded-sm hover:bg-[#D4AF6A] hover:text-[#4A0D17] transition-colors text-center"
              >
                Send a Gift Card
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Gift ideas */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-foreground text-center mb-3">
            Gift Ideas <span className="text-gold">to Frame</span>
          </h2>
          <p className="text-muted-foreground text-center max-w-2xl mx-auto mb-12">
            Real pieces framed in our shop. Every frame is designed in person and built by hand.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {IDEAS.map((i) => (
              <div key={i.title} className="bg-card border border-border rounded-sm overflow-hidden">
                <div className="relative aspect-[4/3]">
                  <Image src={i.img} alt={i.title} fill className="object-cover" sizes="(max-width: 640px) 100vw, 33vw" />
                </div>
                <div className="p-6">
                  <h3 className="font-serif text-xl text-foreground mb-2">{i.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{i.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Gift card band */}
      <section className="py-16 bg-[#4A0D17]">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#F5EBD6] mb-4">
            Shopping Last Minute? <span className="text-[#D4AF6A] italic">Give a Gift Card.</span>
          </h2>
          <p className="text-[#F5EBD6]/85 text-lg leading-relaxed mb-8 max-w-2xl mx-auto">
            Buy online in any amount and send it by email in minutes. It never expires, and they can frame whatever
            matters to them.
          </p>
          <Link
            href={`/gift-cards${UTM}`}
            className="inline-block px-10 py-4 bg-[#D4AF6A] text-[#4A0D17] font-semibold tracking-wide uppercase text-sm rounded-sm hover:bg-[#E3C489] transition-colors"
          >
            Buy a Gift Card Online
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-foreground text-center mb-10">
            Holiday <span className="text-gold">Questions</span>
          </h2>
          <div className="space-y-6">
            {FAQ.map((f) => (
              <div key={f.q} className="border-b border-border pb-6">
                <h3 className="font-serif text-lg text-foreground mb-2">{f.q}</h3>
                <p className="text-muted-foreground leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-12 space-y-2">
            <p className="text-foreground font-semibold">1741 Centre Street, West Roxbury, MA 02132</p>
            <p className="text-muted-foreground text-sm">Mon–Fri 9:30am–6pm · Saturday 10am–4pm · Sunday 10:30am–4:30pm</p>
            <a href="tel:16173273890" className="inline-block mt-2 text-gold font-semibold">
              617-327-3890
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
