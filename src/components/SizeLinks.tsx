import { Link } from 'react-router-dom';
import { sizePagesOf, type SizePage } from '../data/sizePages';

export function SizeLinks({ kind, currentPath }: { kind: SizePage['kind']; currentPath?: string }) {
  const pages = sizePagesOf(kind);
  return (
    <nav aria-label={kind === 'compress' ? 'Compress PDF to a specific size' : 'Resize image to a specific size'} className="mt-6 pt-5 border-t border-gray-100">
      <p className="text-sm font-semibold text-gray-800 mb-2.5">{kind === 'compress' ? 'Compress PDF to a set size:' : 'Resize image to a set size:'}</p>
      <div className="flex flex-wrap gap-2">
        {pages.map((p) => (
          <Link
            key={p.path}
            to={p.path}
            aria-current={p.path === currentPath ? 'page' : undefined}
            className={`min-h-[40px] px-3.5 rounded-xl text-sm font-semibold inline-flex items-center border transition-colors ${
              p.path === currentPath ? 'bg-brand text-white border-brand' : 'bg-white text-gray-700 border-gray-300 hover:border-brand hover:text-brand'
            }`}
          >
            {p.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
