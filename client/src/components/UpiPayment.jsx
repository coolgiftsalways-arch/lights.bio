import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { API, formatPrice } from "../cart";

// "paid" = UPI order paid, "confirmed" = COD advance paid
const DONE = ["paid", "confirmed"];

// Shows a QR of the fixed-amount Razorpay payment link + a "Pay with Razorpay" button,
// and waits for the payment.
export default function UpiPayment({ order, onCancel }) {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  // Ask the server every 4 seconds whether the payment came through
  useEffect(() => {
    let stopped = false;
    const check = async () => {
      try {
        const res = await fetch(`${API}/orders/${order.orderId}/status`);
        const data = await res.json();
        if (!stopped && DONE.includes(data.status)) navigate(`/order-success?order=${order.orderId}`);
      } catch {
        /* try again next tick */
      }
    };
    const id = setInterval(check, 4000);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [order.orderId, navigate]);

  const checkNow = async () => {
    setChecking(true);
    try {
      const res = await fetch(`${API}/orders/${order.orderId}/status`);
      const data = await res.json();
      if (DONE.includes(data.status)) navigate(`/order-success?order=${order.orderId}`);
    } finally {
      setChecking(false);
    }
  };

  // UPI pays the whole order; COD pays only the advance now
  const isCodAdvance = order.paymentMethod === "cod";
  const payNow = order.payNow ?? order.amount;

  return (
    <div className="co upi">
      <h2>Pay {formatPrice(payNow)}</h2>

      {isCodAdvance && (
        <div className="co-upi-offer co-upi-offer--active upi__offer">
          <strong>💵 Confirm your Cash on Delivery order</strong>
          <ul>
            <li>
              Pay <b>{formatPrice(payNow)}</b> now by UPI
            </li>
            <li>
              Pay the remaining <b>{formatPrice(order.payOnDelivery)}</b> in cash on delivery
            </li>
            {order.discount > 0 && (
              <li>
                <b>{order.discountPercent}% COD discount</b> applied — you save {formatPrice(order.discount)}
              </li>
            )}
          </ul>
          <small>Your order is confirmed as soon as this payment comes through (within 1 hour).</small>
        </div>
      )}

      {!isCodAdvance && (order.discount > 0 || order.freeGift) && (
        <div className="co-upi-offer co-upi-offer--active upi__offer">
          <strong>🎉 Your UPI offer is applied</strong>
          <ul>
            {order.discount > 0 && (
              <li>
                <b>{order.discountPercent ? `${order.discountPercent}% OFF` : "UPI discount"}</b> — you save {formatPrice(order.discount)}
                {order.subtotal ? <> (<s>{formatPrice(order.subtotal)}</s> → {formatPrice(order.amount)})</> : null}
              </li>
            )}
            {order.freeGift && <li>🎁 <b>FREE surprise gift</b> packed in your parcel</li>}
          </ul>
          <small>Complete the UPI payment within 1 hour to keep the offer.</small>
        </div>
      )}

      <p className="upi__hint">Scan with your phone camera to open the payment page, then pay with any UPI app.</p>

      <div className="upi__qrbox">
        <QRCodeSVG value={order.paymentUrl} size={240} level="M" marginSize={2} />
        <span className="upi__amount">{formatPrice(payNow)}</span>
      </div>

      <div className="upi__or"><span>or</span></div>

      <a className="co-submit upi__btn" href={order.paymentUrl}>
        Pay {formatPrice(payNow)} with Razorpay
      </a>

      <p className="upi__status">
        <span className="upi__dot" /> Waiting for payment… this page updates automatically.
      </p>

      <div className="upi__links">
        <button type="button" onClick={checkNow} disabled={checking}>
          {checking ? "Checking…" : "I've paid — check now"}
        </button>
        <button type="button" onClick={onCancel}>← Change details</button>
      </div>
    </div>
  );
}