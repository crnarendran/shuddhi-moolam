import { useEffect, useState, type ReactNode } from 'react';
import { LayoutDashboard, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import {
  getVisibleNavGroups,
  type NavEntitlements,
  type NavId,
  type NavItem,
} from '../navigation';
import { ContextSwitcher } from './ContextSwitcher';

/** Props accepted by the {@link Layout} application shell. */
export interface LayoutProps {
  activeItem: NavItem;
  entitlements: NavEntitlements;
  onSelectNav: (id: NavId) => void;
  userEmail?: string | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
  bannerSlot?: ReactNode;
  printHeader?: ReactNode;
  children: ReactNode;
}

/**
 * Shared responsive application shell (§20): fixed left sidebar on wide
 * screens (`lg:`), compact sticky top bar with current view title and
 * ContextSwitcher, and accessible slide-over drawer on mobile/tablet.
 * @param {LayoutProps} props Shell configuration, active route, and slots.
 * @returns {JSX.Element} Rendered application shell wrapping page content.
 */
export function Layout({
  activeItem,
  entitlements,
  onSelectNav,
  userEmail,
  isDark,
  onToggleTheme,
  onSignOut,
  bannerSlot,
  printHeader,
  children,
}: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const visibleGroups = getVisibleNavGroups(entitlements);
  const isReports = activeItem.group === 'Reports';
  const isGuidance = activeItem.id === 'guidance';
  const themeLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleSelect = (id: NavId) => {
    setMenuOpen(false);
    onSelectNav(id);
  };

  const renderNavGroups = () => (
    <nav aria-label="Main navigation" className="space-y-5">
      {visibleGroups.map(({ group, items }) => (
        <div key={group} className="space-y-1">
          <div
            className="px-3 text-[11px] font-semibold uppercase tracking-wider
              text-zinc-400 dark:text-zinc-500"
          >
            {group}
          </div>
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeItem.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={item.description}
                aria-current={active ? 'page' : undefined}
                className={`w-full px-3 py-2 text-sm font-medium rounded-lg
                  text-left flex items-center gap-2.5 transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 ' +
                        'dark:text-blue-400'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 ' +
                        'dark:text-zinc-300 dark:hover:text-white ' +
                        'dark:hover:bg-zinc-700/50'
                  }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const brandHeader = (
    <div className="flex items-center gap-2.5 min-w-0">
      <LayoutDashboard
        className="h-5 w-5 text-blue-600 shrink-0"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <div
          className="text-sm font-semibold text-zinc-900 dark:text-white
            truncate"
        >
          Metals Prices
        </div>
        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
          Shuddhi-Moolam
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-dvh bg-gray-50 dark:bg-zinc-900 text-gray-900
        dark:text-gray-100 transition-colors duration-300"
    >
      {/* Fixed left sidebar on desktop */}
      <aside
        className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0
          lg:w-64 lg:h-dvh bg-white dark:bg-zinc-800 border-r border-zinc-200
          dark:border-zinc-700 z-20 print:hidden"
      >
        <div
          className="h-14 shrink-0 px-4 flex items-center border-b
            border-zinc-200 dark:border-zinc-700"
        >
          {brandHeader}
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavGroups()}
        </div>
        <div
          className="shrink-0 p-3 border-t border-zinc-200 dark:border-zinc-700
            space-y-1.5"
        >
          {userEmail && (
            <p
              className="px-2 pb-1 text-xs text-zinc-500 dark:text-zinc-400
                truncate"
              title={userEmail}
            >
              {userEmail}
            </p>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg
              text-xs font-medium text-zinc-600 dark:text-zinc-300
              hover:bg-zinc-100 dark:hover:bg-zinc-700/50 transition-colors"
          >
            {isDark ? (
              <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out of Shuddhi-Moolam"
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg
              text-xs font-medium text-red-600 dark:text-red-400
              hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="lg:pl-64 min-h-dvh flex flex-col min-w-0">
        <header
          className="sticky top-0 z-30 h-14 shrink-0 bg-white/95
            dark:bg-zinc-800/95 backdrop-blur border-b border-zinc-200
            dark:border-zinc-700 px-3 sm:px-6 lg:px-8 flex items-center
            justify-between gap-3 print:hidden"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              title="Open navigation menu"
              aria-expanded={menuOpen}
              className="lg:hidden p-2 -ml-1.5 rounded-md text-zinc-600
                dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700
                shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1
                className="text-sm sm:text-base font-semibold text-zinc-900
                  dark:text-zinc-100 truncate"
              >
                {activeItem.label}
              </h1>
              <p
                className="hidden sm:block text-xs text-zinc-500
                  dark:text-zinc-400 truncate"
              >
                {activeItem.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isReports && (
              <div className="hidden lg:block">
                <ContextSwitcher multiProduct={isGuidance} />
              </div>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="lg:hidden p-2 rounded-full text-zinc-600
                dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700
                transition-colors"
            >
              {isDark ? (
                <Sun className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {bannerSlot}

        <main
          className="flex-1 min-w-0 max-w-[1400px] w-full mx-auto px-3
            sm:px-6 lg:px-8 py-5 sm:py-6"
        >
          {printHeader}
          {children}
        </main>
      </div>

      {/* Mobile slide-over drawer */}
      {menuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 bg-black/40"
          />
          <aside
            className="fixed top-0 bottom-0 left-0 w-72 max-w-[85vw] h-dvh
              overflow-y-auto bg-white dark:bg-zinc-800 shadow-xl flex
              flex-col border-r border-zinc-200 dark:border-zinc-700 z-50"
          >
            <div
              className="h-14 shrink-0 px-4 flex items-center justify-between
                border-b border-zinc-200 dark:border-zinc-700"
            >
              {brandHeader}
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                title="Close navigation menu"
                className="p-2 -mr-1.5 rounded-md text-zinc-600
                  dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {isReports && (
              <div className="px-3 pt-3 empty:hidden">
                <ContextSwitcher align="left" multiProduct={isGuidance} />
              </div>
            )}

            <div className="flex-1 px-3 py-4">{renderNavGroups()}</div>

            <div
              className="shrink-0 p-3 border-t border-zinc-200
                dark:border-zinc-700 space-y-1.5"
            >
              {userEmail && (
                <p
                  className="px-2 pb-1 text-xs text-zinc-500 dark:text-zinc-400
                    truncate"
                  title={userEmail}
                >
                  {userEmail}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSignOut();
                }}
                aria-label="Sign out"
                title="Sign out of Shuddhi-Moolam"
                className="w-full flex items-center gap-2.5 px-2.5 py-2
                  rounded-lg text-xs font-medium text-red-600 dark:text-red-400
                  hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
