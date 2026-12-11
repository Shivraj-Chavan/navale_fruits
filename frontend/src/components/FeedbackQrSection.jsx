import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { GOOGLE_REVIEW_URL } from "../constants/adThemes";

export default function FeedbackQrSection() {
  return (
    <section className="z-review-section" id="review" aria-label="Customer feedback and Google reviews">
      <div className="z-review-card">
        {/* Decorative ambient glow */}
        <div className="z-review-glow glow-a" aria-hidden="true" />
        <div className="z-review-glow glow-b" aria-hidden="true" />

        {/* Left Copy & Direct Google Review CTA */}
        <div className="z-review-copy">
          <div className="z-review-eyebrow">
            <span className="z-google-g">G</span>
            <span>LOVE OUR FRESHNESS? RATE US ON GOOGLE</span>
          </div>

          <h2>
            Scan to Share Your <em>Feedback</em> in 10 Seconds!
          </h2>

          <p>
            Your honest Google review helps our neighbourhood store in Ulwe grow
            and serve fresher fruits, vegetables, grains &amp; Amrut Bakery
            goodies every day.
          </p>

          {/* Animated 5-Star Rating Strip */}
          <div className="z-stars-strip" aria-label="5 Star Rating">
            <div className="z-stars-icons">
              <span>★</span>
              <span>★</span>
              <span>★</span>
              <span>★</span>
              <span>★</span>
            </div>
            <span className="z-stars-text">
              Rated &amp; Loved by Ulwe Families
            </span>
          </div>

          {/* 3 Simple Micro-Steps */}
          <div className="z-review-steps">
            <div className="z-rstep">
              <span>1</span>
              <small>Open Phone Camera</small>
            </div>
            <div className="z-rstep">
              <span>2</span>
              <small>Scan the QR Code</small>
            </div>
            <div className="z-rstep">
              <span>3</span>
              <small>Post Review on Google</small>
            </div>
          </div>

          <div className="z-review-actions">
            <a
              href={GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="z-review-btn"
            >
              <span>⭐ Write a Google Review Now</span>
              <span>↗</span>
            </a>
            <span className="z-review-hint">
              Redirects directly to our Google Review page
            </span>
          </div>
        </div>

        {/* Right Scannable QR Code Scanner Box */}
        <div className="z-qr-column">
          <a
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="z-qr-scanner-card"
            title="Scan or click to post a Google review for Navale Fruits & Vegetables"
          >
            <div className="z-qr-header">
              <img src="/assets/update_logo.png" alt="Navale Logo" />
              <div>
                <strong>Navale Fruits &amp; Vegetables</strong>
                <small>Verified Google Review Scanner</small>
              </div>
            </div>

            <div className="z-qr-frame">
              {/* Animated corner brackets + laser scan sweep */}
              <span className="qr-corner tl" aria-hidden="true" />
              <span className="qr-corner tr" aria-hidden="true" />
              <span className="qr-corner bl" aria-hidden="true" />
              <span className="qr-corner br" aria-hidden="true" />
              <div className="z-qr-laser" aria-hidden="true" />

              <QRCodeSVG
                value={GOOGLE_REVIEW_URL}
                size={168}
                bgColor="#ffffff"
                fgColor="#0f172a"
                level="M"
                includeMargin={false}
              />
            </div>

            <div className="z-qr-footer">
              <span className="z-qr-scan-pill">📷 SCAN OR TAP TO REVIEW</span>
              <small>Posts directly on Google Reviews</small>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
