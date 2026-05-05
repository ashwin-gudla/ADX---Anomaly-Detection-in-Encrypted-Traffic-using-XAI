import Link from 'next/link'
export default function Home(){
  return (
    <div className="max-w-4xl mx-auto text-center py-20">
      <h1 className="text-4xl font-extrabold mb-6">ADX — Encrypted Traffic XAI Dashboard</h1>
      <p className="mb-8 text-lg text-slate-300">Interactive SHAP, model comparison, live simulation.</p>
      <div className="space-x-4">
        <Link href="/dashboard" className="px-6 py-3 bg-gradient-to-r from-cyan-400 to-purple-500 text-slate-900 rounded-lg font-semibold">Open Dashboard</Link>
      </div>
    </div>
  )
}
