import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "../Style/SavingsCelebration.css";

// Glowing petunia petals + a few leaves burst up from the bottom corners,
// then sway and drift down like they're falling from a glowing plant.
const PETAL_COLORS = [
  ["#f4f3e9", "#d6ff75"], // white petal, lime glow (like the glowing petunia)
  ["#e9ffb0", "#d6ff75"],
  ["#ffd1ea", "#ff8fc8"], // pink petunia
  ["#ffe3f1", "#ffb3d9"],
  ["#d8c8ff", "#b69cff"], // soft violet
];
const LEAF_COLORS = [
  ["#9be15d", "#d6ff75"],
  ["#6fbf3a", "#b8f560"],
];
const FADE_AT = 3800;
const FADE_MS = 900;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// A petunia petal: wide rounded tip, narrow base (base sits at 0,0, tip points up)
function drawPetal(ctx, size) {
  const w = size * 0.62;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-w, -size * 0.25, -w * 0.95, -size * 0.95, 0, -size);
  ctx.bezierCurveTo(w * 0.95, -size * 0.95, w, -size * 0.25, 0, 0);
  ctx.closePath();
}

// A leaf: pointed at both ends
function drawLeaf(ctx, size) {
  const w = size * 0.34;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-w, -size * 0.5, 0, -size);
  ctx.quadraticCurveTo(w, -size * 0.5, 0, 0);
  ctx.closePath();
}

function firePetals(canvas) {
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  const small = width < 600;
  const perSide = small ? 34 : 55;
  const power = Math.max(height, 600) / 27;
  const pieces = [];

  const launch = (x, direction) => {
    for (let i = 0; i < perSide; i += 1) {
      const leaf = Math.random() < 0.18;
      const [fill, glow] = (leaf ? LEAF_COLORS : PETAL_COLORS)[Math.floor(Math.random() * (leaf ? LEAF_COLORS : PETAL_COLORS).length)];
      pieces.push({
        x,
        y: height + 20,
        vx: direction * width * (0.1 + Math.random() * 0.75) * 0.015,
        vy: -power * (0.75 + Math.random() * 0.35),
        size: leaf ? 16 + Math.random() * 10 : 12 + Math.random() * 12,
        leaf,
        fill,
        glow,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.12,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.03 + Math.random() * 0.04,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 0.05 + Math.random() * 0.07,
        delay: Math.random() * 160,
      });
    }
  };
  launch(-10, 1);
  launch(width + 10, -1);

  // tiny glowing pollen sparks that twinkle where the petals start falling
  const sparks = Array.from({ length: small ? 18 : 30 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height * 0.6,
    r: 1 + Math.random() * 2,
    phase: Math.random() * Math.PI * 2,
    delay: 400 + Math.random() * 1400,
  }));

  const start = performance.now();
  let last = start;
  let frame;

  const tick = (now) => {
    const dt = Math.min((now - last) / 16.67, 3); // smooth on 60/120 Hz screens
    last = now;
    const elapsed = now - start;
    const fade = elapsed > FADE_AT ? Math.max(0, 1 - (elapsed - FADE_AT) / FADE_MS) : 1;
    ctx.clearRect(0, 0, width, height);

    // pollen sparks
    for (const s of sparks) {
      if (elapsed < s.delay) continue;
      const a = (0.4 + 0.6 * Math.abs(Math.sin(s.phase + elapsed / 260))) * fade;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.shadowColor = "#d6ff75";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#f4ffd6";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    let alive = 0;
    for (const p of pieces) {
      if (elapsed < p.delay) {
        alive += 1;
        continue;
      }
      // air drag, gravity, and a slow floaty fall (petals are light)
      p.vx *= Math.pow(0.985, dt);
      p.vy = p.vy * Math.pow(0.985, dt) + 0.26 * dt;
      p.vy = Math.min(p.vy, 2.2);
      p.sway += p.swaySpeed * dt;
      p.flip += p.flipSpeed * dt;
      p.x += (p.vx + Math.sin(p.sway) * 1.1) * dt;
      p.y += p.vy * dt;
      p.rotation += (p.spin + Math.cos(p.sway) * 0.015) * dt;
      if (p.y > height + 40) continue;
      alive += 1;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(p.flip)), 1); // petal turning in the air
      ctx.translate(0, p.size / 2);

      if (p.leaf) drawLeaf(ctx, p.size);
      else drawPetal(ctx, p.size);

      const grad = ctx.createLinearGradient(0, 0, 0, -p.size);
      grad.addColorStop(0, p.glow);
      grad.addColorStop(1, p.fill);
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = small ? 10 : 16; // the glow
      ctx.fillStyle = grad;
      ctx.fill();

      // a soft vein down the middle
      ctx.shadowBlur = 0;
      ctx.globalAlpha = fade * 0.35;
      ctx.strokeStyle = p.leaf ? "#2f5d18" : "#ffffff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.lineTo(0, -p.size * 0.8);
      ctx.stroke();
      ctx.restore();
    }

    if ((alive > 0 || elapsed < FADE_AT) && elapsed < FADE_AT + FADE_MS) frame = requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, width, height);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

// Five-petal glowing petunia for the message card
function Bloom() {
  return (
    <svg className="sc-bloom" viewBox="-50 -50 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="sc-petal" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 -6) scale(40)">
          <stop offset="0" stopColor="#d6ff75" />
          <stop offset="0.55" stopColor="#f4f3e9" />
          <stop offset="1" stopColor="#ffd1ea" />
        </radialGradient>
      </defs>
      {[0, 72, 144, 216, 288].map((deg, i) => (
        <path
          key={deg}
          className="sc-bloom__petal"
          style={{ "--r": `${deg}deg`, animationDelay: `${0.12 + i * 0.07}s` }}
          d="M0 0 C-22 -10 -21 -40 0 -42 C21 -40 22 -10 0 0Z"
          fill="url(#sc-petal)"
        />
      ))}
      <circle className="sc-bloom__heart" r="7" fill="#d6ff75" />
    </svg>
  );
}

/**
 * Checkout "you saved" moment: glowing petals and leaves drift down while a small
 * glowing card shows the saving. Never blocks the page; closes itself.
 * Remount it (change its `key`) to play it again.
 */
export default function SavingsCelebration({ amount, percent, gift = false, onDone }) {
  const canvasRef = useRef(null);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const stop = canvasRef.current && !reduced ? firePetals(canvasRef.current) : null;
    const timer = setTimeout(() => doneRef.current?.(), reduced ? 3200 : FADE_AT + FADE_MS + 100);
    return () => {
      stop?.();
      clearTimeout(timer);
    };
  }, []);

  return createPortal(
    <div className="sc-layer">
      <canvas ref={canvasRef} className="sc-confetti" aria-hidden="true" />
      <div className="sc-card-wrap">
        <div className="sc-card" role="status" aria-live="polite" style={{ "--sc-hold": `${FADE_AT - 600}ms` }}>
          <Bloom />
          <p className="sc-card__eyebrow">UPI OFFER UNLOCKED</p>
          <p className="sc-card__amount">
            You saved <span>{amount}</span>
          </p>
          <p className="sc-card__text">
            {percent}% off for paying by UPI{gift ? " + a free surprise gift 🎁" : ""}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
