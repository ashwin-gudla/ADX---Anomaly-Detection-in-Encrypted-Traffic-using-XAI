'use client'
import { useState, useRef } from 'react'
import axios from 'axios'
import { LABEL_MAP, FEATURE_DESCRIPTIONS } from '../lib/constants'

type BatchFlowPanelProps = {
  apiBase: string
}

export default function BatchFlowPanel({ apiBase }: BatchFlowPanelProps) {
  const [file, setFile] = useState<File | null>(null)
  const [topN, setTopN] = useState(5)
  const [model, setModel] = useState('xgboost')
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    setFile(f || null)
    setError(null)
  }

  const handleAnalyze = async () => {
    if (!file) {
      setError('Please select a CSV file')
      return
    }
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('top_n', String(topN))
      formData.append('model', model)
      formData.append('max_rows', '1000')
      const res = await axios.post(`${apiBase}/api/batch`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setResult(res.data)
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'Batch analysis failed'
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-slate-900/60 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-xl">
      <h3 className="text-lg font-semibold">Batch Flow Analysis</h3>
      <p className="text-sm text-slate-400">
        Upload a CSV of flows. ADX will rank top anomalous flows and show dominant features.
      </p>

      <div className="flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs text-slate-500 mb-1">CSV File</label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="block w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-indigo-600 file:text-white"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Top N</label>
          <select
            value={topN}
            onChange={(e) => setTopN(Number(e.target.value))}
            className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm"
          >
            {[3, 5, 10, 20].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Model</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm"
          >
            <option value="xgboost">XGBoost</option>
            <option value="random_forest">Random Forest</option>
            <option value="gradient_boosting">Gradient Boosting</option>
          </select>
        </div>
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-medium"
        >
          {loading ? 'Analyzing…' : 'Analyze Batch'}
        </button>
      </div>

      {error && (
        <pre className="text-sm text-red-400 bg-slate-950/70 border border-red-700/60 rounded-lg p-3 whitespace-pre-wrap">
          {error}
        </pre>
      )}

      {result && (
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-800/80 rounded-lg p-3" title={FEATURE_DESCRIPTIONS.total_flows}>
              <div className="text-xs text-slate-500">Total Flows</div>
              <div className="text-xl font-bold text-cyan-400">{result.total_flows}</div>
            </div>
            <div className="bg-slate-800/80 rounded-lg p-3" title={FEATURE_DESCRIPTIONS.flagged}>
              <div className="text-xs text-slate-500">Flagged</div>
              <div className="text-xl font-bold text-amber-400">{result.flagged_count}</div>
            </div>
            <div className="bg-slate-800/80 rounded-lg p-3" title={FEATURE_DESCRIPTIONS.top_3_explain}>
              <div className="text-xs text-slate-500">Top 3 Explain</div>
              <div className="text-xl font-bold text-purple-400">
                {result.feature_importance_summary?.top_3_explain_pct ?? '—'}%
              </div>
            </div>
            <div className="bg-slate-800/80 rounded-lg p-3" title={FEATURE_DESCRIPTIONS.top_5_explain}>
              <div className="text-xs text-slate-500">Top 5 Explain</div>
              <div className="text-xl font-bold text-purple-400">
                {result.feature_importance_summary?.top_5_explain_pct ?? '—'}%
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">Top {topN} Most Suspicious Flows</h4>
            <p className="text-xs text-slate-500 mb-2">{FEATURE_DESCRIPTIONS.top_anomalous_flows}</p>
            <div className="space-y-2 max-h-64 overflow-auto">
              {result.top_anomalous_flows?.map((f: any) => (
                <div
                  key={f.row_index}
                  className="bg-slate-800/60 rounded-lg p-3 border border-slate-700/50"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-xs text-cyan-400">#{f.rank} Row {f.row_index}</span>
                    <span className="text-amber-400 font-semibold">
                      Score: {(f.anomaly_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Predicted: {LABEL_MAP[String(f.predicted_class)] ?? `Class ${f.predicted_class}`}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">Dominant Features (Aggregate SHAP)</h4>
            <p className="text-xs text-slate-500 mb-2">{FEATURE_DESCRIPTIONS.dominant_features}</p>
            <div className="space-y-2">
              {result.dominant_features?.slice(0, 10).map((d: any, i: number) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 w-48 truncate" title={d.feature}>
                    {d.feature}
                  </span>
                  <div className="flex-1 bg-slate-700 rounded h-2">
                    <div
                      className="h-2 rounded bg-gradient-to-r from-cyan-400 to-purple-500"
                      style={{
                        width: `${Math.min(100, (d.mean_abs_shap / (result.dominant_features[0]?.mean_abs_shap || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs text-slate-500 w-16">{d.mean_abs_shap.toFixed(4)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
