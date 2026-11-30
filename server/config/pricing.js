// Pricing, delivery rules and the prepaid (UPI) offer campaign.
// Everything here is set in server/.env — the browser loads it from GET /api/store/config
// and only displays it; the server is the one that actually charges.
//
//   UPI_DISCOUNT_PERCENT=50        % off every UPI order (0–90, default 10). Never on COD.
//   COD_ENABLED=true               false = UPI-only store (Cash on Delivery hidden + refused)
//   CAMPAIGN_ENABLED=true          show the offer banner, popup, gift box and checkout perks
//   CAMPAIGN_ENDS=2026-12-31       optional: offer stops after this day (India time)
//   CAMPAIGN_BANNER=...            optional: top-strip text (built from the settings when empty)
//   CAMPAIGN_GIFT=true             a free surprise gift goes in every prepaid parcel

const env = (name, fallback = "") => String(process.env[name] ?? fallback).trim();
const bool = (name, fallback) => {
  const v = env(name).toLowerCase();
  if (!v) return fallback;
  return ["1", "true", "yes", "on"].includes(v);
};
const int = (name, fallback, min, max) => {
  const n = parseInt(env(name), 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

const upiDiscountPercent = () => int("UPI_DISCOUNT_PERCENT", 10, 0, 90);
const isCodEnabled = () => bool("COD_ENABLED", true);

const DELIVERY_DAYS = {
  upi: { minDays: 3, maxDays: 5 },
  cod: { minDays: 7, maxDays: 10 },
};

// All amounts in paise. A coupon comes off the subtotal first, then UPI orders get their
// % discount on what is left. Discounts are rounded to whole rupees and never take the
// total below ₹1 (Razorpay's minimum).
function priceOrder(subtotal, paymentMethod, couponDiscount = 0) {
  const coupon = Math.max(0, Math.min(couponDiscount, subtotal - 100));
  const afterCoupon = subtotal - coupon;
  const discountPercent = paymentMethod === "upi" ? upiDiscountPercent() : 0;
  let discount = Math.round((afterCoupon * discountPercent) / 100 / 100) * 100;
  discount = Math.max(0, Math.min(discount, afterCoupon - 100));
  return {
    subtotal,
    couponDiscount: coupon,
    discount,
    discountPercent,
    total: afterCoupon - discount,
    delivery: DELIVERY_DAYS[paymentMethod] || DELIVERY_DAYS.cod,
  };
}

// The prepaid offer campaign while it is running (null otherwise). UPI orders only.
function activeCampaign(now = new Date()) {
  if (!bool("CAMPAIGN_ENABLED", false)) return null;
  const endsAt = env("CAMPAIGN_ENDS");
  if (endsAt) {
    const end = new Date(`${endsAt}T23:59:59+05:30`);
    if (!Number.isNaN(end.getTime()) && now > end) return null;
  }
  const percent = upiDiscountPercent();
  const gift = bool("CAMPAIGN_GIFT", true);
  const parts = [percent > 0 ? `FLAT ${percent}% OFF ON ALL PRODUCTS` : "", gift ? "FREE SURPRISE GIFT" : ""].filter(Boolean);
  return {
    banner: env("CAMPAIGN_BANNER") || (parts.length ? `${parts.join(" + ")} — ONLY ON UPI PAYMENTS` : ""),
    percent,
    gift,
    endsAt,
  };
}

// What the storefront needs to know before checkout.
function publicStoreConfig() {
  return {
    payment: {
      upi: { enabled: true, discountPercent: upiDiscountPercent(), delivery: DELIVERY_DAYS.upi },
      cod: { enabled: isCodEnabled(), discountPercent: 0, delivery: DELIVERY_DAYS.cod },
    },
    campaign: activeCampaign(),
  };
}

module.exports = { DELIVERY_DAYS, priceOrder, upiDiscountPercent, isCodEnabled, activeCampaign, publicStoreConfig };
