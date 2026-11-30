import { useCallback, useEffect, useState } from "react";
import { Plus, Search, X, Pencil, Trash2, Pause, Play, TicketPercent, CheckCircle2, BarChart3, Copy } from "lucide-react";
import { adminFetch } from "./api";
import { formatPrice } from "../cart";
import Portal from "./Portal";

// Money is stored in paise; this page shows and edits it in rupees.
const toRs = (paise) => (paise ? String(paise / 100) : "");
const toPaise = (rs) => (rs === "" || rs === null ? 0 : Math.round(Number(rs) * 100));
const dayInput = (d) => (d ? new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "");
const dayLabel = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const EMPTY = {
  code: "", description: "", type: "percent", value: "", maxDiscount: "", minOrder: "",
  paymentMethod: "any", startsAt: "", expiresAt: "", usageLimit: "", perCustomerLimit: "1", active: true,
};

const METHOD_LABEL = { any: "UPI + COD", upi: "UPI only", cod: "COD only" };

function couponState(c) {
  const now = new Date();
  if (!c.active) return { label: "Paused", tone: "amber" };
  if (c.expiresAt && new Date(c.expiresAt) < now) return { label: "Expired", tone: "red" };
  if (c.startsAt && new Date(c.startsAt) > now) return { label: "Scheduled", tone: "blue" };
  if (c.usageLimit > 0 && c.usedCount >= c.usageLimit) return { label: "Used up", tone: "muted" };
  return { label: "Active", tone: "green" };
}

const discountText = (c) =>
  [
    c.type === "percent" ? `${c.value}% off` : `${formatPrice(c.value)} off`,
    c.type === "percent" && c.maxDiscount > 0 ? `max ${formatPrice(c.maxDiscount)}` : "",
    c.minOrder > 0 ? `min order ${formatPrice(c.minOrder)}` : "",
  ].filter(Boolean).join(" · ");

