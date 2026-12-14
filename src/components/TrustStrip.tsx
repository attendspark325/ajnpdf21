import { ShieldCheck, CheckCircle2, UserX, Smartphone } from 'lucide-react';
import { TRUST_ITEMS } from '../config/site';

const TRUST_ICONS = [ShieldCheck, CheckCircle2, UserX, Smartphone];

export function TrustStrip() {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl px-4 sm:px-6 py-4 shadow-sm">
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {TRUST_ITEMS.map((label, idx) => {
          const Icon = TRUST_ICONS[idx];
          return (
            <li
              key={label}
              className="flex items-center gap-3 text-sm font-medium text-gray-700"
            >
              <span className="w-8 h-8 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="leading-snug">{label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
