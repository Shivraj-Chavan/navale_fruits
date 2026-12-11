import React, { useState, useEffect } from "react";
import { AD_THEMES, DEFAULT_ADS } from "../constants/adThemes";

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

export default function HeroOffers({
  ads = [],
  resolveImageUrl,
  onNavigateRedirect,
}) {
  const displayAds =
    Array.isArray(ads) && ads.length > 0 ? ads : DEFAULT_ADS;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const safeIndex = activeIndex % displayAds.length;
  const currentAd = displayAds[safeIndex] || displayAds[0];

  useEffect(() => {
    if (displayAds.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % displayAds.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [displayAds.length, isPaused]);

  const sideAds =
    displayAds.length > 1
      ? [
          displayAds[(safeIndex + 1) % displayAds.length],
          displayAds.length > 2
            ? displayAds[(safeIndex + 2) % displayAds.length]
            : null,
        ].filter(Boolean)
      : [];

  const mainTheme = AD_THEMES[currentAd?.theme] || AD_THEMES.teal;

  const handleCardClick = (ad) => {
    if (onNavigateRedirect) {
      onNavigateRedirect(ad.redirect_url || "#shop");
    }
  };

  return (
    <section
      className="z-hero-section"
      id="home"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Top Quick-Commerce Deal Ticker Strip */}
      <div className="z-hero-meta-bar">
        <div className="z-live-deals-tag">
          <span className="z-pulse-dot" />
          <span>TODAY&apos;S LIVE OFFERS &amp; SEASONAL DEALS</span>
        </div>
        <div className="z-hero-trust-pills">
          <span>⚡ Fast Ulwe Delivery</span>
          <span>✓ Cash on Delivery</span>
          <a href="#review" className="z-hero-review-jump">
            ⭐ Scan &amp; Review Us →
          </a>
        </div>
      </div>

      {/* Zepto-Style Bento Offer Showcase */}
      <div
        className={`z-hero-bento ${
          sideAds.length === 0 ? "z-hero-bento-single" : ""
        }`}
      >
        {/* Main Spotlight Offer Banner */}
        <div
          className="z-offer-spotlight"
          style={{ background: mainTheme.gradient }}
          onClick={() => handleCardClick(currentAd)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") handleCardClick(currentAd);
          }}
        >
          {/* Animated Shimmer Overlay & Decorative Glow Orbs */}
          <div className="z-shine-sweep" aria-hidden="true" />
          <div className="z-orb z-orb-1" aria-hidden="true" />
          <div className="z-orb z-orb-2" aria-hidden="true" />

          <div className="z-spotlight-content">
            <div className="z-spotlight-top-tags">
              <span
                className="z-offer-badge"
                style={{
                  background: mainTheme.badgeBg,
                  color: mainTheme.badgeText,
                }}
              >
                🔥 {currentAd.badge || "SPECIAL OFFER"}
              </span>
              {currentAd.discount_percent > 0 && (
                <span className="z-offer-pct-pill">
                  {currentAd.discount_percent}% OFF
                </span>
              )}
            </div>

            <h1 className="z-spotlight-title">{currentAd.title}</h1>

            {currentAd.subtitle && (
              <p className="z-spotlight-subtitle">{currentAd.subtitle}</p>
            )}

            {/* Pricing Highlight Bar */}
            {(currentAd.price_text || currentAd.offer_price !== null) && (
              <div className="z-spotlight-pricing">
                {currentAd.price_text && (
                  <span className="z-price-highlight-pill">
                    🏷️ {currentAd.price_text}
                  </span>
                )}
                {currentAd.offer_price !== null &&
                  currentAd.offer_price !== undefined && (
                    <div className="z-price-numbers">
                      <strong>{money(currentAd.offer_price)}</strong>
                      {currentAd.actual_price &&
                        currentAd.actual_price > currentAd.offer_price && (
                          <span className="z-price-mrp">
                            {money(currentAd.actual_price)}
                          </span>
                        )}
                    </div>
                  )}
              </div>
            )}

            <div className="z-spotlight-actions">
              <button
                type="button"
                className="z-offer-cta-btn"
                style={{
                  background: mainTheme.ctaBg,
                  color: mainTheme.ctaText,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCardClick(currentAd);
                }}
              >
                <span>{currentAd.cta_text || "Shop Now"}</span>
                <span className="z-cta-arrow">→</span>
              </button>

              {displayAds.length > 1 && (
                <div
                  className="z-carousel-controls"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label="Previous offer"
                    className="z-carousel-arrow"
                    onClick={() =>
                      setActiveIndex(
                        (prev) =>
                          (prev - 1 + displayAds.length) % displayAds.length
                      )
                    }
                  >
                    ‹
                  </button>
                  <div className="z-carousel-dots">
                    {displayAds.map((item, idx) => (
                      <button
                        key={item.id || idx}
                        type="button"
                        aria-label={`View offer ${idx + 1}`}
                        className={`z-dot ${idx === safeIndex ? "active" : ""}`}
                        onClick={() => setActiveIndex(idx)}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Next offer"
                    className="z-carousel-arrow"
                    onClick={() =>
                      setActiveIndex((prev) => (prev + 1) % displayAds.length)
                    }
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Offer Product / Graphic Showcase */}
          <div className="z-spotlight-visual">
            <div className="z-visual-frame">
              <img
                src={resolveImageUrl(
                  currentAd.image || "/assets/navale-banner.png"
                )}
                alt={currentAd.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/assets/navale-banner.png";
                }}
              />
              <div className="z-visual-floating-chip">
                <span>🌿</span>
                <span>Navale Fresh</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Stacked Promo Deal Cards (Desktop & Tablet) */}
        {sideAds.length > 0 && (
          <div className="z-side-offers-col">
            {sideAds.map((ad) => {
              const t = AD_THEMES[ad.theme] || AD_THEMES.coral;
              return (
                <div
                  key={ad.id}
                  className="z-side-offer-card"
                  style={{ background: t.gradient }}
                  onClick={() => handleCardClick(ad)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") handleCardClick(ad);
                  }}
                >
                  <div className="z-side-offer-copy">
                    <span
                      className="z-side-badge"
                      style={{ background: t.badgeBg, color: t.badgeText }}
                    >
                      {ad.badge || "HOT DEAL"}
                    </span>
                    <h3>{ad.title}</h3>
                    <div className="z-side-price-row">
                      {ad.price_text && (
                        <span className="z-side-price-tag">{ad.price_text}</span>
                      )}
                      {ad.offer_price !== null &&
                        ad.offer_price !== undefined && (
                          <span className="z-side-num">
                            {money(ad.offer_price)}
                            {ad.actual_price && ad.actual_price > ad.offer_price && (
                              <del>{money(ad.actual_price)}</del>
                            )}
                          </span>
                        )}
                    </div>
                    <span className="z-side-cta">
                      {ad.cta_text || "Shop Now"} →
                    </span>
                  </div>
                  <div className="z-side-offer-img">
                    <img
                      src={resolveImageUrl(
                        ad.image || "/assets/navale-banner.png"
                      )}
                      alt={ad.title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/assets/navale-banner.png";
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile Quick Offer Selector Strip (when multiple offers exist) */}
      {displayAds.length > 1 && (
        <div className="z-mobile-offer-strip">
          {displayAds.map((ad, idx) => {
            const t = AD_THEMES[ad.theme] || AD_THEMES.teal;
            return (
              <button
                key={ad.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`z-mobile-offer-chip ${
                  idx === safeIndex ? "active" : ""
                }`}
              >
                <span
                  className="z-chip-swatch"
                  style={{ background: t.gradient }}
                />
                <span>{ad.badge || ad.title}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
