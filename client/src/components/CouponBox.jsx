import { useState } from "react";
import { TicketPercent, X } from "lucide-react";
import { API, formatPrice } from "../cart";

// "Have a coupon?" box at checkout. Asks the server whether the code works for this cart.
// coupon: { code, description, paymentMethod, discount } | null
export default function CouponBox({ items, coupon, onChange, payment }) {
  const [open, setOpen] = useState(Boolean(coupon));
  const [code, setCode] = useState(coupon?.code || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const apply = async () => {
    const typed = code.trim().toUpperCase();
    if (!typed) return setError("Please enter a coupon code.");
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/orders/coupon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: typed, items: items.map(({ productId, quantity }) => ({ productId, quantity })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "This coupon code isn't valid.");
      onChange(data);
      setCode(data.code);
    } catch (err) {
      setError(err.message);
      onChange(null);
    } finally {
      setLoading(false);
    }
  };

  const remove = () => {
    onChange(null);
    setCode("");
    setError("");
  };

  if (coupon) {
    const wrongMethod = coupon.paymentMethod !== "any" && coupon.paymentMethod !== payment;
    return (
      <div className={`co-coupon co-coupon--applied ${wrongMethod ? "co-coupon--warn" : ""}`}>
        <TicketPercent size={20} />
        <span>
          <span>
            <strong>{coupon.code}</strong> applied — {formatPrice(coupon.discount)} off
          </span>
          {coupon.description && <small>{coupon.description}</small>}
          {wrongMethod && (
            <small className="co-coupon__warn">
              Only valid with {coupon.paymentMethod === "upi" ? "UPI" : "Cash on Delivery"} — switch payment method to use it.
            </small>
          )}
        </span>
        <button type="button" className="co-coupon__remove" onClick={remove} aria-label="Remove coupon">
          <X size={16} />
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" className="co-more" onClick={() => setOpen(true)}>
        <TicketPercent size={15} /> Have a coupon code?
      </button>
    );
  }

  return (
    <div className="co-coupon">
      <div className="co-coupon__row">
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase().replace(/\s+/g, "").slice(0, 20));
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply();
            }
          }}
          placeholder="Coupon code"
          aria-label="Coupon code"
          autoCapitalize="characters"
          autoComplete="off"
        />
        <button type="button" className="co-coupon__apply" onClick={apply} disabled={loading}>
          {loading ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && <small className="co-coupon__error">{error}</small>}
    </div>
  );
}
