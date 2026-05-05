'use client'
import { useState, useEffect } from 'react'
import axios from 'axios'
import ShapWaterfall from './ShapWaterfall'
import ShapForceBar from './ShapForceBar'
import ShapSummaryBar from './ShapSummaryBar'
import { LABEL_MAP, FEATURE_DESCRIPTIONS } from '../lib/constants'

type ExplainPanelProps = {
  apiBase: string
}

export default function ExplainPanel({ apiBase }: ExplainPanelProps) {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [model, setModel] = useState('xgboost')
  const [globalSummary, setGlobalSummary] = useState<any>(null)
  const [globalModel, setGlobalModel] = useState('xgboost')

  useEffect(() => {
    async function loadGlobalSummary() {
      try {
        const res = await axios.get(`${apiBase}/api/shap/global-summary`, {
          params: { model: globalModel },
        })
        setGlobalSummary(res.data)
      } catch {
        setGlobalSummary({ error: 'No cached SHAP for this model' })
      }
    }
    loadGlobalSummary()
  }, [apiBase, globalModel])

  const handleExplain = async () => {
    setError(null)
    setResult(null)
    setLoading(true)

    try {
      const features = JSON.parse(input)
      const res = await axios.post(`${apiBase}/api/explain`, {
        features,
        model,
      })
      setResult(res.data)
    } catch (err: any) {
      if (err?.response) {
        setError(
          `Backend error (${err.response.status}): ${
            typeof err.response.data === 'string'
              ? err.response.data
              : JSON.stringify(err.response.data)
          }`,
        )
      } else if (err instanceof SyntaxError) {
        setError('Invalid JSON: please paste a valid JSON object')
      } else {
        setError('Request failed – check backend & JSON format')
      }
    } finally {
      setLoading(false)
    }
  }

  const handlePasteExample = () => {
    setInput(`{
  "Flow ID": "10.152.152.11-216.58.220.99-57158-443-6",
  "Src IP": "10.152.152.11",
  "Src Port": 57158,
  "Dst IP": "216.58.220.99",
  "Dst Port": 443,
  "Protocol": 6,
  "Timestamp": "24/07/2015 04:09:48 PM",
  "Flow Duration": 229,
  "Total Fwd Packet": 1,
  "Total Bwd packets": 1,
  "Total Length of Fwd Packet": 0,
  "Total Length of Bwd Packet": 0,
  "Fwd Packet Length Max": 0,
  "Fwd Packet Length Min": 0,
  "Fwd Packet Length Mean": 0.0,
  "Fwd Packet Length Std": 0.0,
  "Bwd Packet Length Max": 0,
  "Bwd Packet Length Min": 0,
  "Bwd Packet Length Mean": 0.0,
  "Bwd Packet Length Std": 0.0,
  "Flow Bytes/s": 0.0,
  "Flow Packets/s": 0.0087336244541484,
  "Flow IAT Mean": 229.0,
  "Flow IAT Std": 0.0,
  "Flow IAT Max": 229,
  "Flow IAT Min": 229,
  "Fwd IAT Total": 0,
  "Fwd IAT Mean": 0.0,
  "Fwd IAT Std": 0.0,
  "Fwd IAT Max": 0,
  "Fwd IAT Min": 0,
  "Bwd IAT Total": 0,
  "Bwd IAT Mean": 0.0,
  "Bwd IAT Std": 0.0,
  "Bwd IAT Max": 0,
  "Bwd IAT Min": 0,
  "Fwd PSH Flags": 0,
  "Bwd PSH Flags": 0,
  "Fwd URG Flags": 0,
  "Bwd URG Flags": 0,
  "Fwd Header Length": 20,
  "Bwd Header Length": 20,
  "Fwd Packets/s": 4366.8122270742,
  "Bwd Packets/s": 4366.8122270742,
  "Packet Length Min": 0,
  "Packet Length Max": 0,
  "Packet Length Mean": 0.0,
  "Packet Length Std": 0.0,
  "Packet Length Variance": 0.0,
  "FIN Flag Count": 2,
  "SYN Flag Count": 0,
  "RST Flag Count": 0,
  "PSH Flag Count": 0,
  "ACK Flag Count": 2,
  "URG Flag Count": 0,
  "CWE Flag Count": 0,
  "ECE Flag Count": 0,
  "Down/Up Ratio": 1,
  "Average Packet Size": 0.0,
  "Fwd Segment Size Avg": 0.0,
  "Bwd Segment Size Avg": 0.0,
  "Fwd Bytes/Bulk Avg": 0,
  "Fwd Packet/Bulk Avg": 0,
  "Fwd Bulk Rate Avg": 0,
  "Bwd Bytes/Bulk Avg": 0,
  "Bwd Packet/Bulk Avg": 0,
  "Bwd Bulk Rate Avg": 0,
  "Subflow Fwd Packets": 0,
  "Subflow Fwd Bytes": 0,
  "Subflow Bwd Packets": 0,
  "Subflow Bwd Bytes": 0,
  "FWD Init Win Bytes": 1892,
  "Bwd Init Win Bytes": 1047,
  "Fwd Act Data Pkts": 0,
  "Fwd Seg Size Min": 20,
  "Active Mean": 0,
  "Active Std": 0,
  "Active Max": 0,
  "Active Min": 0,
  "Idle Mean": 0.0,
  "Idle Std": 0.0,
  "Idle Max": 0.0,
  "Idle Min": 0.0,
  "Total_Flow_Bytes": 0,
  "Total_Flow_Packets": 2
}`)
  }

  const contributions = result?.contributions || []
  const baseValue = result?.base_values?.[0] ?? 0

  return (
    <div className="space-y-6">
      {/* Single flow explain - existing functionality */}
      <div className="bg-slate-900/60 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Single Flow Explanation</h3>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm"
          >
            <option value="xgboost">XGBoost</option>
            <option value="random_forest">Random Forest</option>
            <option value="gradient_boosting">Gradient Boosting</option>
            <option value="logreg">Logistic Regression</option>
            <option value="svm">SVM</option>
            <option value="perceptron">Perceptron</option>
          </select>
        </div>
        <p className="text-xs text-slate-500">{FEATURE_DESCRIPTIONS.single_flow_explain}</p>
        <textarea
          className="w-full h-48 bg-slate-950/70 border border-slate-700 rounded-xl p-3 text-sm font-mono text-slate-100 resize-none"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste a single JSON object with feature names and values..."
        />

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handlePasteExample}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium"
          >
            Paste example
          </button>
          <button
            type="button"
            onClick={handleExplain}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-medium"
          >
            {loading ? 'Explaining…' : 'Explain'}
          </button>
        </div>

        {error && (
          <pre className="text-sm text-red-400 bg-slate-950/70 border border-red-700/60 rounded-lg p-3 whitespace-pre-wrap">
            {error}
          </pre>
        )}

        {/* SHAP visualizations for local explanation */}
        {result && !error && contributions.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <ShapWaterfall contributions={contributions} baseValue={baseValue} />
            <ShapForceBar contributions={contributions} />
          </div>
        )}

        {/* Fallback: raw JSON when no contributions */}
        {result && !error && contributions.length === 0 && (
          <pre className="mt-4 text-xs bg-slate-950/70 border border-slate-700 rounded-lg p-3 overflow-auto max-h-80">
            {JSON.stringify(result, null, 2)}
          </pre>
        )}
      </div>

      {/* Global SHAP Summary */}
      <div className="bg-slate-900/60 border border-slate-700 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Global Model Explanation</h3>
          <select
            value={globalModel}
            onChange={(e) => setGlobalModel(e.target.value)}
            className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm"
          >
            <option value="xgboost">XGBoost</option>
            <option value="random_forest">Random Forest</option>
            <option value="gradient_boosting">Gradient Boosting</option>
          </select>
        </div>
        {globalSummary?.error ? (
          <div className="text-sm text-amber-500">{globalSummary.error}</div>
        ) : globalSummary?.summary_bar ? (
          <>
            <p className="text-xs text-slate-500 mb-3">{FEATURE_DESCRIPTIONS.global_shap_summary}</p>
            <ShapSummaryBar summary={globalSummary.summary_bar} />
            {globalSummary.top_features_per_class && (
              <div className="mt-4 space-y-2">
                <h4 className="text-sm font-semibold">Top Features per Traffic Class</h4>
                <p className="text-xs text-slate-500 mb-2">{FEATURE_DESCRIPTIONS.top_features_per_class}</p>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(globalSummary.top_features_per_class).map(([cls, features]: [string, any]) => (
                    <div key={cls} className="bg-slate-800/60 rounded-lg p-3">
                      <div className="text-xs text-cyan-400 mb-2">{LABEL_MAP[cls] ?? `Class ${cls}`}</div>
                      <ul className="text-xs space-y-1">
                        {features?.slice(0, 5).map((f: any, i: number) => (
                          <li key={i}>{f.feature}: {f.mean_abs_shap.toFixed(4)}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-sm text-slate-500">Loading global SHAP summary…</div>
        )}
      </div>
    </div>
  )
}
