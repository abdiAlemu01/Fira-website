import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { LogInIcon, LogOutIcon, MenuIcon, ShoppingBagIcon, UserIcon, XIcon } from "lucide-react";
import { LABELS } from "../constants/labels";
import { useLogout } from "../hooks/useAuth";
import { useUnreadMessageCount } from "../hooks/useChat";
import { useAuthStore } from "../store/useAuthStore";
import { useUiStore } from "../store/useUiStore";
import NotificationBell from "./NotificationBell";
import ThemeSelector from "./ThemeSelector";

const linkClass = ({ isActive }) =>
  `px-3 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
    isActive ? "bg-primary text-primary-content" : "hover:bg-primary/10 hover:text-primary"
  }`;

function buildNavLinks(user, unreadMessages) {
  const links = [
    { to: "/", label: LABELS.navHome, end: true },
    { to: "/track-order", label: user?.role === "admin" ? LABELS.navAdmin : LABELS.navMyOrders },
  ];
  if (user) links.push({ to: "/messages", label: LABELS.navMessages, badge: unreadMessages });
  links.push(
    { to: "/about", label: LABELS.navAbout },
    { to: "/services", label: LABELS.navServices },
    { to: "/contact", label: LABELS.navContact }
  );
  return links;
}

function NavLinkItem({ link, onClick }) {
  return (
    <NavLink to={link.to} end={link.end} className={linkClass} onClick={onClick}>
      {link.label}
      {link.badge > 0 && <span className="badge badge-error badge-sm">{link.badge > 9 ? "9+" : link.badge}</span>}
    </NavLink>
  );
}

function UserMenu({ user }) {
  const logout = useLogout();
  return (
    <div className="dropdown dropdown-end">
      <button type="button" tabIndex={0} className="btn btn-ghost btn-circle avatar placeholder" aria-label={user.full_name}>
        <div className="bg-primary text-primary-content rounded-full w-9">
          <span className="text-sm font-bold">{user.full_name?.charAt(0)?.toUpperCase() || <UserIcon className="size-4" />}</span>
        </div>
      </button>
      <ul tabIndex={0} className="mt-3 z-[60] p-2 shadow-xl menu dropdown-content bg-base-100 rounded-box w-60 border border-base-300">
        <li className="menu-title">
          <span className="truncate text-base-content">{user.full_name}</span>
          <span className="text-xs font-normal">
            {user.role === "admin" ? LABELS.roleAdmin : LABELS.roleCustomer} · {user.phone_number}
          </span>
        </li>
        <li>
          <Link to="/track-order">
            <ShoppingBagIcon className="size-4" />
            {user.role === "admin" ? LABELS.navAdmin : LABELS.navMyOrders}
          </Link>
        </li>
        <li>
          <button type="button" onClick={logout} className="text-error">
            <LogOutIcon className="size-4" />
            {LABELS.logout}
          </button>
        </li>
      </ul>
    </div>
  );
}

function NavBar() {
  const user = useAuthStore((s) => s.user);
  const openAuthModal = useUiStore((s) => s.openAuthModal);
  const unreadMessages = useUnreadMessageCount();
  const [mobileMenu, setMobileMenu] = useState({ open: false, path: null });
  const { pathname } = useLocation();
  const links = buildNavLinks(user, unreadMessages);

  // Menu closes automatically on navigation (it is tied to the path it was opened on).
  const mobileOpen = mobileMenu.open && mobileMenu.path === pathname;
  const closeMenu = () => setMobileMenu({ open: false, path: null });

  return (
    <header className="bg-base-100 border-b border-base-content/10 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto navbar px-2 sm:px-4 min-h-[4rem] gap-2">
        <div className="flex-none">
          <Link to="/" className="flex items-center gap-2 px-2 hover:opacity-80 transition-opacity" aria-label={LABELS.navHome}>
            <span className="size-9 rounded-xl bg-primary text-primary-content flex items-center justify-center font-black text-lg">F</span>
            <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">Fira</span>
          </Link>
        </div>

        <nav className="flex-1 hidden lg:flex justify-center" aria-label="Main">
          <ul className="flex items-center gap-1">
            {links.map((link) => (
              <li key={link.to}><NavLinkItem link={link} /></li>
            ))}
          </ul>
        </nav>
        <div className="flex-1 lg:hidden" />

        <div className="flex-none flex items-center gap-1">
          <NotificationBell />
          <ThemeSelector />
          {user ? (
            <UserMenu user={user} />
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openAuthModal("login")}>
              <LogInIcon className="size-4" />
              <span className="hidden sm:inline">{LABELS.signIn}</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-square lg:hidden"
            onClick={() => (mobileOpen ? closeMenu() : setMobileMenu({ open: true, path: pathname }))}
            aria-label={mobileOpen ? LABELS.closeMenu : LABELS.openMenu}
            aria-expanded={mobileOpen}
          >
            <span className="indicator">
              {mobileOpen ? <XIcon className="size-6" /> : <MenuIcon className="size-6" />}
              {!mobileOpen && unreadMessages > 0 && <span className="badge badge-error badge-xs indicator-item" />}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <>
          <button type="button" className="fixed inset-0 top-16 z-40 bg-black/30 lg:hidden" aria-label={LABELS.closeMenu} onClick={closeMenu} />
          <nav className="lg:hidden absolute left-0 right-0 top-full z-50 bg-base-100 border-b border-base-300 shadow-xl" aria-label="Mobile">
            <ul className="p-3 space-y-1">
              {links.map((link) => (
                <li key={link.to}><NavLinkItem link={link} onClick={closeMenu} /></li>
              ))}
            </ul>
          </nav>
        </>
      )}
    </header>
  );
}

export default NavBar;
