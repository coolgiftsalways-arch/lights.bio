// Pricing & delivery rules by payment method (for display).
// The server (server/config/pricing.js) uses the same rules and is what actually charges.
// The UPI discount % comes from the server (useStoreConfig) — pass it in.
export const DELIVERY_DAYS = {
  upi: { minDays: 3, maxDays: 5 },
  cod: { minDays: 7, maxDays: 10 },
};

// amounts in paise
export function priceOrder(subtotal, paymentMethod, upiPercent = 10) {
  const discountPercent = paymentMethod === "upi" ? upiPercent : 0;
  let discount = Math.round((subtotal * discountPercent) / 100 / 100) * 100;
  discount = Math.max(0, Math.min(discount, subtotal - 100));
  return { subtotal, discount, discountPercent, total: subtotal - discount, delivery: DELIVERY_DAYS[paymentMethod] };
}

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
