'use client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

type SummaryItem = { feature: string; mean_abs_shap: number }

type ShapSummaryBarProps = {
  summary: SummaryItem[]
  title?: string
  topN?: number
}

export default function ShapSummaryBar({
  summary,
  title = 'Global SHAP Summary (Mean |SHAP|)',
  topN = 15,
}: ShapSummaryBarProps) {
  if (!summary || summary.length === 0) return null

  const data = summary.slice(0, topN).map((s) => ({
    name: s.feature.length > 22 ? s.feature.slice(0, 20) + '…' : s.feature,
    fullName: s.feature,
    value: s.mean_abs_shap,
  }))

  return (
    <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-4">
      <h4 className="text-sm font-semibold mb-3">{title}</h4>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
          >
            <XAxis type="number" stroke="#64748b" tick={{ fontSize: 10 }} />
            <YAxis
              type="category"
              dataKey="name"
              stroke="#64748b"
              tick={{ fontSize: 10 }}
              width={95}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
              formatter={(val: number, _: string, props: any) => [
                val.toFixed(4),
                props.payload.fullName,
              ]}
            />
            <Bar
              dataKey="value"
              fill="#8b5cf6"
              radius={[0, 4, 4, 0]}
              maxBarSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
