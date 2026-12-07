"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import HolidayPromoSeal from "./HolidayPromoSeal";
import { HOLIDAY_PROMO, isPromoActive } from "@/lib/promotions";

/**
 * Homepage holiday promotion. Renders nothing once the offer has ended, so it
 * can be left in place and will retire itself after Jan 6.
 */
export default function HolidayPromoBanner() {
  if (!isPromoActive(HOLIDAY_PROMO)) return null;
  const p = HOLIDAY_PROMO;

  return (
    <section
      aria-labelledby="holiday-promo-heading"
      className="relative overflow-hidden bg-[#4A0D17] py-20 md:py-24"
    >
      {/* Soft light + fine gold pinstripe border, like a mat around a print */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(ellipse at 20% 30%, rgba(212,175,106,0.16), transparent 55%), radial-gradient(ellipse at 85% 80%, rgba(0,0,0,0.30), transparent 50%)",
        }}
      />
      <div aria-hidden className="absolute inset-4 md:inset-6 border border-[#D4AF6A]/30 pointer-events-none" />
      <div aria-hidden className="absolute inset-6 md:inset-8 border border-[#D4AF6A]/15 pointer-events-none" />
      <Snowflakes />

      <div className="relative z-10 max-w-6xl mx-auto px-8 md:px-12 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, rotate: -6 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex justify-center"
        >
          <HolidayPromoSeal
            percent={p.percentOff}
            endsShort={p.endsShort}
            className="w-64 h-64 md:w-80 md:h-80 drop-shadow-[0_20px_40px_rgba(0,0,0,0.45)]"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="text-center lg:text-left"
        >
          <p className="text-[#D4AF6A] text-xs md:text-sm font-semibold tracking-[0.35em] uppercase mb-4">
            Holiday Season · Limited Time
          </p>
          <h2
            id="holiday-promo-heading"
            className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-[#F5EBD6] leading-tight mb-5"
          >
            {p.percentOff}% Off All
            <br />
            <span className="text-[#D4AF6A] italic">Custom Framing</span>
          </h2>
          <p className="text-[#F5EBD6]/80 text-lg leading-relaxed max-w-xl mx-auto lg:mx-0 mb-3">
            Give a gift that lasts for generations. Family photos, children&rsquo;s artwork, diplomas,
            jerseys, and heirlooms — designed with you in our shop and hand-built by our framers.
          </p>
          <p className="text-[#F5EBD6] font-semibold mb-8">
            Now through <span className="text-[#D4AF6A]">{p.endsLabel}</span>
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
            <Link
              href="/book"
              className="px-8 py-3.5 bg-[#D4AF6A] text-[#4A0D17] font-semibold tracking-wide uppercase text-sm rounded-sm hover:bg-[#E3C489] transition-colors"
            >
              Book a Design Consultation
            </Link>
            <Link
              href="/gift-cards"
              className="px-8 py-3.5 border border-[#D4AF6A] text-[#D4AF6A] font-semibold tracking-wide uppercase text-sm rounded-sm hover:bg-[#D4AF6A] hover:text-[#4A0D17] transition-colors"
            >
              Give a Gift Card
            </Link>
          </div>

          <p className="text-[#F5EBD6]/55 text-sm mt-6">
            Can&rsquo;t bring the piece in before the holidays? A gift card never expires.{" "}
            <Link href="/holiday-gifts" className="text-[#D4AF6A] underline underline-offset-2 hover:text-[#E3C489]">
              See holiday gift ideas
            </Link>
            {" · "}
            <a href="tel:16173273890" className="text-[#D4AF6A] hover:text-[#E3C489]">617-327-3890</a>
          </p>
          <p className="text-[#F5EBD6]/40 text-xs mt-3 max-w-xl mx-auto lg:mx-0">{p.terms}</p>
        </motion.div>
      </div>
    </section>
  );
}

function Snowflakes() {
  const flakes = [
    { top: "12%", left: "6%", size: 18, o: 0.25 },
    { top: "70%", left: "10%", size: 12, o: 0.2 },
    { top: "18%", left: "48%", size: 10, o: 0.15 },
    { top: "82%", left: "55%", size: 16, o: 0.18 },
    { top: "10%", left: "90%", size: 14, o: 0.22 },
    { top: "60%", left: "93%", size: 20, o: 0.18 },
  ];
  return (
    <div aria-hidden className="absolute inset-0 pointer-events-none">
      {flakes.map((f, i) => (
        <svg
          key={i}
          viewBox="-10 -10 20 20"
          width={f.size}
          height={f.size}
          className="absolute"
          style={{ top: f.top, left: f.left, opacity: f.o }}
        >
          <g stroke="#F5EBD6" strokeWidth="1.2" strokeLinecap="round">
            {[0, 60, 120].map((r) => (
              <g key={r} transform={`rotate(${r})`}>
                <line x1="0" y1="-9" x2="0" y2="9" />
                <line x1="-3" y1="-6" x2="0" y2="-4" />
                <line x1="3" y1="-6" x2="0" y2="-4" />
                <line x1="-3" y1="6" x2="0" y2="4" />
                <line x1="3" y1="6" x2="0" y2="4" />
              </g>
            ))}
          </g>
        </svg>
      ))}
    </div>
  );
}
