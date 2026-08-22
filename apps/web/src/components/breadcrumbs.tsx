import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-400">
      <Link href="/" className="flex items-center gap-1 hover:text-slate-200 transition">
        <Home className="h-3.5 w-3.5" />
        <span>Home</span>
      </Link>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <div key={index} className="flex items-center space-x-2">
            <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
            {isLast || !item.href ? (
              <span className="font-medium text-sky-400" aria-current="page">
                {item.label}
              </span>
            ) : (
              <Link href={item.href} className="hover:text-slate-200 transition">
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
