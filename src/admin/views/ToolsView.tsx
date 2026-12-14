import { useCallback, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { fetchTools } from '../api';
import { DailyLineChart } from '../components/Charts';
import { DateRangeBar } from '../components/DateRangeBar';
import type { DateRangeFilter, ToolsResponse } from '../types';

interface ToolsViewProps {
  rangeFilter: DateRangeFilter;
  onChangeRange: (next: DateRangeFilter) => void;
}

const EMPTY_COPY = 'No analytics data recorded yet for the selected range.';

export function ToolsView({ rangeFilter, onChangeRange }: ToolsViewProps) {
  const [data, setData] = useState<ToolsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        setData(await fetchTools(rangeFilter));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load PDF tool stats.');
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
            PDF Tools
          </h1>
          <p className="mt-1 text-sm text-[#5C635F]">
            Aggregate execution counts across all six client-side PDF tools. Filenames and contents are never collected.
          </p>
        </div>
        <DateRangeBar value={rangeFilter} onChange={onChangeRange} />
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#FDF2EA] border border-[#D96B27]/30 px-4 py-3 text-sm text-[#9A4212]">
          {error}
        </div>
      )}

      {loading && !data ? (
        <p className="text-sm text-[#5C635F]">Loading PDF tool metrics...</p>
      ) : (
        data && (
          <>
            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-6">
              <h2 className="text-base font-semibold text-[#1F2421] mb-1">Daily PDF tool runs</h2>
              <p className="text-xs text-[#5C635F] mb-4">
                Combined completions across Merge, Split, Compress, JPG to PDF, PDF to JPG, and Text to PDF
              </p>
              <DailyLineChart
                data={data.dailyRuns.map((d) => ({
                  date: d.date,
                  value: d.runs,
                  secondary: `${d.filesCount} files · ${d.pagesCount} pages`,
                }))}
                accentColor="#D96B27"
                fillColor="#FDF2EA"
                valueLabel="runs"
                emptyMessage={EMPTY_COPY}
              />
            </section>

            <section className="bg-white border border-[#E6E4DF] rounded-2xl p-6">
              <h2 className="text-base font-semibold text-[#1F2421] mb-4">
                Per-tool aggregate breakdown
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#E6E4DF] text-left text-xs text-[#5C635F]">
                      <th className="pb-3 font-medium">Tool</th>
                      <th className="pb-3 font-medium">Route</th>
                      <th className="pb-3 font-medium text-right">Runs</th>
                      <th className="pb-3 font-medium text-right">Files processed</th>
                      <th className="pb-3 font-medium text-right">Pages processed</th>
                      <th className="pb-3 font-medium text-right">Open</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E4DF]">
                    {data.tools.map((tool) => (
                      <tr key={tool.id} className="hover:bg-[#FAF9F6]">
                        <td className="py-3.5 pr-4 font-semibold text-[#1F2421]">{tool.name}</td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-[#5C635F]">{tool.path}</td>
                        <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-right tabular-nums text-[#D96B27]">
                          {tool.runs.toLocaleString()}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-right tabular-nums text-[#1F2421]">
                          {tool.filesCount.toLocaleString()}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs text-right tabular-nums text-[#1F2421]">
                          {tool.pagesCount.toLocaleString()}
                        </td>
                        <td className="py-3.5 text-right">
                          <a
                            href={tool.path}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${tool.name}`}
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
            </section>
          </>
        )
      )}
    </div>
  );
}
