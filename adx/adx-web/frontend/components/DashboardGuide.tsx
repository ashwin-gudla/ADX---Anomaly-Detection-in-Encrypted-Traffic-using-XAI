'use client'
import { useState } from 'react'
import { FEATURE_DESCRIPTIONS, EXTERNAL_REVIEW_DESCRIPTIONS } from '../lib/constants'

export default function DashboardGuide() {
  const [open, setOpen] = useState(false)

  return (
    <div className="bg-slate-900/60 border border-slate-700 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full px-6 py-3 flex items-center justify-between text-left hover:bg-slate-800/50 transition-colors"
      >
        <span className="text-sm font-semibold">Dashboard Features Guide</span>
        <span className="text-slate-500 text-xs">{open ? '▼ Hide' : '▶ Show'}</span>
      </button>
      {open && (
        <div className="px-6 pb-6 pt-2 space-y-4 border-t border-slate-700 text-sm">
          <section>
            <h4 className="font-semibold text-slate-200 mb-2">Model Metrics (per model)</h4>
            <ul className="space-y-1 text-slate-400 text-xs">
              <li><strong className="text-slate-300">Accuracy:</strong> {FEATURE_DESCRIPTIONS.accuracy}</li>
              <li><strong className="text-slate-300">F1:</strong> {FEATURE_DESCRIPTIONS.f1}</li>
              <li><strong className="text-slate-300">ROC AUC:</strong> {FEATURE_DESCRIPTIONS.roc_auc}</li>
            </ul>
          </section>
          <section>
            <h4 className="font-semibold text-slate-200 mb-2">Batch Flow Analysis</h4>
            <ul className="space-y-1 text-slate-400 text-xs">
              <li><strong className="text-slate-300">Total Flows:</strong> {FEATURE_DESCRIPTIONS.total_flows}</li>
              <li><strong className="text-slate-300">Flagged:</strong> {FEATURE_DESCRIPTIONS.flagged}</li>
              <li><strong className="text-slate-300">Top 3 Explain:</strong> {FEATURE_DESCRIPTIONS.top_3_explain}</li>
              <li><strong className="text-slate-300">Top 5 Explain:</strong> {FEATURE_DESCRIPTIONS.top_5_explain}</li>
              <li><strong className="text-slate-300">Top Anomalous Flows:</strong> {FEATURE_DESCRIPTIONS.top_anomalous_flows}</li>
              <li><strong className="text-slate-300">Dominant Features (Batch):</strong> {FEATURE_DESCRIPTIONS.dominant_features}</li>
            </ul>
          </section>
          <section>
            <h4 className="font-semibold text-slate-200 mb-2">Dominant SHAP vs Global SHAP</h4>
            <div className="space-y-2 text-slate-400 text-xs">
              <p><strong className="text-slate-300">Dominant SHAP Summary (Batch-Specific):</strong> {EXTERNAL_REVIEW_DESCRIPTIONS.dominant_shap_summary}</p>
              <p><strong className="text-slate-300">Global SHAP Summary (Model-Level):</strong> {EXTERNAL_REVIEW_DESCRIPTIONS.global_shap_summary}</p>
              <p className="text-amber-400/90">Use Dominant SHAP to understand <em>this batch</em>; use Global SHAP to understand the <em>model overall</em>.</p>
            </div>
            <h4 className="font-semibold text-slate-200 mt-3 mb-2">Top 3 / Top 5 Explain</h4>
            <div className="space-y-1 text-slate-400 text-xs">
              <p><strong className="text-slate-300">Top 3 Explain:</strong> {EXTERNAL_REVIEW_DESCRIPTIONS.top_3_explain}</p>
              <p><strong className="text-slate-300">Top 5 Explain:</strong> {EXTERNAL_REVIEW_DESCRIPTIONS.top_5_explain}</p>
            </div>
          </section>
          <section>
            <h4 className="font-semibold text-slate-200 mb-2">Single Flow Explanation</h4>
            <ul className="space-y-1 text-slate-400 text-xs">
              <li><strong className="text-slate-300">SHAP Waterfall:</strong> {FEATURE_DESCRIPTIONS.shap_waterfall}</li>
              <li><strong className="text-slate-300">SHAP Force:</strong> {FEATURE_DESCRIPTIONS.shap_force}</li>
              <li><strong className="text-slate-300">Top Features per Class:</strong> {FEATURE_DESCRIPTIONS.top_features_per_class}</li>
            </ul>
          </section>
          <section>
            <h4 className="font-semibold text-slate-200 mb-2">Traffic Classes</h4>
            <p className="text-slate-400 text-xs">Non-Tor (benign), NonVPN, Tor, VPN. Anomaly score = 1 − P(Non-Tor); higher means more suspicious.</p>
          </section>
        </div>
      )}
    </div>
  )
}
