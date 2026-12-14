import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import { fetchSession, logoutAdmin, setUnauthorizedHandler } from './api';
import { AdminGateScreen } from './components/AdminGateScreen';
import { AdminLayout } from './components/AdminLayout';
import type { AdminNavSection, DateRangeFilter, SessionState } from './types';
import { AnalyticsView } from './views/AnalyticsView';
import { BlogManagerView } from './views/BlogManagerView';
import { OverviewView } from './views/OverviewView';
import { PagesView } from './views/PagesView';
import { SettingsView } from './views/SettingsView';
import { ToolsView } from './views/ToolsView';

class AdminErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#FAF9F6] text-[#1F2421] flex items-center justify-center px-4">
          <div className="max-w-lg w-full bg-white border border-[#E6E4DF] rounded-2xl p-6 space-y-3">
            <h1 className="text-lg font-semibold text-[#9A4212]">Workspace error encountered</h1>
            <p className="text-sm text-[#5C635F]">
              An unexpected error occurred while rendering this view. Reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[38px] px-4 py-2 rounded-xl bg-[#2D6A4F] text-white text-xs font-semibold hover:bg-[#23533D]"
            >
              Reload dashboard
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

function createDefaultRange(): DateRangeFilter {
  const to = new Date().toISOString().slice(0, 10);
  const fromDate = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
  return { range: '30d', from: fromDate, to };
}

export function AdminApp() {
  const [session, setSession] = useState<SessionState | null>(null);
  const [bootLoading, setBootLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<AdminNavSection>('overview');
  const [rangeFilter, setRangeFilter] = useState<DateRangeFilter>(createDefaultRange);
  const [loggingOut, setLoggingOut] = useState(false);

  const refreshSession = useCallback(async () => {
    try {
      const next = await fetchSession();
      setSession(next);
    } catch {
      setSession({
        authenticated: false,
        csrfToken: null,
        authConfigured: false,
      });
    } finally {
      setBootLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession((prev) => ({
        authenticated: false,
        csrfToken: null,
        authConfigured: prev?.authConfigured ?? false,
      }));
      void refreshSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [refreshSession]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logoutAdmin();
    } catch {
      // ignore logout transport errors and refresh session state
    } finally {
      setLoggingOut(false);
      setActiveSection('overview');
      await refreshSession();
    }
  };

  if (bootLoading) {
    return (
      <main className="min-h-screen bg-[#FAF9F6] text-[#5C635F] flex items-center justify-center">
        <p className="text-sm">Loading workspace...</p>
      </main>
    );
  }

  if (!session?.authenticated) {
    return (
      <AdminErrorBoundary>
        <AdminGateScreen
          authConfigured={Boolean(session?.authConfigured)}
          onAuthenticated={(authenticatedSession) => {
            setSession(authenticatedSession);
            setActiveSection('overview');
          }}
        />
      </AdminErrorBoundary>
    );
  }

  return (
    <AdminErrorBoundary>
      <AdminLayout
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        username={session.username || 'admin'}
        onLogout={() => void handleLogout()}
        loggingOut={loggingOut}
      >
        {activeSection === 'overview' && (
          <OverviewView
            rangeFilter={rangeFilter}
            onChangeRange={setRangeFilter}
            onNavigate={setActiveSection}
          />
        )}
        {activeSection === 'analytics' && (
          <AnalyticsView
            rangeFilter={rangeFilter}
            onChangeRange={setRangeFilter}
          />
        )}
        {activeSection === 'pages' && (
          <PagesView
            rangeFilter={rangeFilter}
            onChangeRange={setRangeFilter}
          />
        )}
        {activeSection === 'tools' && (
          <ToolsView
            rangeFilter={rangeFilter}
            onChangeRange={setRangeFilter}
          />
        )}
        {activeSection === 'blog' && <BlogManagerView />}
        {activeSection === 'settings' && (
          <SettingsView
            onLogout={() => void handleLogout()}
            loggingOut={loggingOut}
          />
        )}
      </AdminLayout>
    </AdminErrorBoundary>
  );
}
