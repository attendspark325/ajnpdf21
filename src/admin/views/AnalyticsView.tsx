import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { fetchAnalytics } from '../api';
import { DailyLineChart, HorizontalBarChart } from '../components/Charts';
import { DateRangeBar } from '../components/DateRangeBar';
import type { AnalyticsResponse, DateRangeFilter } from '../types';

interface AnalyticsViewProps {
  rangeFilter: DateRangeFilter;
  onChangeRange: (next: DateRangeFilter) => void;
}

const EMPTY_COPY = 'No analytics data recorded yet for the selected range.';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadAggregateCsv(data: AnalyticsResponse) {
  const lines: string[] = [];
  lines.push(`# AJN PDF Aggregate Analytics Export (${data.range.from} to ${data.range.to})`);
  lines.push('');
  lines.push('Section,DateOrKey,ViewsOrRuns,FilesProcessed,PagesProcessed');

  for (const day of data.viewsByDay) {
    lines.push(['daily_views', day.date, day.views, '', ''].map(escapeCsvCell).join(','));
  }
  for (const page of data.viewsByPage) {
    lines.push(['page_views', page.page, page.views, '', ''].map(escapeCsvCell).join(','));
  }
  for (const tool of data.toolUsageByTool) {
    lines.push(
      ['tool_totals', tool.tool, tool.runs, tool.filesCount, tool.pagesCount]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ajn-pdf-aggregate-analytics-${data.range.from}-to-${data.range.to}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AnalyticsView({ rangeFilter, onChangeRange }: AnalyticsViewProps) {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        setData(await fetchAnalytics(rangeFilter));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load analytics.');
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2421]">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[#5C635F]">
            Anonymous daily aggregates only — zero IP addresses, zero cookies, zero file data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DateRangeBar value={rangeFilter} onChange={onChangeRange} />
          <button
            type="button"
            onClick={() => data && downloadAggregateCsv(data)}
            disabled={!data || !data.hasData}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#2D6A4F] text-white text-xs font-semibold hover:bg-[#23533D] disabled:opacity-45 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E6E4DF] bg-white text-xs font-medium text-[#1F2421] hover:bg-[#FAF9F6] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/30 px-4 py-3 text-sm text-[#9A4212]"
        >
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-[#E6E4DF] p-5">
              <span className="text-xs font-medium text-[#5C635F]">Page views in range</span>
              <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#2D6A4F]">
                {data.summary.totalViewsInRange.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#E6E4DF] p-5">
              <span className="text-xs font-medium text-[#5C635F]">PDF runs in range</span>
              <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#D96B27]">
                {data.summary.totalRunsInRange.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#E6E4DF] p-5">
              <span className="text-xs font-medium text-[#5C635F]">Files processed</span>
              <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#1F2421]">
                {data.summary.totalFilesProcessed.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#E6E4DF] p-5">
              <span className="text-xs font-medium text-[#5C635F]">Pages processed</span>
              <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#6D5BD0]">
                {data.summary.totalPagesProcessed.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-6">
              <h2 className="text-base font-semibold text-[#1F2421] mb-1">Page views by day</h2>
              <p className="text-xs text-[#5C635F] mb-4">
                {data.range.from} to {data.range.to}
              </p>
              <DailyLineChart
                data={data.viewsByDay.map((d) => ({ date: d.date, value: d.views }))}
                accentColor="#2D6A4F"
                fillColor="#ECF5F0"
                valueLabel="page views"
                emptyMessage={EMPTY_COPY}
              />
            </section>

            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-6">
              <h2 className="text-base font-semibold text-[#1F2421] mb-1">PDF runs per day</h2>
              <p className="text-xs text-[#5C635F] mb-4">
                Completed client-side tool executions per day
              </p>
              <DailyLineChart
                data={data.toolRunsByDay.map((d) => ({
                  date: d.date,
                  value: d.runs,
                  secondary: `${d.filesCount} files · ${d.pagesCount} pages`,
                }))}
                accentColor="#D96B27"
                fillColor="#FDF2EA"
                valueLabel="tool runs"
                emptyMessage={EMPTY_COPY}
              />
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-6">
              <h2 className="text-base font-semibold text-[#1F2421] mb-4">Views by page</h2>
              {data.viewsByPage.length === 0 ? (
                <p className="text-sm text-[#5C635F] py-8 text-center">{EMPTY_COPY}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#E6E4DF] text-left text-xs text-[#5C635F]">
                        <th className="pb-2.5 font-medium">Page path</th>
                        <th className="pb-2.5 font-medium text-right">Views</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E4DF]">
                      {data.viewsByPage.map((row) => (
                        <tr key={row.page} className="hover:bg-[#FAF9F6]">
                          <td className="py-2.5 font-mono text-xs text-[#1F2421]">{row.page}</td>
                          <td className="py-2.5 font-mono text-xs font-semibold text-right tabular-nums text-[#2D6A4F]">
                            {row.views.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-6">
              <h2 className="text-base font-semibold text-[#1F2421] mb-4">Tool usage breakdown</h2>
              <HorizontalBarChart
                items={data.toolUsageByTool.map((t) => ({
                  label: t.tool,
                  value: t.runs,
                  meta: `${t.filesCount.toLocaleString()} files · ${t.pagesCount.toLocaleString()} pages`,
                }))}
                accentColor="#6D5BD0"
                emptyMessage={EMPTY_COPY}
              />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
