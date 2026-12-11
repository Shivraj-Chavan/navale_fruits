export const GOOGLE_REVIEW_URL =
  "https://reviewpilot.vortexwebtechnologies.com/review/navale-fruits-and-vegetables";

// 100% Solid Flat Offer Card Themes (Zero Gradients)
export const AD_THEMES = {
  berry: {
    id: "berry",
    label: "Vibrant Coral Red",
    gradient: "#e23744",
    badgeBg: "#fde047",
    badgeText: "#881337",
    ctaBg: "#ffffff",
    ctaText: "#e23744",
  },
  emerald: {
    id: "emerald",
    label: "Fresh Leaf Green",
    gradient: "#1b8e3e",
    badgeBg: "#fde047",
    badgeText: "#14532d",
    ctaBg: "#ffffff",
    ctaText: "#1b8e3e",
  },
  coral: {
    id: "coral",
    label: "Saffron Orange",
    gradient: "#f95700",
    badgeBg: "#fef08a",
    badgeText: "#7c2d12",
    ctaBg: "#ffffff",
    ctaText: "#c2410c",
  },
  indigo: {
    id: "indigo",
    label: "Crisp Charcoal",
    gradient: "#1f2937",
    badgeBg: "#fde047",
    badgeText: "#111827",
    ctaBg: "#e23744",
    ctaText: "#ffffff",
  },
  teal: {
    id: "teal",
    label: "Royal Slate Blue",
    gradient: "#1e3a5f",
    badgeBg: "#fde047",
    badgeText: "#1e293b",
    ctaBg: "#ffffff",
    ctaText: "#1e3a5f",
  },
  mango: {
    id: "mango",
    label: "Golden Amber",
    gradient: "#d97706",
    badgeBg: "#ffffff",
    badgeText: "#92400e",
    ctaBg: "#18181b",
    ctaText: "#ffffff",
  },
};

export const DEFAULT_ADS = [
  {
    id: "default-1",
    title: "Flat ₹50 OFF on ₹499+ Shopping",
    subtitle:
      "Stock up on farm-fresh fruits, daily vegetables, grains & rice with fast Ulwe delivery.",
    badge: "MEGA CART OFFER",
    price_text: "Save ₹50 on ₹499+",
    offer_price: 449,
    actual_price: 499,
    discount_percent: 10,
    cta_text: "Shop & Save",
    redirect_url: "#shop",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80",
    theme: "berry",
    display_order: 1,
    is_active: true,
    isDefault: true,
  },
  {
    id: "default-2",
    title: "Seasonal Farm-Fresh Fruits Festival",
    subtitle:
      "Handpicked crisp apples, juicy mangoes, pomegranates & seasonal specials at mandi-fresh rates.",
    badge: "SEASONAL DISCOUNT",
    price_text: "Up to 25% OFF",
    offer_price: 149,
    actual_price: 199,
    discount_percent: 25,
    cta_text: "Explore Fruits",
    redirect_url: "#category:fruits",
    image:
      "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=700&q=80",
    theme: "emerald",
    display_order: 2,
    is_active: true,
    isDefault: true,
  },
  {
    id: "default-3",
    title: "Amrut Bakery — 100% No Maida Specials",
    subtitle:
      "Traditional Supe-style cookies & rusks crafted with pure ghee, natural jaggery & wholesome wheat.",
    badge: "STORE EXCLUSIVE",
    price_text: "Starting ₹140",
    offer_price: 140,
    actual_price: 180,
    discount_percent: 22,
    cta_text: "Shop Bakery",
    redirect_url: "#category:bakery",
    image: "/assets/navale-banner.png",
    theme: "indigo",
    display_order: 3,
    is_active: true,
    isDefault: true,
  },
];
