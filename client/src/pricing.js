// Pricing & delivery rules by payment method (for display).
// The server (server/config/pricing.js) uses the same rules and is what actually charges.
// The UPI discount % comes from the server (useStoreConfig) — pass it in.
export const DELIVERY_DAYS = {
  upi: { minDays: 3, maxDays: 5 },
  cod: { minDays: 7, maxDays: 10 },
};

// amounts in paise. Coupon comes off first, then the UPI % on what is left (same as the server).
export function priceOrder(subtotal, paymentMethod, upiPercent = 10, couponDiscount = 0) {
  const coupon = Math.max(0, Math.min(couponDiscount, subtotal - 100));
  const afterCoupon = subtotal - coupon;
  const discountPercent = paymentMethod === "upi" ? upiPercent : 0;
  let discount = Math.round((afterCoupon * discountPercent) / 100 / 100) * 100;
  discount = Math.max(0, Math.min(discount, afterCoupon - 100));
  return {
    subtotal,
    couponDiscount: coupon,
    discount,
    discountPercent,
    total: afterCoupon - discount,
    delivery: DELIVERY_DAYS[paymentMethod],
  };
}

// Coupon discount that applies to a payment method (a coupon can be UPI-only or COD-only)
export const couponFor = (coupon, method) =>
  coupon && (coupon.paymentMethod === "any" || coupon.paymentMethod === method) ? coupon.discount : 0;

// "3–5 days"
export const deliveryDays = (method) => `${DELIVERY_DAYS[method].minDays}–${DELIVERY_DAYS[method].maxDays} days`;

// "8 Nov – 10 Nov" counted from a start date (default: today)
export function deliveryWindow({ minDays, maxDays }, from = new Date()) {
  const fmt = (n) => {
    const d = new Date(from);
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  };
  return `${fmt(minDays)} – ${fmt(maxDays)}`;
}
