// Home page: a gift box that opens as you scroll to it, revealing the prepaid
// (UPI) offer — % off on all products + free surprise gift. Only shown while
// the campaign is switched on in server/.env (CAMPAIGN_ENABLED=true).
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useStoreConfig } from "../storeConfig";
import "../Style/OfferGiftBox.css";

gsap.registerPlugin(ScrollTrigger);

const SPARKS = Array.from({ length: 10 }, (_, i) => i);

export default function OfferGiftBox() {
  const { campaign } = useStoreConfig();
  // Reduced motion: no animation, the offer is shown already open.
  const [reduceMotion] = useState(() => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  const [opened, setOpened] = useState(reduceMotion);
  const root = useRef(null);
  const timeline = useRef(null);

  const show = Boolean(campaign && (campaign.gift || campaign.percent > 0));

  useLayoutEffect(() => {
    if (!show || reduceMotion || !root.current) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        paused: true,
        onComplete: () => setOpened(true),
      });
      tl.to(".ogb-box", { rotation: -4, duration: 0.08, yoyo: true, repeat: 5, ease: "power1.inOut" })
        .to(".ogb-box", { rotation: 0, duration: 0.08 })
        .to(".ogb-lid", { y: -120, rotation: -22, x: -40, duration: 0.55, ease: "back.out(1.6)" })
        .fromTo(
          ".ogb-spark",
          { scale: 0, opacity: 1, x: 0, y: 0 },
          {
            scale: 1,
            opacity: 0,
            x: (i) => Math.cos((i / SPARKS.length) * Math.PI * 2) * 170,
            y: (i) => Math.sin((i / SPARKS.length) * Math.PI * 2) * 130 - 70,
            duration: 0.8,
            ease: "power2.out",
            stagger: 0.02,
          },
          "<",
        )
        .fromTo(".ogb-card", { y: 80, opacity: 0, scale: 0.7 }, { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.4)" }, "<0.1")
        .fromTo(".ogb-perk", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.12 }, "-=0.2");
      timeline.current = tl;

      ScrollTrigger.create({
        trigger: root.current,
        start: "top 55%",
        once: true,
        onEnter: () => tl.play(),
      });
    }, root);

    return () => ctx.revert();
  }, [show, reduceMotion]);

  if (!show) return null;

  const open = () => timeline.current && !timeline.current.isActive() && timeline.current.play();

  return (
    <section className={`ogb ${opened ? "is-open" : ""}`} ref={root} aria-label="UPI offer">
      <p className="ogb-eyebrow">● SOMETHING&apos;S GLOWING FOR YOU</p>
      <h2 className="ogb-title">
        {campaign.percent > 0 ? (
          <>
            {campaign.percent}% OFF <span>EVERYTHING.</span>
          </>
        ) : (
          <>
            A GIFT <span>IN EVERY BOX.</span>
          </>
        )}
      </h2>

      <div className="ogb-stage">
        <button type="button" className="ogb-box" onClick={open} aria-label="Open the gift box">
          <span className="ogb-lid">
            <span className="ogb-bow" />
          </span>
          <span className="ogb-body" />
          {SPARKS.map((i) => (
            <span key={i} className="ogb-spark" />
          ))}
        </button>

        <div className="ogb-card">
          <span className="ogb-card-tag">ONLY ON UPI PAYMENTS</span>
          <strong className="ogb-card-head">🎁 OFFER UNLOCKED</strong>
          <ul>
            {campaign.percent > 0 && (
              <li className="ogb-perk">
                <b>FLAT {campaign.percent}% OFF</b> on all products
              </li>
            )}
            {campaign.gift && (
              <li className="ogb-perk">
                <b>FREE surprise gift</b> packed in your parcel
              </li>
            )}
            <li className="ogb-perk">
              <b>Faster delivery</b> on every UPI order
            </li>
          </ul>
          <Link to="/products" className="ogb-cta">
            SHOP THE OFFER <ArrowUpRight size={18} />
          </Link>
          <small>
            Applied automatically when you pay by UPI. Not on Cash on Delivery.
            {campaign.endsAt && ` Ends ${new Date(`${campaign.endsAt}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.`}
          </small>
        </div>
      </div>

      {!opened && <p className="ogb-hint">Scroll or tap the box to open</p>}
    </section>
  );
}
