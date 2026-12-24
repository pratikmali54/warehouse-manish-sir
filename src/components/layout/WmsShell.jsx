'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { WMS_NAV_GROUPS, findBreadcrumb } from './wmsNavigation';
import { WmsToastProvider } from '@/components/common/WmsToastContext';
import styles from './wms.module.css';

function canView(user, perm) {
  if (!perm) return true;
  if (!user) return false;
  if (user.roleCode === 'SUPER_ADMIN') return true;
  return (user.permissions || []).includes(perm);
}

export default function WmsShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState(() => {
    const initial = {};
    for (const g of WMS_NAV_GROUPS) {
      if (g.items.some((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))) {
        initial[g.id] = true;
      }
    }
    if (Object.keys(initial).length === 0) initial.overview = true;
    return initial;
  });
  const [theme, setTheme] = useState('dark');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [globalQuery, setGlobalQuery] = useState('');

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    setTheme(current);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    for (const g of WMS_NAV_GROUPS) {
      if (g.items.some((i) => pathname === i.href || (i.href !== '/dashboard' && pathname.startsWith(`${i.href}/`)))) {
        setOpenGroups((prev) => ({ ...prev, [g.id]: true }));
      }
    }
  }, [pathname]);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const json = await res.json();
        setNotifications(json.data?.items || []);
        setUnreadCount(json.data?.unreadCount || 0);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('apple_theme', next);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const handleMarkAllRead = async () => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true }),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = globalQuery.trim();
    if (!q) return;
    router.push(`/masters/products?search=${encodeURIComponent(q)}`);
    setGlobalQuery('');
  };

  const visibleGroups = WMS_NAV_GROUPS.filter((g) => canView(user, g.permission));
  const breadcrumb = findBreadcrumb(pathname);

  return (
    <WmsToastProvider>
      <div className={styles.shell}>
        {mobileOpen && (
          <div
            className={styles.sidebarBackdrop}
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''} ${
            mobileOpen ? styles.sidebarMobileOpen : ''
          }`}
          aria-label="Primary WMS Navigation"
        >
          <Link href="/dashboard" className={styles.sidebarBrand}>
            <span className={styles.brandSquircle}>
              <img src="/wms-logo.svg" alt="WMS" />
            </span>
            {!collapsed && (
              <span className={styles.brandText}>
                <span className={styles.brandTitle}>Warehouse WMS</span>
                <span className={styles.brandSub}>Management System</span>
              </span>
            )}
          </Link>

          <nav className={styles.sidebarNav}>
            {visibleGroups.map((group) => {
              const Icon = group.icon;
              const isGroupActive = group.items.some(
                (i) => pathname === i.href || (i.href !== '/dashboard' && pathname.startsWith(`${i.href}/`))
              );
              const isOpen = Boolean(openGroups[group.id]) && !collapsed;

              return (
                <div key={group.id} className={styles.navGroup}>
                  <button
                    type="button"
                    className={`${styles.navGroupBtn} ${isGroupActive ? styles.navGroupBtnActive : ''}`}
                    title={collapsed ? group.label : undefined}
                    onClick={() => {
                      if (collapsed) {
                        router.push(group.defaultHref);
                      } else if (group.items.length === 1) {
                        router.push(group.items[0].href);
                      } else {
                        setOpenGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }));
                      }
                    }}
                  >
                    <span className={styles.navGroupLeft}>
                      <Icon size={18} strokeWidth={1.85} />
                      {!collapsed && <span>{group.label}</span>}
                    </span>
                    {!collapsed && group.items.length > 1 && (
                      <ChevronDown
                        size={14}
                        className={`${styles.navChevron} ${isOpen ? styles.navChevronOpen : ''}`}
                      />
                    )}
                  </button>

                  {isOpen && group.items.length > 1 && (
                    <div className={styles.navChildren}>
                      {group.items.map((item) => {
                        const active =
                          pathname === item.href ||
                          (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
                        return (
                          <Link
                            key={item.id}
                            href={item.href}
                            className={`${styles.navItem} ${active ? styles.navItemActive : ''}`}
                          >
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className={styles.sidebarFooter}>
            <button
              type="button"
              className={styles.navGroupBtn}
              onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <span className={styles.navGroupLeft}>
                {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
                {!collapsed && <span>Collapse Menu</span>}
              </span>
            </button>
          </div>
        </aside>

        <div className={`${styles.mainArea} ${collapsed ? styles.mainAreaCollapsed : ''}`}>
          <header className={styles.topBar}>
            <div className={styles.topLeft}>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                style={{ display: 'inline-flex' }}
              >
                <Menu size={17} />
              </button>
              <div className={styles.breadcrumb}>
                <span>{breadcrumb.group}</span>
                <ChevronRight size={13} />
                <span className={styles.breadcrumbCurrent}>{breadcrumb.page}</span>
              </div>
            </div>

            <div className={styles.topRight}>
              <form onSubmit={handleGlobalSearch} className={styles.globalSearchWrap}>
                <Search size={14} className={styles.globalSearchIcon} />
                <input
                  type="text"
                  className={styles.globalSearchInput}
                  placeholder="Search SKU or product..."
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                />
              </form>

              <button
                type="button"
                className={styles.iconBtn}
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              >
                {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </button>

              <div className={styles.dropdownWrap} ref={notifRef}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                >
                  <Bell size={17} />
                  {unreadCount > 0 && <span className={styles.iconBadge}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
                </button>

                {notifOpen && (
                  <div className={`${styles.popover} ${styles.popoverWide}`}>
                    <div className={styles.popoverHeader}>
                      <span>Notifications ({unreadCount} unread)</span>
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        style={{ color: 'var(--system-blue)', fontSize: 11, fontWeight: 600 }}
                      >
                        Mark all read
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '18px 12px', textAlign: 'center', fontSize: 12, color: 'var(--label-secondary)' }}>
                        You&apos;re all caught up!
                      </div>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <Link
                          key={n._id}
                          href={n.link || '/notifications'}
                          className={styles.notifItem}
                          onClick={() => setNotifOpen(false)}
                        >
                          <span className={styles.notifTitle}>{n.title}</span>
                          <span className={styles.notifMsg}>{n.message}</span>
                          <span className={styles.notifMeta}>{n.category} {n.referenceDoc ? `• ${n.referenceDoc}` : ''}</span>
                        </Link>
                      ))
                    )}
                    <Link
                      href="/notifications"
                      className={styles.popoverItem}
                      style={{ justifyContent: 'center', color: 'var(--system-blue)', fontWeight: 600 }}
                      onClick={() => setNotifOpen(false)}
                    >
                      View all notifications
                    </Link>
                  </div>
                )}
              </div>

              <div className={styles.dropdownWrap} ref={profileRef}>
                <button
                  type="button"
                  className={styles.profileBtn}
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                >
                  <span className={styles.avatar}>{user?.avatarInitials || 'U'}</span>
                  <span className={styles.profileInfo}>
                    <span className={styles.profileName}>{user?.name}</span>
                    <span className={styles.profileRole}>{user?.roleName}</span>
                  </span>
                  <ChevronDown size={14} style={{ color: 'var(--label-tertiary)' }} />
                </button>

                {profileOpen && (
                  <div className={styles.popover}>
                    <div className={styles.popoverHeader} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                      <span>{user?.name}</span>
                      <span style={{ fontWeight: 400, fontSize: 11, color: 'var(--label-secondary)' }}>{user?.email}</span>
                    </div>
                    <Link href="/settings/profile" className={styles.popoverItem} onClick={() => setProfileOpen(false)}>
                      <User size={15} /> Account & Password
                    </Link>
                    {canView(user, 'users:read') && (
                      <Link href="/settings/users" className={styles.popoverItem} onClick={() => setProfileOpen(false)}>
                        <Settings size={15} /> User Management
                      </Link>
                    )}
                    <button
                      type="button"
                      className={`${styles.popoverItem} ${styles.popoverItemDanger}`}
                      onClick={handleLogout}
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className={styles.workspace}>{children}</main>
        </div>
      </div>
    </WmsToastProvider>
  );
}
