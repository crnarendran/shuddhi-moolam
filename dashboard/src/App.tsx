import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Eye, MessageSquare } from 'lucide-react';
import { auth, db, logout, signInWithGoogle } from './firebase';
import { AIChatPanel } from './components/AIChatPanel';
import { FileMonitor, type PipelineRun } from './components/FileMonitor';
import { Layout } from './components/Layout';
import { SummaryMetrics } from './components/SummaryMetrics';
import { useView } from './context/ViewContext';
import { useCompanies } from './hooks/useCompanies';
import { useIsAdmin, useIsDataEditor, usePlan } from './hooks/usePlan';
import { acceptInvite } from './hooks/useSharing';
import {
  identifyAnalyticsUser,
  trackEvent,
  trackPageView,
} from './lib/analytics';
import { type PriceRecord } from './lib/reporting';
import {
  DEFAULT_NAV_ID,
  navItemToHash,
  parseNavHash,
  resolveAuthorizedNavItem,
  type NavEntitlements,
  type NavId,
} from './navigation';
import { AdminPage } from './pages/AdminPage';
import { CompaniesPage } from './pages/CompaniesPage';
import { CostImpactPage } from './pages/CostImpactPage';
import { GuidancePage } from './pages/GuidancePage';
import { ManualEntryPage } from './pages/ManualEntryPage';
import { PriceReviewPage } from './pages/PriceReviewPage';
import { SeasonalPage } from './pages/SeasonalPage';
import { SettingsPage } from './pages/SettingsPage';
import { SpreadsPage } from './pages/SpreadsPage';

const HISTORICAL =
  import.meta.env.VITE_HISTORICAL_COLLECTION || 'historical_prices';

const VIEW_NAMES: Record<NavId, string> = {
  guidance: 'Purchasing guidance',
  'price-review': 'Price Review',
  seasonal: 'Seasonal analysis',
  'cost-impact': 'Cost impact analysis',
  spreads: 'Spread monitor',
  companies: 'Companies & Materials',
  commodities: 'Commodities & Alerts',
  manual: 'Manual Entry',
  admin: 'Admin',
  monitor: 'Pipeline monitor',
};

/**
 * Root dashboard application managing authentication, entitlement-gated
 * hash routing, Firestore subscriptions, and the shared {@link Layout} shell.
 * @returns {JSX.Element} Rendered application view.
 */
