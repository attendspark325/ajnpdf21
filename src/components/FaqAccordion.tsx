import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ToolFaq } from '../data/toolsData';

export function FaqAccordion({ faqs }: { faqs: ToolFaq[] }) {
  // Render all FAQ answers visible by default in both prerendered HTML and live browser,
  // while keeping every item keyboard-accessible and collapsible.
  const [openIndices, setOpenIndices] = useState<Set<number>>(
    () => new Set(faqs.map((_, idx) => idx))
  );

  const allOpen = openIndices.size === faqs.length;

  const toggleIndex = (idx: number) => {
    setOpenIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (allOpen) {
      setOpenIndices(new Set());
    } else {
      setOpenIndices(new Set(faqs.map((_, idx) => idx)));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs font-medium text-gray-600 hover:text-brand transition-colors px-2 py-1 rounded-lg"
        >
          {allOpen ? 'Collapse all' : 'Expand all'}
        </button>
      </div>

      <div className="divide-y divide-gray-200 bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        {faqs.map((faq, idx) => {
          const isOpen = openIndices.has(idx);
          const buttonId = `faq-btn-${idx}`;
          const panelId = `faq-panel-${idx}`;

          return (
            <div key={faq.question}>
              <button
                id={buttonId}
                type="button"
                onClick={() => toggleIndex(idx)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="w-full min-h-[52px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-gray-50 transition-colors"
              >
                <span className="text-base font-medium text-gray-900">{faq.question}</span>
                <span
                  className={`text-gray-500 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                >
                  <ChevronDown className="w-5 h-5" aria-hidden="true" />
                </span>
              </button>

              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className={`grid transition-all duration-200 ease-out overflow-hidden ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="px-5 sm:px-6 pb-5 pt-1 text-sm text-gray-600 leading-relaxed">
                    {faq.answer}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
