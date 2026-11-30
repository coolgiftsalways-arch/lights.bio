import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Package,
  Wallet,
  ArrowRight,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Truck,
  PackageCheck,
  XCircle,
  Leaf,
} from "lucide-react";
import { adminFetch, formatDate } from "./api";
import { formatPrice, imageUrl } from "../cart";
import StatusBadge from "./StatusBadge";
import RevenueChart from "./RevenueChart";
import OrderCards from "./OrderCards";

const FULFILMENT = [
  { key: "paid", label: "Paid · to ship", icon: CheckCircle2, tone: "lime" },
  { key: "confirmed", label: "COD · to ship", icon: Clock, tone: "amber" },
  { key: "shipped", label: "Shipped", icon: Truck, tone: "blue" },
  { key: "delivered", label: "Delivered", icon: PackageCheck, tone: "green" },
  { key: "cancelled", label: "Cancelled", icon: XCircle, tone: "red" },
];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    adminFetch("/stats").then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="adm-error">{error}</p>;
  if (!stats) return <div className="adm-loading">Loading dashboard…</div>;

  const last14 = stats.days.reduce((s, d) => s + d.revenue, 0);
  const today = stats.today || { sales: 0, orders: 0 };
  const counts = stats.statusCounts || {};

  const cards = [
    { label: "Total revenue", value: formatPrice(stats.revenue), note: `${stats.paidOrders} paid orders`, icon: IndianRupee },
    {
      label: "Total orders",
      value: stats.totalOrders ?? stats.paidOrders,
      note: `${stats.toShip} waiting to be shipped`,
      icon: ShoppingBag,
      to: "/admin/orders",
    },
    {
      label: "Customers",
      value: stats.customerCount ?? 0,
      note: `${stats.subscriberCount} newsletter subscribers`,
      icon: Users,
      to: "/admin/customers",
    },
    { label: "Products", value: stats.productCount, note: "Live in the shop", icon: Package, to: "/admin/products" },
  ];

  return (
    <div className="adm-page">
      <header className="adm-page__head">
        <div>
          <p className="adm-eyebrow">lights.bio / control centre</p>
          <h1>Dashboard</h1>
          <p className="adm-muted">{greeting()} 🌱 Here&apos;s what&apos;s happening with your store.</p>
        </div>
        <span className="adm-live"><span /> Live</span>
      </header>

      {/* TODAY */}
      <section className="dash-hero">
        <div>
          <p className="dash-hero__eyebrow">TODAY</p>
          <h2>
            {formatPrice(today.sales)} <mark>sales today.</mark>
          </h2>
          <p className="dash-hero__note">
            {today.orders} order{today.orders === 1 ? "" : "s"} today
            {stats.toShip > 0 && (
              <>
                {" · "}
                <Link to="/admin/orders?status=paid">{stats.toShip} to ship</Link>
              </>
            )}
          </p>
        </div>
        <Leaf className="dash-hero__mark" size={120} strokeWidth={1} aria-hidden="true" />
      </section>

      <div className="stat-grid">
        {cards.map(({ label, value, note, icon: Icon, to }) => {
          const body = (
            <>
              <span className="stat__top">
                <span className="stat__label">{label}</span>
                <span className="stat__icon"><Icon size={18} /></span>
              </span>
              <strong className="stat__value">{value}</strong>
              <span className="stat__note">{note}</span>
            </>
          );
          return to ? (
            <Link key={label} to={to} className="stat">{body}</Link>
          ) : (
            <div key={label} className="stat">{body}</div>
          );
        })}
      </div>

      {/* CASH ON DELIVERY */}
      <section className="panel dash-cod">
        <div className="dash-cod__head">
          <span className="stat__label">Cash on delivery</span>
          <span className="stat__icon"><Wallet size={18} /></span>
        </div>
        <div className="dash-cod__cols">
          <div>
            <strong>{formatPrice(stats.pendingCod)}</strong>
            <span>To collect · confirmed + shipped COD</span>
          </div>
          <div>
            <strong>{(counts.confirmed || 0)}</strong>
            <span>COD orders waiting to ship</span>
          </div>
          <div>
            <strong>{(counts.paid || 0)}</strong>
            <span>UPI orders waiting to ship</span>
          </div>
        </div>
      </section>

      <div className="dash-grid">
        <section className="panel panel--chart">
          <div className="panel__head">
            <div>
              <p className="adm-eyebrow">Performance</p>
              <h2 className="panel__title">Revenue overview</h2>
              <p className="adm-muted">{formatPrice(last14)} collected in the last 14 days</p>
            </div>
          </div>
          <RevenueChart days={stats.days} />
        </section>

        <section className="panel">
          <div className="panel__head">
            <div>
              <p className="adm-eyebrow">Fulfilment</p>
              <h2 className="panel__title">Order status</h2>
            </div>
          </div>
          <ul className="status-list">
            {FULFILMENT.map(({ key, label, icon: Icon, tone }) => (
              <li key={key}>
                <Link to={`/admin/orders?status=${key}`}>
                  <span className={`status-list__icon badge--${tone}`}><Icon size={16} /></span>
                  <span>{label}</span>
                  <strong>{counts[key] || 0}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="dash-grid dash-grid--even">
        <section className="panel">
          <div className="panel__head">
            <div>
              <p className="adm-eyebrow">Latest</p>
              <h2 className="panel__title">Recent orders</h2>
            </div>
            <Link to="/admin/orders" className="panel__link">All orders <ArrowRight size={14} /></Link>
          </div>
          {stats.recent.length === 0 ? (
            <p className="adm-muted">No orders yet.</p>
          ) : (
            <>
              <OrderCards orders={stats.recent} onOpen={(id) => navigate(`/admin/orders?open=${id}`)} />
              <ul className="quick-list desktop-only">
                {stats.recent.map((o) => (
                  <li key={o._id}>
                    <Link to={`/admin/orders?open=${o._id}`}>
                      <span className="quick-list__main">
                        <strong>
                          <span className="mono">#{o._id.slice(-6).toUpperCase()}</span> · {o.customer?.name}
                        </strong>
                        <small>
                          {formatDate(o.createdAt)} · {o.paymentMethod === "cod" ? "COD" : "UPI"} · <StatusBadge status={o.status} />
                        </small>
                      </span>
                      <b>{formatPrice(o.amount)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel__head">
            <div>
              <p className="adm-eyebrow">Inventory</p>
              <h2 className="panel__title">Low stock</h2>
            </div>
            <Link to="/admin/products" className="panel__link">Products <ArrowRight size={14} /></Link>
          </div>
          {stats.lowStock.length === 0 ? (
            <p className="adm-muted">Everything is well stocked.</p>
          ) : (
            <ul className="mini-list">
              {stats.lowStock.map((p) => (
                <li key={p._id}>
                  <img src={imageUrl(p.images?.[0])} alt="" />
                  <span className="mini-list__name">{p.name}</span>
                  <span className={`stock-chip ${p.stock === 0 ? "stock-chip--out" : ""}`}>
                    <AlertTriangle size={12} /> {p.stock === 0 ? "Sold out" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
