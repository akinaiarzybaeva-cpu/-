import { Link } from 'react-router-dom';
import { House } from 'lucide-react';

/** Логотип BuildPro. light — для тёмного фона. */
export default function Logo({ light = true, className = '' }) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="BuildPro — на главную">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-navy shadow-md shadow-accent/30 transition-transform duration-300 group-hover:-rotate-6">
        <House size={22} strokeWidth={2.4} />
      </span>
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy'}`}>
        Build<span className="text-accent">Pro</span>
      </span>
    </Link>
  );
}