function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [runs, setRuns] = useState<PipelineRun[]>([]);
  const [runsLoading, setRunsLoading] = useState(true);
  const [records, setRecords] = useState<PriceRecord[]>([]);
  const [rawHash, setRawHash] = useState<string>(() => window.location.hash);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const { shared, setShared } = useView();
  const isAdmin = useIsAdmin();
  const isDataEditor = useIsDataEditor();
  const { premium, loading: planLoading } = usePlan();
  const { shared: sharedCompanies } = useCompanies();
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);

  const entitlements: NavEntitlements = useMemo(
    () => ({ premium, isDataEditor, isAdmin }),
    [premium, isDataEditor, isAdmin]
  );
  const activeItem = resolveAuthorizedNavItem(rawHash, entitlements);
  // Chat is available only to premium users on all report pages (including
  // Guidance).
  const hasChat = Boolean(user) && premium && activeItem.group === 'Reports';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeItem.id]);

  useEffect(() => {
    if (!hasChat) setIsChatOpen(false);
  }, [hasChat]);

  useEffect(() => {
    if (loading) return;
    void identifyAnalyticsUser({
      uid: user ? user.uid : null,
      plan: premium ? 'premium' : 'free',
      isAdmin,
      isDataEditor,
      workspaceMode: shared ? 'shared' : 'own',
    });
  }, [loading, user, premium, isAdmin, isDataEditor, shared]);

  // Free users have no workspace of their own — drop them straight into the
  // company shared with them, so there's no confusing "My workspace" (SM-42).
  useEffect(() => {
    if (loading || planLoading || premium || shared) return;
    const c = sharedCompanies[0];
    if (c?.id) {
      setShared({
        companyId: c.id,
        companyName: c.name,
        ownerEmail: c.ownerEmail ?? '',
      });
    }
  }, [loading, planLoading, premium, shared, sharedCompanies, setShared]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Accept an invitation link (?invite=token) once the user is signed in,
  // then clean the URL and switch into the shared company (SM-41).
  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('invite');
    if (!token) return;
    acceptInvite(token)
      .then((res) => {
        params.delete('invite');
        const qs = params.toString();
        window.history.replaceState(
          {},
          '',
          window.location.pathname +
            (qs ? `?${qs}` : '') +
            window.location.hash
        );
        setShared({
          companyId: res.companyId,
          companyName: res.companyName,
          ownerEmail: '',
        });
        setInviteMsg(`You now have read-only access to ${res.companyName}.`);
      })
      .catch((e: { message?: string }) => {
        setInviteMsg(`Invitation error: ${e.message ?? 'could not accept'}.`);
      });
  }, [user, setShared]);

  // Bounce unauthorized users off gated #monitor or #settings/* hashes once
  // auth and plan entitlements have resolved.
  useEffect(() => {
    if (loading || planLoading) return;
    const requestedId = parseNavHash(rawHash);
    if (requestedId !== activeItem.id) {
      window.location.hash = navItemToHash(activeItem.id);
    }
  }, [loading, planLoading, rawHash, activeItem.id]);

  // Keep component state and analytics in sync with the URL hash.
  useEffect(() => {
    const onHash = () => {
      setRawHash(window.location.hash);
      void trackPageView(window.location.hash);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Normalise an empty hash to the default report so deep-links are stable.
  useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = navItemToHash(DEFAULT_NAV_ID);
    }
    void trackPageView(window.location.hash);
  }, []);

  useEffect(() => {
    // pipeline_runs is admin-only (rules + Monitor view); skip for others.
    if (!user || !isAdmin) {
      setRuns([]);
      setRunsLoading(false);
      return;
    }
    const collectionName =
      import.meta.env.VITE_FIRESTORE_COLLECTION || 'pipeline_runs';
    const q = query(
      collection(db, collectionName),
      orderBy('detectedAt', 'desc')
    );
    return onSnapshot(q, (snapshot) => {
      setRuns(
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as PipelineRun[]
      );
      setRunsLoading(false);
    });
  }, [user, isAdmin]);

  useEffect(() => {
    if (!user) {
      setRecords([]);
      return;
    }
    return onSnapshot(collection(db, HISTORICAL), (snap) => {
      setRecords(snap.docs.map((d) => d.data() as PriceRecord));
    });
  }, [user]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const handleToggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    void trackEvent('theme_toggled', {
      theme: next ? 'dark' : 'light',
    });
  };

  const handleSelectNav = (id: NavId) => {
    window.location.hash = navItemToHash(id);
  };

  const handleSignOut = () => {
    setShared(null);
    logout();
  };

  if (loading) {
    return (
      <div
        className="min-h-dvh flex items-center justify-center bg-gray-50
          dark:bg-zinc-900 text-gray-900 dark:text-gray-100"
      >
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <div
        className="min-h-dvh flex items-center justify-center bg-gray-50
          dark:bg-zinc-900 transition-colors duration-300 px-4"
      >
        <div
          className="max-w-md w-full bg-white dark:bg-zinc-800 rounded-lg
            shadow-md p-8 text-center space-y-6"
        >
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Metals Price Dashboard
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Sign in to access the dashboard
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            title="Sign in with your Google account"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white
              font-medium py-2 px-4 rounded transition-colors"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  const viewName = VIEW_NAMES[activeItem.id];
  const chatContext =
    `The user is viewing the ${viewName} of the metals price dashboard. ` +
    'Answer only from the available extracted newsletter price data; if the ' +
    'data does not cover something, say so.';

  const bannerSlot =
    inviteMsg || shared ? (
      <>
        {inviteMsg && (
          <div
            className="bg-blue-50 dark:bg-blue-900/20 text-blue-800
              dark:text-blue-200 text-sm px-4 py-2 flex items-center
              justify-between gap-3 print:hidden"
          >
            <span>{inviteMsg}</span>
            <button
              type="button"
              onClick={() => setInviteMsg(null)}
              title="Dismiss notification"
              className="text-blue-600 dark:text-blue-300 font-medium shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        {shared && (
          <div
            className="bg-amber-50 dark:bg-amber-900/20 text-amber-800
              dark:text-amber-200 text-sm px-4 py-2 flex flex-wrap items-center
              justify-between gap-2 print:hidden"
          >
            <span className="flex items-center gap-2">
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Read-only — viewing <b>{shared.companyName}</b>
                {shared.ownerEmail ? ` shared by ${shared.ownerEmail}` : ''}
              </span>
            </span>
            {premium && (
              <button
                type="button"
                onClick={() => setShared(null)}
                title="Return to your own workspace"
                className="font-medium underline"
              >
                Back to my workspace
              </button>
            )}
          </div>
        )}
      </>
    ) : null;

  const printHeader = (
    <div className="hidden print:block mb-4 pb-3 border-b border-zinc-300">
      <div className="text-lg font-semibold">
        Shuddhi-Moolam — {viewName}
      </div>
      <div className="text-xs text-zinc-500">
        Generated {new Date().toLocaleString()}
      </div>
    </div>
  );

  const renderPage = () => {
    switch (activeItem.id) {
      case 'guidance':
        return <GuidancePage records={records} isDark={isDark} />;
      case 'price-review':
        return <PriceReviewPage records={records} isDark={isDark} />;
      case 'seasonal':
        return <SeasonalPage records={records} isDark={isDark} />;
      case 'cost-impact':
        return <CostImpactPage records={records} isDark={isDark} />;
      case 'spreads':
        return <SpreadsPage records={records} isDark={isDark} />;
      case 'companies':
        return <CompaniesPage records={records} />;
      case 'commodities':
        return premium ? (
          <SettingsPage />
        ) : (
          <CompaniesPage records={records} />
        );
      case 'manual':
        return isDataEditor ? (
          <ManualEntryPage />
        ) : (
          <CompaniesPage records={records} />
        );
      case 'admin':
        return isAdmin ? (
          <AdminPage />
        ) : (
          <CompaniesPage records={records} />
        );
      case 'monitor':
        return isAdmin ? (
          <>
            <SummaryMetrics runs={runs} />
            <FileMonitor runs={runs} loading={runsLoading} />
          </>
        ) : (
          <GuidancePage records={records} isDark={isDark} />
        );
    }
  };

  return (
    <>
      <Layout
        activeItem={activeItem}
        entitlements={entitlements}
        onSelectNav={handleSelectNav}
        userEmail={user.email}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onSignOut={handleSignOut}
        bannerSlot={bannerSlot}
        printHeader={printHeader}
      >
        {renderPage()}
      </Layout>

      {hasChat && !isChatOpen && (
        <button
          type="button"
          aria-label="Ask AI about this report"
          title="Ask AI about this report"
          onClick={() => {
            setIsChatOpen(true);
            void trackEvent('ai_chat_open', { report: activeItem.id });
          }}
          className="print:hidden fixed bottom-6 right-6 z-40 flex items-center
            gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3
            rounded-full shadow-lg transition-colors"
        >
          <MessageSquare className="w-5 h-5" aria-hidden="true" />
          <span className="hidden sm:inline font-medium">Ask AI</span>
        </button>
      )}
      <div className="print:hidden">
        <AIChatPanel
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          contextText={chatContext}
        />
      </div>
    </>
  );
}

export default App;
