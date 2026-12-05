"use client";

import React from "react";

/**
 * 🔧 MONETIZATION & PARTNER LINKS CONFIGURATION
 * Cuelinks / vCommission / Admitad se affiliate link approve hone ke baad
 * niche diye gaye URLs ko apni tracking link se replace kar dein.
 */
const PARTNER_CONFIG = {
  zomato: {
    title: "Zomato Food & Swastha Pyala",
    subtitle: "Order wholesome millet & wellness meals or explore Zomato offers",
    badge: "Affiliate + Swastha Pyala Partner",
    // Jab tak Cuelinks/Admitad link na mile, direct Swastha Pyala / Zomato link active rahega:
    url: "https://www.zomato.com",
    isSponsored: true,
    accent: "from-rose-600 to-red-700",
    buttonText: "Order via Zomato",
  },
  swiggy: {
    title: "Swiggy Quick Delivery",
    subtitle: "Order online via DigiAves partner link & earn cashback rewards",
    badge: "Monetized Partner Link",
    // Yahan Cuelinks se generate ki gayi Swiggy Affiliate Tracking URL paste karein:
    url: "https://www.swiggy.com",
    isSponsored: true,
    accent: "from-orange-500 to-amber-600",
    buttonText: "Order via Swiggy",
  },
  ninetyNineAcres: {
    title: "99acres & DigiAves Verified Properties",
    subtitle: "Agricultural land, farmhouse plots & residential deals in Mhow–Indore",
    badge: "MP RERA Registered Advisory",
    // Apni 99acres dealer profile ya DigiAves WhatsApp property desk se jodein:
    url: "https://www.99acres.com",
    whatsappLeadUrl:
      "https://wa.me/918823882888?text=Namaste%20DigiAves%20Real%20Estate%2C%20mujhe%20Mhow-Indore%20mein%20verified%20property%20ki%20jankari%20chahiye.",
    isSponsored: false,
    accent: "from-sky-700 to-blue-900",
    buttonText: "Browse 99acres",
  },
  olx: {
    title: "OLX Local Marketplace & Resale",
    subtitle: "Buy/sell local assets or connect with DigiAves for verified deals",
    badge: "Local Classifieds Hub",
    url: "https://www.olx.in",
    whatsappLeadUrl:
      "https://wa.me/918823882888?text=Namaste%20DigiAves%2C%20mujhe%20local%20buy%2Fsell%20ya%20property%20listing%20mein%20madad%20chahiye.",
    isSponsored: false,
    accent: "from-teal-700 to-emerald-800",
    buttonText: "Explore OLX",
  },
};

export default function PartnerMonetizationHub() {
  const items = [
    PARTNER_CONFIG.zomato,
    PARTNER_CONFIG.swiggy,
    PARTNER_CONFIG.ninetyNineAcres,
    PARTNER_CONFIG.olx,
  ];

  return (
    <section
      id="digiaves-partner-hub"
      className="w-full py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 border-t border-slate-200"
    >
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-10">
          <span className="inline-block px-3 py-1 text-xs font-semibold tracking-wider uppercase rounded-full bg-amber-100 text-amber-900 mb-3">
            DigiAves Digital Ecosystem • Mission-Resilience-Reward
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Quick Partner Portals &amp; Verified Services
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Access food delivery partners or connect directly with our MP RERA registered
            real estate desk in Mhow &amp; Indore.
          </p>
        </div>

        {/* 4-Card Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item) => (
            <div
              key={item.title}
              className="flex flex-col justify-between rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {item.badge}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.subtitle}
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                <a
                  href={item.url}
                  target="_blank"
                  rel={
                    item.isSponsored
                      ? "noopener noreferrer nofollow sponsored"
                      : "noopener noreferrer"
                  }
                  className={`w-full text-center py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r ${item.accent} hover:opacity-95 transition-opacity`}
                >
                  {item.buttonText} ↗
                </a>

                {item.whatsappLeadUrl && (
                  <a
                    href={item.whatsappLeadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full text-center py-2 px-3 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                  >
                    Direct DigiAves Desk (WhatsApp)
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Affiliate Disclosure (Required for Google AdSense & Affiliate Compliance) */}
        <p className="mt-6 text-center text-[11px] text-slate-400">
          Disclosure: Some partner links (such as Zomato &amp; Swiggy) may contain affiliate
          tracking codes at zero extra cost to you. Property advisory is operated directly
          by DigiAves Real Estate Services, Mhow (MP).
        </p>
      </div>
    </section>
  );
}