// components/Header.tsx
import Link from 'next/link';

export default function Header() {
  return (
    <header className="flex items-center justify-between">
      <div>
        <h4 className="text-lg font-bold text-cyan-300">ADX</h4>
        <div className="text-sm text-slate-400">Encrypted Traffic Anomaly Detection — Demo</div>
      </div>
      <nav className="space-x-4">
        <Link href="/" className="text-slate-200 hover:text-white">
          Home
        </Link>
        <Link href="/dashboard" className="text-slate-200 hover:text-white">
          Dashboard
        </Link>
      </nav>
    </header>
  );
}
