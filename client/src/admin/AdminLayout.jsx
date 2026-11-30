import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, Link } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  TicketPercent,
  Mail,
  LogOut,
  ExternalLink,
  Sun,
  Moon,
  Leaf,
} from "lucide-react";
import { getToken, logout } from "./api";
import { NotificationsProvider, NotificationBell, useNotifications } from "./Notifications";
import "./admin.css";

const NAV = [
  { to: "/admin", label: "Dashboard", short: "Home", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", short: "Orders", icon: ShoppingBag, badge: true },
  { to: "/admin/products", label: "Products", short: "Products", icon: Package },
  { to: "/admin/customers", label: "Customers", short: "Customers", icon: Users },
  { to: "/admin/coupons", label: "Coupons", short: "Coupons", icon: TicketPercent },
  { to: "/admin/subscribers", label: "Subscribers", short: "Emails", icon: Mail },
];

const THEME_KEY = "lightsbio-admin-theme";

function readTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

// Light / dark appearance for the admin panel (remembered in this browser)
function useAdminTheme() {
  const [theme, setTheme] = useState(readTheme);
  useEffect(() => {
    // on <html> so drawers and modals (rendered outside the layout) follow it too
    document.documentElement.setAttribute("data-admin-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
    return () => document.documentElement.removeAttribute("data-admin-theme");
  }, [theme]);
  return [theme, () => setTheme((t) => (t === "dark" ? "light" : "dark"))];
}

function OrdersBadge() {
  const { unread } = useNotifications();
  if (!unread) return null;
  return <span className="adm-side__badge">{unread > 99 ? "99+" : unread}</span>;
}

export default function AdminLayout() {
  const [theme, toggleTheme] = useAdminTheme();
  if (!getToken()) return <Navigate to="/admin/login" replace />;

  const dark = theme === "dark";

  return (
    <NotificationsProvider>
    <div className="adm adm-shell">
      {/* Desktop sidebar */}
      <aside className="adm-side">
        <Link to="/admin" className="adm-side__brand">
          <span className="adm-side__logo"><Leaf size={20} strokeWidth={1.6} /></span>
          <span>
            <span className="adm-brand">lights.bio</span>
            <small>ADMIN PANEL</small>
          </span>
        </Link>

        <nav className="adm-side__nav">
          <p className="adm-side__label">MENU</p>
          {NAV.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className="adm-side__link">
              <Icon size={19} strokeWidth={1.9} /> <span>{label}</span>
              {badge && <OrdersBadge />}
            </NavLink>
          ))}
          <p className="adm-side__label">ALERTS</p>
          <NotificationBell />
        </nav>

        <div className="adm-side__bottom">
          <div className="adm-theme">
            <span>
              <small>APPEARANCE</small>
              <strong>{dark ? "Dark mode" : "Light mode"}</strong>
            </span>
            <button
              type="button"
              className={`adm-theme__toggle ${dark ? "adm-theme__toggle--dark" : ""}`}
              onClick={toggleTheme}
              aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
            >
              <span>{dark ? <Moon size={14} /> : <Sun size={14} />}</span>
            </button>
          </div>

          <a href="/" target="_blank" rel="noreferrer" className="adm-side__link">
            <ExternalLink size={18} /> <span>View store</span>
          </a>

          <div className="adm-profile">
            <span className="adm-profile__avatar">A</span>
            <span className="adm-profile__info">
              <strong>Admin</strong>
              <small>Store owner</small>
            </span>
            <button type="button" className="adm-profile__logout" onClick={logout} title="Log out" aria-label="Log out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="adm-main">
        {/* Phone top bar */}
        <header className="adm-topbar">
          <Link to="/admin" className="adm-brand adm-topbar__brand">lights.bio</Link>
          <span className="adm-side__tag">Admin</span>
          <div className="adm-topbar__actions">
            <NotificationBell variant="top" />
            <button
              className="adm-topbar__icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <a href="/" target="_blank" rel="noreferrer" className="adm-topbar__icon" aria-label="View store">
              <ExternalLink size={18} />
            </a>
            <button className="adm-topbar__icon" onClick={logout} aria-label="Log out">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="adm-content">
          <Outlet />
        </main>
      </div>

      {/* Phone bottom tab bar */}
      <nav className="adm-tabbar">
        {NAV.map(({ to, short, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="adm-tabbar__link">
            <Icon size={20} />
            <span>{short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
    </NotificationsProvider>
  );
}
