import { Link } from 'react-router-dom';
import { Home, ArrowRight } from 'lucide-react';
import { TOOLS_LIST } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { ToolIcon } from '../components/ToolIcon';

export default function NotFoundPage() {
  return (
    <>
      <SeoHead
        title="Page Not Found (404) | AJN PDF"
        description="The page you requested could not be found. Jump back to AJN PDF tools."
        path="/404"
        noindex
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 text-center">
        <p className="text-sm font-semibold text-brand tabular-nums mb-2">404</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-3">
          Page not found
        </h1>
        <p className="text-base text-gray-600 max-w-md mx-auto mb-7">
          The link you followed may be outdated or mistyped. Jump straight to any PDF tool below or
          head back home.
        </p>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-brand text-white font-semibold text-sm shadow-sm hover:bg-brand-hover active:bg-brand-pressed transition-colors mb-12"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
          {TOOLS_LIST.map((tool) => (
            <Link
              key={tool.id}
              to={tool.path}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:border-brand-tint-border transition-colors p-5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center shrink-0">
                  <ToolIcon id={tool.id} className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">{tool.name}</h2>
                  <p className="text-xs text-gray-500">{tool.actionLabel}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 shrink-0" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
