// "GET 50% OFF" popup shown once per visit when the site opens on the homepage,
// while the UPI offer campaign is on (server/.env → CAMPAIGN_ENABLED=true).
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useStoreConfig } from "../storeConfig";
import "../Style/OfferPopup.css";

const SEEN_KEY = "upi-offer-popup-seen";

export default function OfferPopup() {
  const { campaign } = useStoreConfig();
  const [visible, setVisible] = useState(false);
  const location = useLocation();
  const initialPath = useRef(location.pathname);

  useEffect(() => {
    // Only when the website first opens on the homepage, once per browser session.
    if (initialPath.current !== "/" || !campaign || !(campaign.percent > 0 || campaign.gift)) return undefined;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return undefined;
    } catch {
      /* storage blocked — just show it */
    }
    const timer = setTimeout(() => setVisible(true), 900);
    return () => clearTimeout(timer);
  }, [campaign]);

  const close = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (!visible) return undefined;
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="lb-offer-overlay" onClick={close}>
      <div
        className="lb-offer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lb-offer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="lb-offer__close" onClick={close} aria-label="Close offer">×</button>

        <p className="lb-offer__brand">
          lights<span>.</span>bio
        </p>

        <div className="lb-offer__glow" aria-hidden="true">🌸</div>

        <p className="lb-offer__get">GET</p>
        <h2 id="lb-offer-title" className="lb-offer__title">
          {campaign.percent > 0 ? (
            <>
              <span>{campaign.percent}%</span> OFF
            </>
          ) : (
            <>
              <span>FREE</span> GIFT
            </>
          )}
        </h2>
        <p className="lb-offer__desc">
          {campaign.percent > 0 ? (
            <>
              on <strong>all products</strong> when you pay with <strong>UPI</strong>.
            </>
          ) : (
            <>
              with every <strong>UPI</strong> order.
            </>
          )}
        </p>

        <div className="lb-offer__perks">
          <div>
            <span className="lb-offer__icon lb-offer__icon--upi">UPI<i>▶</i></span>
            <p>Only on UPI payments</p>
          </div>
          {campaign.gift && (
            <div>
              <span className="lb-offer__icon">🎁</span>
              <p>Free surprise gift</p>
            </div>
          )}
          <div>
            <span className="lb-offer__icon">⚡</span>
            <p>Faster delivery</p>
          </div>
        </div>

        <Link to="/products" className="lb-offer__cta" onClick={close}>
          Shop now
        </Link>
        <small className="lb-offer__note">Not valid on Cash on Delivery. Applied automatically at checkout.</small>
      </div>
    </div>
  );
}
