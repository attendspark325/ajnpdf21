import { useState } from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import type { AdminNavSection } from '../types';

interface AdminLayoutProps {
  activeSection: AdminNavSection;
  onSelectSection: (section: AdminNavSection) => void;
  username: string;
  onLogout: () => void;
  loggingOut: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminNavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'pages', label: 'Pages', icon: FileSpreadsheet },
  { id: 'tools', label: 'PDF Tools', icon: Wrench },
  { id: 'blog', label: 'Blog Manager', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminLayout({
  activeSection,
  onSelectSection,
  username,
  onLogout,
  loggingOut,
  children,
}: AdminLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeLabel = NAV_ITEMS.find((item) => item.id === activeSection)?.label || 'Overview';

  const handleNavClick = (section: AdminNavSection) => {
    onSelectSection(section);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F2421] flex">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[248px] lg:shrink-0 bg-white border-r border-[#E6E4DF] sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-[#E6E4DF]">
          <span className="font-semibold text-base tracking-tight text-[#1F2421] whitespace-nowrap">
            AJN PDF Studio
          </span>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#ECF5F0] text-[#2D6A4F] font-semibold'
                    : 'text-[#5C635F] hover:text-[#1F2421] hover:bg-[#FAF9F6]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E6E4DF]">
          <div className="px-3.5 py-2 mb-1 text-xs text-[#5C635F] truncate">
            Signed in as <span className="font-medium text-[#1F2421]">{username}</span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-medium text-[#9A4212] hover:bg-[#FDF2EA] flex items-center gap-3 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{loggingOut ? 'Signing out...' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-[#1F2421]/30 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] bg-white border-r border-[#E6E4DF] flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E6E4DF]">
              <span className="font-semibold text-base tracking-tight text-[#1F2421]">
                AJN PDF Studio
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-[#5C635F] hover:bg-[#FAF9F6]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile admin navigation" className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                      active
                        ? 'bg-[#ECF5F0] text-[#2D6A4F] font-semibold'
                        : 'text-[#5C635F] hover:text-[#1F2421] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#E6E4DF]">
              <button
                type="button"
                onClick={onLogout}
                disabled={loggingOut}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#9A4212] hover:bg-[#FDF2EA] flex items-center gap-3 transition-colors"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{loggingOut ? 'Signing out...' : 'Logout'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E6E4DF] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-xl border border-[#E6E4DF] text-[#1F2421] hover:bg-[#FAF9F6]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#5C635F] hidden sm:inline">Workspace</span>
              <span className="text-[#C8C5BC] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#1F2421] truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[#5C635F] hover:text-[#1F2421] transition-colors whitespace-nowrap"
            >
              View public site
            </a>
            <button
              type="button"
              onClick={onLogout}
              disabled={loggingOut}
              className="lg:hidden min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E6E4DF] text-xs font-medium text-[#9A4212] hover:bg-[#FDF2EA] whitespace-nowrap"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
