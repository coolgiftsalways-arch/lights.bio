import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, X, Phone, Mail, MapPin, Download, Users, IndianRupee, UserPlus, Repeat } from "lucide-react";
import { adminDownload, adminFetch, formatDate } from "./api";
import { formatPrice } from "../cart";
import StatusBadge from "./StatusBadge";
import Portal from "./Portal";

const FILTERS = [
  { key: "", label: "All" },
  { key: "new", label: "New (30 days)" },
  { key: "returning", label: "Returning" },
];
const SORTS = [
  { key: "recent", label: "Last order" },
  { key: "newest", label: "Newest customers" },
  { key: "highest-spend", label: "Highest spend" },
  { key: "most-orders", label: "Most orders" },
];
const TONE = { New: "lime", Returning: "blue", Active: "muted" };

const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

export default function Customers() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [openPhone, setOpenPhone] = useState("");
  const [exporting, setExporting] = useState(false);

  const query = useCallback(() => {
    const qs = new URLSearchParams({ sort });
    if (status) qs.set("status", status);
    if (q.trim()) qs.set("q", q.trim());
    return qs;
  }, [q, status, sort]);

  useEffect(() => {
    const t = setTimeout(() => {
      const qs = query();
      qs.set("page", page);
      adminFetch(`/customers?${qs}`)
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [query, page]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await adminDownload(`/customers/export?${query()}`, "lightsbio-customers.csv");
    } catch (e) {
      alert(e.message);
    } finally {
      setExporting(false);
    }
  };

  const summary = data?.summary || { customers: 0, spent: 0, orders: 0, newCustomers: 0, returning: 0 };
  const cards = [
    { label: "Total customers", value: summary.customers, note: "Everyone who has ordered", icon: Users },
    { label: "Total spent", value: formatPrice(summary.spent), note: `${summary.orders} orders (not cancelled)`, icon: IndianRupee },
    { label: "New customers", value: summary.newCustomers, note: "First order in the last 30 days", icon: UserPlus },
    { label: "Returning", value: summary.returning, note: "Ordered 2 or more times", icon: Repeat },
  ];

  return (
    <div className="adm-page">
      <header className="adm-page__head">
        <div>
          <p className="adm-eyebrow">lights.bio / people</p>
          <h1>Customers</h1>
          <p className="adm-muted">Everyone who has placed an order, grouped by mobile number.</p>
        </div>
        <button className="abtn abtn--ghost" onClick={exportCsv} disabled={exporting || !data?.total}>
          <Download size={16} /> {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </header>

      <div className="stat-grid">
        {cards.map(({ label, value, note, icon: Icon }) => (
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
            <input
              placeholder="Name, mobile, email or city"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <select
            className="adm-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort customers"
          >
            {SORTS.map((s) => <option key={s.key} value={s.key}>Sort: {s.label}</option>)}
          </select>
        </div>
        <div className="tabs">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`tab ${status === f.key ? "tab--active" : ""}`}
              onClick={() => {
                setStatus(f.key);
                setPage(1);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error ? (
          <p className="adm-error">{error}</p>
        ) : !data ? (
          <div className="adm-loading">Loading customers…</div>
        ) : data.items.length === 0 ? (
          <p className="adm-muted empty-note">No customers yet — they appear here after their first order.</p>
        ) : (
          <>
            {/* phones: cards */}
            <ul className="ocards">
              {data.items.map((c) => (
                <li key={c.phone}>
                  <button className="ocard" onClick={() => setOpenPhone(c.phone)}>
                    <div className="ocard__row">
                      <span className="ocard__name">{c.name}</span>
                      <strong className="ocard__amount">{formatPrice(c.spent)}</strong>
                    </div>
                    <div className="ocard__row">
                      <span className="ocard__id">+91 {c.phone} · {c.orders} order{c.orders === 1 ? "" : "s"}</span>
                      <span className={`badge badge--${TONE[c.status]}`}>{c.status}</span>
                    </div>
                    <div className="ocard__meta">{c.city}, {c.state} · last order {formatDate(c.lastOrderAt)}</div>
                  </button>
                </li>
              ))}
            </ul>

            <div className="table-wrap desktop-only">
              <table className="atable atable--click">
                <thead>
                  <tr>
                    <th>Customer</th><th>Mobile</th><th>Location</th><th className="num">Orders</th>
                    <th className="num">Spent</th><th>Last order</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((c) => (
                    <tr key={c.phone} onClick={() => setOpenPhone(c.phone)}>
                      <td>
                        <div className="cust-cell">
                          <span className="avatar">{initials(c.name)}</span>
                          <span>
                            <div className="cell-main">{c.name}</div>
                            <div className="cell-sub">{c.email}</div>
                          </span>
                        </div>
                      </td>
                      <td className="mono">+91 {c.phone}</td>
                      <td>
                        <div className="cell-main">{c.city}</div>
                        <div className="cell-sub">{c.state}</div>
                      </td>
                      <td className="num">{c.orders}</td>
                      <td className="num">{formatPrice(c.spent)}</td>
                      <td className="adm-muted">{formatDate(c.lastOrderAt)}</td>
                      <td><span className={`badge badge--${TONE[c.status]}`}>{c.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {data && data.pages > 1 && (
          <div className="pager">
            <button className="abtn abtn--ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="adm-muted">Page {data.page} of {data.pages}</span>
            <button className="abtn abtn--ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>

      {openPhone && <CustomerDrawer phone={openPhone} onClose={() => setOpenPhone("")} />}
    </div>
  );
}

function CustomerDrawer({ phone, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminFetch(`/customers/${phone}`).then(setData).catch((e) => setError(e.message));
  }, [phone]);

  const c = data?.customer;
  const a = c?.address || {};

  return (
    <Portal>
      <div className="drawer" onClick={onClose}>
        <aside className="drawer__panel" onClick={(e) => e.stopPropagation()}>
          <button className="drawer__close" onClick={onClose} aria-label="Close"><X size={20} /></button>
          {error && <p className="adm-error">{error}</p>}
          {!data && !error && <div className="adm-loading">Loading…</div>}
          {c && (
            <>
              <div className="cust-head">
                <span className="avatar avatar--lg">{initials(c.name)}</span>
                <div>
                  <h2 className="drawer__title cust-head__name">{c.name}</h2>
                  <p className="adm-muted">Customer since {formatDate(c.firstOrderAt)}</p>
                </div>
              </div>

              <div className="cust-stats">
                <div><strong>{c.orders}</strong><span>Orders</span></div>
                <div><strong>{formatPrice(c.spent)}</strong><span>Total spent</span></div>
                <div><strong>{c.orders ? formatPrice(Math.round(c.spent / c.orders)) : "—"}</strong><span>Avg. order</span></div>
              </div>

              <div className="drawer__section">
                <h3>Contact</h3>
                <p className="contact"><Phone size={15} /> <a href={`tel:+91${c.phone}`}>+91 {c.phone}</a></p>
                <p className="contact"><Mail size={15} /> <a href={`mailto:${c.email}`}>{c.email}</a></p>
                <p className="contact contact--top">
                  <MapPin size={15} />
                  <span>
                    {[a.line1, a.line2, a.landmark].filter(Boolean).join(", ")}
                    <br />
                    {a.city}, {a.state} – {a.pincode}
                  </span>
                </p>
              </div>

              <div className="drawer__section">
                <h3>Orders ({data.orders.length})</h3>
                <ul className="quick-list">
                  {data.orders.map((o) => (
                    <li key={o._id}>
                      <Link to={`/admin/orders?open=${o._id}`} onClick={onClose}>
                        <span className="quick-list__main">
                          <strong>
                            <span className="mono">#{o._id.slice(-6).toUpperCase()}</span> ·{" "}
                            {o.items.reduce((n, i) => n + i.quantity, 0)} item(s)
                          </strong>
                          <small>
                            {formatDate(o.placedAt || o.createdAt)} · {o.paymentMethod === "cod" ? "COD" : "UPI"}
                            {o.coupon?.code ? ` · ${o.coupon.code}` : ""} · <StatusBadge status={o.status} />
                          </small>
                        </span>
                        <b>{formatPrice(o.amount)}</b>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </aside>
      </div>
    </Portal>
  );
}
