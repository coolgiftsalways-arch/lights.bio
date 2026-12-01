import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Truck, BadgePercent, ShoppingBag, ChevronDown, Gift, TicketPercent } from "lucide-react";
import CheckoutForm from "../components/CheckoutForm";
import { getCart, cartTotal, formatPrice, imageUrl } from "../cart";
import { priceOrder, couponFor, deliveryDays, deliveryWindow } from "../pricing";
import { useStoreConfig, upiPercentOf, percentFor, codAdvanceOf } from "../storeConfig";
import SavingsCelebration from "../components/SavingsCelebration";
import "../Style/Products.css";
import "../Style/Cart.css";

export default function Checkout() {
  const { state } = useLocation();
  const [chosenPayment, setChosenPayment] = useState("upi"); // "upi" | "cod"
  const storeConfig = useStoreConfig();
  const upiPercent = upiPercentOf(storeConfig);
  const codEnabled = storeConfig.payment?.cod?.enabled !== false;
  const campaign = storeConfig.campaign;
  // UPI-only store (COD_ENABLED=false on the server): always UPI
  const payment = codEnabled ? chosenPayment : "upi";
  const [celebration, setCelebration] = useState(0); // bump to replay the "you saved" confetti
  const celebrated = useRef(false);
  const [coupon, setCoupon] = useState(null); // { code, description, paymentMethod, discount }
  const [showSummary, setShowSummary] = useState(false); // phones: summary collapsed at the top

  // Accept both cart items ({ productId, image }) and full products from "Buy Now" ({ _id, images })
  const items = (state?.items ?? getCart()).map((i) => ({
    productId: i.productId || i._id || i.id,
    name: i.name,
    price: i.price,
    image: i.image || i.images?.[0] || "",
    quantity: Number(i.quantity) || 1,
  }));

  const subtotal = cartTotal(items);
  const upiSaving = priceOrder(subtotal, "upi", upiPercent).discount;

  // UPI is pre-selected, so celebrate its saving once when the page opens (after the offer % loads).
  useEffect(() => {
    if (celebrated.current || upiSaving <= 0 || !storeConfig.loaded) return undefined;
    const timer = setTimeout(() => {
      celebrated.current = true;
      setCelebration((n) => n + 1);
    }, 700);
    return () => clearTimeout(timer);
  }, [upiSaving, storeConfig.loaded]);

  const setPayment = (method) => {
    setChosenPayment(method);
    if (method === "upi" && payment !== "upi" && upiSaving > 0) setCelebration((n) => n + 1);
  };

  if (items.length === 0) return <Navigate to="/cart" replace />;

  const price = priceOrder(subtotal, payment, percentFor(storeConfig, payment), couponFor(coupon, payment), codAdvanceOf(storeConfig));
  const discountLabel = `${payment === "cod" ? "COD" : "UPI"} discount (${price.discountPercent}%)`;
  // COD with an advance: pay a little now, the rest in cash
  const codSplit = payment === "cod" && price.advance > 0 && (
    <div className="summary__split">
      <div>
        <span>Pay now (to confirm your order)</span>
        <strong>{formatPrice(price.advance)}</strong>
      </div>
      <div>
        <span>Pay in cash on delivery</span>
        <strong>{formatPrice(price.payOnDelivery)}</strong>
      </div>
    </div>
  );
  const couponRow = price.couponDiscount > 0 && (
    <div className="summary__row summary__row--discount">
      <span><TicketPercent size={15} /> Coupon {coupon.code}</span>
      <span>−{formatPrice(price.couponDiscount)}</span>
    </div>
  );
  const count = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <section className="cartpage">
      <div className="cartpage__inner">
        <h1 className="cartpage__title">Checkout</h1>

        <div className="cartpage__layout cartpage__layout--checkout">
          {/* Phones: compact summary bar at the top (tap to expand) */}
          <div className={`msum ${showSummary ? "msum--open" : ""}`}>
            <button type="button" className="msum__bar" onClick={() => setShowSummary(!showSummary)} aria-expanded={showSummary}>
              <ShoppingBag size={18} />
              <span className="msum__label">
                {showSummary ? "Hide" : "Show"} order · {count} item{count === 1 ? "" : "s"}
                <ChevronDown size={16} className="msum__chev" />
              </span>
              <span className="msum__total">
                {price.discount > 0 && <s>{formatPrice(price.subtotal)}</s>}
                <strong>{formatPrice(price.total)}</strong>
              </span>
            </button>
            {showSummary && (
              <div className="msum__body">
                <ul className="summary__items">
                  {items.map((i) => (
                    <li key={i.productId}>
                      <img src={imageUrl(i.image)} alt="" />
                      <span>{i.name} × {i.quantity}</span>
                      <strong>{formatPrice(i.price * i.quantity)}</strong>
                    </li>
                  ))}
                </ul>
                {couponRow}
                {price.discount > 0 && (
                  <div className="summary__row summary__row--discount">
                    <span><BadgePercent size={15} /> {discountLabel}</span>
                    <span>−{formatPrice(price.discount)}</span>
                  </div>
                )}
              </div>
            )}
            <p className="msum__delivery">
              <Truck size={14} /> Delivery in {deliveryDays(payment)} · arrives {deliveryWindow(price.delivery)}
            </p>
          </div>

          <CheckoutForm items={items} payment={payment} onPaymentChange={setPayment} coupon={coupon} onCouponChange={setCoupon} />

          <aside className="summary">
            <h2>Your order</h2>
            <ul className="summary__items">
              {items.map((i) => (
                <li key={i.productId}>
                  <img src={imageUrl(i.image)} alt="" />
                  <span>{i.name} × {i.quantity}</span>
                  <strong>{formatPrice(i.price * i.quantity)}</strong>
                </li>
              ))}
            </ul>

            <div className="summary__row">
              <span>Subtotal</span>
              <span>{formatPrice(price.subtotal)}</span>
            </div>
            {couponRow}
            {price.discount > 0 && (
              <div className="summary__row summary__row--discount">
                <span><BadgePercent size={15} /> {discountLabel}</span>
                <span>−{formatPrice(price.discount)}</span>
              </div>
            )}
            {payment === "upi" && campaign?.gift && (
              <div className="summary__row summary__row--discount">
                <span><Gift size={15} /> Surprise gift</span>
                <span>FREE</span>
              </div>
            )}
            <div className="summary__row">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="summary__row summary__row--total">
              <span>Total</span>
              <span>{formatPrice(price.total)}</span>
            </div>
            {codSplit}

            <p className="summary__delivery">
              <Truck size={15} />
              <span>
                Delivery in <strong>{deliveryDays(payment)}</strong> · arrives {deliveryWindow(price.delivery)}
              </span>
            </p>
            {payment === "cod" && (
              <p className="summary__nudge">
                Pay by UPI to save {formatPrice(priceOrder(subtotal, "upi", upiPercent, couponFor(coupon, "upi")).discount)} ({upiPercent}% off)
                {campaign?.gift ? ", get a free surprise gift" : ""} and get it faster.
              </p>
            )}

            <Link to={state?.items ? "/products" : "/cart"} className="summary__link">
              ← {state?.items ? "Back to products" : "Back to cart"}
            </Link>
          </aside>
        </div>
      </div>

      {celebration > 0 && payment === "upi" && upiSaving > 0 && (
        <SavingsCelebration
          key={celebration}
          amount={formatPrice(upiSaving)}
          percent={upiPercent}
          gift={Boolean(campaign?.gift)}
          onDone={() => setCelebration(0)}
        />
      )}
    </section>
  );
}