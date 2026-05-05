'use client'
import { useEffect, useState } from 'react'
import axios from 'axios'
import ModelCard from '../../components/ModelCard'
import ExplainPanel from '../../components/ExplainPanel'
import BatchFlowPanel from '../../components/BatchFlowPanel'
import DashboardGuide from '../../components/DashboardGuide'

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || 'http://127.0.0.1:8000'

export default function Dashboard() {
  const [metrics, setMetrics] = useState<any>(null)
  const [metricsError, setMetricsError] = useState<string | null>(null)

  useEffect(() => {
    async function loadMetrics() {
      try {
        const res = await axios.get(`${API_BASE}/api/metrics`)
        setMetrics(res.data)
      } catch (err: any) {
        console.error('Error loading metrics', err)
        setMetricsError('Failed to load metrics from backend')
      }
    }
    loadMetrics()
  }, [])

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <header className="flex items-center justify-between py-6">
        <h2 className="text-2xl font-semibold">Model Dashboard</h2>
      </header>

      <DashboardGuide />

      <section className="grid grid-cols-3 gap-4">
        {metricsError && <div className="col-span-3 text-red-400">{metricsError}</div>}

        {!metrics && !metricsError && <div>Loading metrics...</div>}

        {metrics &&
          Object.entries(metrics).map(([k, v]: any) => (
            <ModelCard key={k} name={k} metrics={v} />
          ))}
      </section>

      <section className="mt-8 space-y-6">
        <BatchFlowPanel apiBase={API_BASE} />
        <ExplainPanel apiBase={API_BASE} />
      </section>
    </div>
  )
}