export default function Coupons() {
  const [coupons, setCoupons] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null); // coupon object, or EMPTY for a new one

  const load = useCallback(() => {
    adminFetch("/coupons").then(setCoupons).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const toggle = async (c) => {
    await adminFetch(`/coupons/${c._id}`, { method: "PATCH", body: { active: !c.active } }).catch((e) => alert(e.message));
    load();
  };
  const remove = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}? Past orders keep their discount.`)) return;
    await adminFetch(`/coupons/${c._id}`, { method: "DELETE" }).catch((e) => alert(e.message));
    load();
  };
  const copy = (code) => navigator.clipboard?.writeText(code).catch(() => {});

  const list = (coupons || []).filter((c) => !q.trim() || c.code.includes(q.trim().toUpperCase()));
  const activeCount = (coupons || []).filter((c) => couponState(c).label === "Active").length;
  const used = (coupons || []).reduce((n, c) => n + (c.usedCount || 0), 0);

  return (
    <div className="adm-page">
      <header className="adm-page__head">
        <div>
          <p className="adm-eyebrow">lights.bio / promotions</p>
          <h1>Coupons</h1>
          <p className="adm-muted">Discount codes customers can type at checkout.</p>
        </div>
        <button className="abtn abtn--primary" onClick={() => setEditing(EMPTY)}>
          <Plus size={17} /> Add coupon
        </button>
      </header>

      <div className="stat-grid stat-grid--3">
        {[
          { label: "Total coupons", value: coupons?.length ?? "—", note: "All codes", icon: TicketPercent },
          { label: "Active now", value: activeCount, note: "Usable at checkout", icon: CheckCircle2 },
          { label: "Times used", value: used, note: "Across all orders", icon: BarChart3 },
        ].map(({ label, value, note, icon: Icon }) => (
          <div key={label} className="stat">
            <span className="stat__top">
              <span className="stat__label">{label}</span>
              <span className="stat__icon"><Icon size={18} /></span>
            </span>
            <strong className="stat__value">{value}</strong>
            <span className="stat__note">{note}</span>
          </div>
        ))}
      </div>

      <section className="panel">
        <div className="toolbar">
          <label className="adm-search">
            <Search size={16} />
            <input placeholder="Search coupon code…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>

        {error ? (
          <p className="adm-error">{error}</p>
        ) : !coupons ? (
          <div className="adm-loading">Loading coupons…</div>
        ) : list.length === 0 ? (
          <p className="adm-muted empty-note">
            {coupons.length ? "No coupon matches." : "No coupons yet — click “Add coupon” to create your first code."}
          </p>
        ) : (
          <div className="coupon-list">
            {list.map((c) => {
              const st = couponState(c);
              return (
                <article key={c._id} className={`coupon ${st.label !== "Active" ? "coupon--off" : ""}`}>
                  <div className="coupon__ticket">
                    <button className="coupon__code mono" onClick={() => copy(c.code)} title="Copy code">
                      {c.code} <Copy size={13} />
                    </button>
                    <span className="coupon__value">{c.type === "percent" ? `${c.value}%` : formatPrice(c.value)}</span>
                    <small>OFF</small>
                  </div>
                  <div className="coupon__body">
                    <div className="coupon__row">
                      <span className={`badge badge--${st.tone}`}><span className="badge__dot" />{st.label}</span>
                      <span className="badge badge--muted">{METHOD_LABEL[c.paymentMethod]}</span>
                    </div>
                    {c.description && <p className="coupon__desc">{c.description}</p>}
                    <p className="adm-muted">{discountText(c)}</p>
                    <p className="adm-muted">
                      Used {c.usedCount}
                      {c.usageLimit > 0 ? ` / ${c.usageLimit}` : ""} times
                      {c.perCustomerLimit > 0 ? ` · ${c.perCustomerLimit} per customer` : ""}
                      {" · "}
                      {c.startsAt ? dayLabel(c.startsAt) : "Now"} → {c.expiresAt ? dayLabel(c.expiresAt) : "no end date"}
                    </p>
                  </div>
                  <div className="coupon__actions">
                    <button className="icon-btn icon-btn--plain" onClick={() => toggle(c)} title={c.active ? "Pause" : "Resume"} aria-label={c.active ? "Pause coupon" : "Resume coupon"}>
                      {c.active ? <Pause size={16} /> : <Play size={16} />}
                    </button>
                    <button className="icon-btn icon-btn--plain" onClick={() => setEditing(c)} title="Edit" aria-label="Edit coupon">
                      <Pencil size={16} />
                    </button>
                    <button className="icon-btn" onClick={() => remove(c)} title="Delete" aria-label="Delete coupon">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {editing && (
        <CouponEditor
          coupon={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function CouponEditor({ coupon, onClose, onSaved }) {
  const isNew = !coupon._id;
  const [form, setForm] = useState(() =>
    isNew
      ? EMPTY
      : {
          ...coupon,
          value: coupon.type === "flat" ? toRs(coupon.value) : String(coupon.value),
          maxDiscount: toRs(coupon.maxDiscount),
          minOrder: toRs(coupon.minOrder),
          usageLimit: coupon.usageLimit ? String(coupon.usageLimit) : "",
          perCustomerLimit: coupon.perCustomerLimit ? String(coupon.perCustomerLimit) : "",
          startsAt: dayInput(coupon.startsAt),
          expiresAt: dayInput(coupon.expiresAt),
        }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: key === "code" ? value.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 20) : value }));
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    const value = form.type === "flat" ? toPaise(form.value) : Math.round(Number(form.value));
    if (form.code.length < 3) return setError("The code needs 3–20 letters or numbers.");
    if (!Number.isFinite(value) || value < 1) return setError("Enter the discount amount.");
    if (form.type === "percent" && value > 100) return setError("A percentage discount can't be more than 100%.");

    const body = {
      code: form.code,
      description: form.description,
      type: form.type,
      value,
      maxDiscount: form.type === "percent" ? toPaise(form.maxDiscount) : 0,
      minOrder: toPaise(form.minOrder),
      paymentMethod: form.paymentMethod,
      // dates are whole days in India time: starts at 00:00, ends at 23:59
      startsAt: form.startsAt ? `${form.startsAt}T00:00:00+05:30` : null,
      expiresAt: form.expiresAt ? `${form.expiresAt}T23:59:59+05:30` : null,
      usageLimit: form.usageLimit === "" ? 0 : Number(form.usageLimit),
      perCustomerLimit: form.perCustomerLimit === "" ? 0 : Number(form.perCustomerLimit),
      active: form.active,
    };

    setSaving(true);
    try {
      await adminFetch(isNew ? "/coupons" : `/coupons/${coupon._id}`, { method: isNew ? "POST" : "PATCH", body });
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div className="modal" onClick={onClose}>
        <form className="modal__card" onClick={(e) => e.stopPropagation()} onSubmit={save}>
          <div className="modal__head">
            <h2>{isNew ? "Add coupon" : `Edit ${coupon.code}`}</h2>
            <button type="button" className="drawer__close" onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>

          <div className="adm-row">
            <label className="adm-field">
              <span>Code</span>
              <input value={form.code} onChange={set("code")} placeholder="e.g. GLOW10" required className="mono" />
            </label>
            <label className="adm-field">
              <span>Works with</span>
              <select value={form.paymentMethod} onChange={set("paymentMethod")}>
                <option value="any">UPI and COD</option>
                <option value="upi">UPI only</option>
                <option value="cod">Cash on Delivery only</option>
              </select>
            </label>
          </div>

          <label className="adm-field">
            <span>Description (optional, shown to the customer)</span>
            <input value={form.description} onChange={set("description")} maxLength={120} placeholder="e.g. Diwali special" />
          </label>

          <div className="seg" role="radiogroup" aria-label="Discount type">
            {[
              ["percent", "% off"],
              ["flat", "₹ off"],
            ].map(([key, label]) => (
              <button
                type="button"
                key={key}
                role="radio"
                aria-checked={form.type === key}
                className={`seg__btn ${form.type === key ? "seg__btn--on" : ""}`}
                onClick={() => setForm((f) => ({ ...f, type: key }))}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="adm-row">
            <label className="adm-field">
              <span>{form.type === "percent" ? "Discount (%)" : "Discount (₹)"}</span>
              <input type="number" min="1" max={form.type === "percent" ? 100 : undefined} step={form.type === "percent" ? 1 : 0.01} value={form.value} onChange={set("value")} required />
            </label>
            {form.type === "percent" ? (
              <label className="adm-field">
                <span>Max discount (₹, optional)</span>
                <input type="number" min="0" step="1" value={form.maxDiscount} onChange={set("maxDiscount")} placeholder="No cap" />
              </label>
            ) : (
              <label className="adm-field">
                <span>Minimum order (₹, optional)</span>
                <input type="number" min="0" step="1" value={form.minOrder} onChange={set("minOrder")} placeholder="Any amount" />
              </label>
            )}
          </div>

          {form.type === "percent" && (
            <label className="adm-field">
              <span>Minimum order (₹, optional)</span>
              <input type="number" min="0" step="1" value={form.minOrder} onChange={set("minOrder")} placeholder="Any amount" />
            </label>
          )}

          <div className="adm-row">
            <label className="adm-field">
              <span>Starts (optional)</span>
              <input type="date" value={form.startsAt} onChange={set("startsAt")} />
            </label>
            <label className="adm-field">
              <span>Ends (optional)</span>
              <input type="date" value={form.expiresAt} onChange={set("expiresAt")} />
            </label>
          </div>

          <div className="adm-row">
            <label className="adm-field">
              <span>Total uses (optional)</span>
              <input type="number" min="0" step="1" value={form.usageLimit} onChange={set("usageLimit")} placeholder="Unlimited" />
            </label>
            <label className="adm-field">
              <span>Uses per customer</span>
              <input type="number" min="0" step="1" value={form.perCustomerLimit} onChange={set("perCustomerLimit")} placeholder="Unlimited" />
            </label>
          </div>

          <label className="adm-switch">
            <input type="checkbox" checked={form.active} onChange={set("active")} />
            <span className="adm-switch__track" />
            Active (customers can use it)
          </label>

          <p className="adm-muted coupon-hint">
            Coupons come off first; the UPI offer % is then applied to what is left.
          </p>

          {error && <p className="adm-error">{error}</p>}

          <div className="modal__foot">
            <button type="button" className="abtn abtn--ghost" onClick={onClose}>Cancel</button>
            <button className="abtn abtn--primary" disabled={saving}>{saving ? "Saving…" : isNew ? "Create coupon" : "Save changes"}</button>
          </div>
        </form>
      </div>
    </Portal>
  );
}
