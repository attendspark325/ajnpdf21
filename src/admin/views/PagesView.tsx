import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { fetchPages } from '../api';
import { DateRangeBar } from '../components/DateRangeBar';
import type { DateRangeFilter, PagesResponse } from '../types';

interface PagesViewProps {
  rangeFilter: DateRangeFilter;
  onChangeRange: (next: DateRangeFilter) => void;
}

type PageGroupFilter = 'All' | 'Core' | 'Tool' | 'Blog' | 'Policy';

export function PagesView({ rangeFilter, onChangeRange }: PagesViewProps) {
  const [data, setData] = useState<PagesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<PageGroupFilter>('All');

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        setData(await fetchPages(rangeFilter));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load pages.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [rangeFilter]
  );

  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void load(true);
      }
    }, 30_000);
    return () => clearInterval(timer);
  }, [load]);

  const filtered = (data?.pages || []).filter((page) => {
    if (group !== 'All' && page.group !== group) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return page.path.toLowerCase().includes(q) || page.title.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2421]">Pages</h1>
          <p className="mt-1 text-sm text-[#5C635F]">
            Publicly indexed routes on www.ajnpdf.com with aggregate view counts.
          </p>
        </div>
        <DateRangeBar value={rangeFilter} onChange={onChangeRange} />
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/30 px-4 py-3 text-sm text-[#9A4212]">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#E6E4DF] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#5C635F] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by URL path or title..."
              className="w-full min-h-[40px] pl-10 pr-3.5 py-2 rounded-xl border border-[#E6E4DF] bg-[#FAF9F6] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/35"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4F2EC] border border-[#E6E4DF] self-start">
            {(['All', 'Core', 'Tool', 'Blog', 'Policy'] as PageGroupFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setGroup(tab)}
                className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  group === tab
                    ? 'bg-white text-[#1F2421] font-semibold shadow-xs'
                    : 'text-[#5C635F] hover:text-[#1F2421]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading && !data ? (
          <p className="text-sm text-[#5C635F] py-8">Loading pages...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E6E4DF] text-left text-xs text-[#5C635F]">
                  <th className="pb-3 font-medium">Page</th>
                  <th className="pb-3 font-medium">Path</th>
                  <th className="pb-3 font-medium">Section</th>
                  <th className="pb-3 font-medium text-right">Views</th>
                  <th className="pb-3 font-medium text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DF]">
                {filtered.map((page) => (
                  <tr key={page.path} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 pr-4 font-medium text-[#1F2421]">{page.title}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#5C635F]">{page.path}</td>
                    <td className="py-3 pr-4 text-xs text-[#5C635F]">{page.group}</td>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-right tabular-nums text-[#2D6A4F]">
                      {page.views.toLocaleString()}
                    </td>
                    <td className="py-3 text-right">
                      <a
                        href={page.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${page.title}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#5C635F] hover:text-[#1F2421] hover:bg-[#F4F2EC]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
