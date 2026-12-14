import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { AdminApiError, fetchSession, hasAdminCsrfToken, loginAdmin } from '../api';
import type { SessionState } from '../types';

interface AdminGateScreenProps {
  authConfigured: boolean;
  onAuthenticated: (session: SessionState) => void;
}

const REQUIRED_CLICKS = 5;
const WINDOW_MS = 5000;

export function AdminGateScreen({
  authConfigured,
  onAuthenticated,
}: AdminGateScreenProps) {
  const [revealed, setRevealed] = useState(false);
  const clickTimestampsRef = useRef<number[]>([]);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleGateClick = () => {
    if (revealed) return;
    const now = Date.now();
    const recent = clickTimestampsRef.current.filter((ts) => now - ts <= WINDOW_MS);
    recent.push(now);
    clickTimestampsRef.current = recent;

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }

    if (recent.length >= REQUIRED_CLICKS) {
      clickTimestampsRef.current = [];
      setRevealed(true);
      void fetchSession().catch(() => undefined);
      return;
    }

    resetTimerRef.current = setTimeout(() => {
      clickTimestampsRef.current = [];
    }, WINDOW_MS);
  };

  const ensurePreLoginCsrf = async () => {
    if (!hasAdminCsrfToken()) {
      await fetchSession();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!username.trim() || !password) {
      setErrorMessage('Invalid credentials.');
      return;
    }

    setSubmitting(true);
    try {
      await ensurePreLoginCsrf();
      let session: SessionState;
      try {
        session = await loginAdmin(username.trim(), password);
      } catch (err) {
        if (err instanceof AdminApiError && err.status === 403) {
          await fetchSession();
          session = await loginAdmin(username.trim(), password);
        } else {
          throw err;
        }
      }
      setPassword('');
      onAuthenticated(session);
    } catch (err) {
      if (err instanceof AdminApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Sign-in is currently unavailable.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#1F2421] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white border border-[#E6E4DF] rounded-2xl p-8 sm:p-10 transition-all duration-200">
          <div className="text-center">
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1F2421] [text-wrap:balance]">
              Welcome to AJN PDF
            </h1>

            {!revealed && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={handleGateClick}
                  className="min-h-[46px] px-9 py-2.5 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm font-semibold tracking-wide text-[#1F2421] hover:border-[#2D6A4F]/40 hover:bg-[#ECF5F0]/60 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F]"
                >
                  AJN
                </button>
              </div>
            )}
          </div>

          {revealed && (
            <div className="mt-7 pt-6 border-t border-[#E6E4DF] transition-opacity duration-200 space-y-4">
              {!authConfigured ? (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/25 px-4 py-3.5 text-sm font-medium text-[#8F4314]"
                >
                  Sign-in is currently unavailable.
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#5C635F]">
                    <Lock className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                    <span>Sign in to continue</span>
                  </div>

                  {errorMessage && (
                    <div
                      role="alert"
                      className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/30 px-3.5 py-2.5 text-xs font-medium text-[#9A4212]"
                    >
                      {errorMessage}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-3.5" autoComplete="off">
                    <div>
                      <label
                        htmlFor="admin-username"
                        className="block text-xs font-medium text-[#5C635F] mb-1.5"
                      >
                        Username
                      </label>
                      <input
                        id="admin-username"
                        name="username"
                        type="text"
                        required
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/40 focus:border-[#2D6A4F]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-password"
                        className="block text-xs font-medium text-[#5C635F] mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="admin-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm text-[#1F2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/40 focus:border-[#2D6A4F]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5C635F] hover:text-[#1F2421] hover:bg-[#F4F2EC] transition-colors"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#2D6A4F] text-white text-sm font-semibold hover:bg-[#23533D] disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A4F] focus-visible:ring-offset-2"
                    >
                      {submitting ? 'Signing in...' : 'Sign in'}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
