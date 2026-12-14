import { useEffect, useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { fetchSettings } from '../api';
import type { SettingsResponse } from '../types';

interface SettingsViewProps {
  onLogout: () => void;
  loggingOut: boolean;
}

function StatusLabel({ ok, yesLabel, noLabel }: { ok: boolean; yesLabel: string; noLabel: string }) {
  return (
    <span className={`text-xs font-semibold ${ok ? 'text-[#2D6A4F]' : 'text-[#9A4212]'}`}>
      {ok ? yesLabel : noLabel}
    </span>
  );
}

export function SettingsView({ onLogout, loggingOut }: SettingsViewProps) {
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchSettings());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2421]">Settings</h1>
          <p className="mt-1 text-sm text-[#5C635F]">
            Session security and server integration status. Secret values are never displayed.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#E6E4DF] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#FAF9F6] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh status</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/30 px-4 py-3 text-sm text-[#9A4212]">
          {error}
        </div>
      )}

      {loading && !data ? (
        <p className="text-sm text-[#5C635F]">Checking server status...</p>
      ) : (
        data && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#1F2421]">Admin account &amp; session</h2>
              <dl className="divide-y divide-[#E6E4DF] text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Signed-in account</dt>
                  <dd className="font-mono text-xs font-semibold text-[#1F2421]">
                    {data.account.username}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Fixed blog author</dt>
                  <dd className="font-medium text-[#1F2421]">{data.account.authorIdentity}</dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Authentication source</dt>
                  <dd className="text-xs text-[#1F2421] text-right">{data.account.credentialsSource}</dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Session expires</dt>
                  <dd className="font-mono text-xs text-[#1F2421]">
                    {new Date(data.session.expiresAt).toLocaleString()}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Cookie protection</dt>
                  <dd className="font-mono text-xs text-[#2D6A4F]">{data.session.cookieFlags}</dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Session store</dt>
                  <dd className="font-mono text-xs text-[#1F2421]">{data.session.sessionStoreBackend}</dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Rate limiter backend</dt>
                  <dd className="font-mono text-xs text-[#1F2421]">{data.session.rateLimiterBackend}</dd>
                </div>
              </dl>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onLogout}
                  disabled={loggingOut}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D96B27]/35 bg-[#FDF2EA] text-[#9A4212] text-sm font-semibold hover:bg-[#FBE6D6] inline-flex items-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>{loggingOut ? 'Signing out...' : 'Sign out and revoke session'}</span>
                </button>
              </div>
            </section>

            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#1F2421]">Infrastructure &amp; publishing</h2>
              <dl className="divide-y divide-[#E6E4DF] text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Admin route protection</dt>
                  <dd>
                    <StatusLabel
                      ok={data.integrations.adminPathConfigured}
                      yesLabel="Active"
                      noLabel="Unavailable"
                    />
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Session signing key</dt>
                  <dd>
                    <StatusLabel
                      ok={data.integrations.sessionSecretConfigured}
                      yesLabel="Active"
                      noLabel="Unavailable"
                    />
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Content database (server-side)</dt>
                  <dd>
                    <StatusLabel
                      ok={data.integrations.databaseConfigured && data.integrations.databaseConnected}
                      yesLabel="Connected"
                      noLabel="Not connected"
                    />
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Rate limit &amp; analytics store</dt>
                  <dd>
                    <StatusLabel
                      ok={data.integrations.redisConfigured}
                      yesLabel="Connected"
                      noLabel="Fallback active"
                    />
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Automatic site rebuild hook</dt>
                  <dd>
                    <StatusLabel
                      ok={data.integrations.deployHookConfigured}
                      yesLabel="Configured"
                      noLabel="Not configured"
                    />
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C635F]">Public analytics beacon</dt>
                  <dd>
                    <StatusLabel
                      ok={data.integrations.analyticsClientFlagEnabled}
                      yesLabel="Enabled"
                      noLabel="Disabled"
                    />
                  </dd>
                </div>
              </dl>
            </section>
          </div>
        )
      )}
    </div>
  );
}
