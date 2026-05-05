'use client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

type Contribution = { feature: string; value: number }

type ShapWaterfallProps = {
  contributions: Contribution[]
  baseValue?: number
  title?: string
}

export default function ShapWaterfall({ contributions, baseValue = 0, title = 'SHAP Waterfall' }: ShapWaterfallProps) {
  if (!contributions || contributions.length === 0) return null

  // Sort by absolute value descending for waterfall effect
  const sorted = [...contributions].sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 15)
  const data = sorted.map((c) => ({
    name: c.feature.length > 20 ? c.feature.slice(0, 18) + '…' : c.feature,
    fullName: c.feature,
    value: c.value,
    absValue: Math.abs(c.value),
    fill: c.value >= 0 ? '#06b6d4' : '#f97316',
  }))

  return (
    <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-4">
      <h4 className="text-sm font-semibold mb-3">{title}</h4>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 80, bottom: 5 }}
          >
            <XAxis type="number" stroke="#64748b" tick={{ fontSize: 10 }} />
            <YAxis
              type="category"
              dataKey="name"
              stroke="#64748b"
              tick={{ fontSize: 10 }}
              width={75}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569' }}
              formatter={(val: number, _: string, props: any) => [
                `${val >= 0 ? '+' : ''}${val.toFixed(4)}`,
                props.payload.fullName,
              ]}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={20}>
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {baseValue !== undefined && baseValue !== null && (
        <div className="text-xs text-slate-500 mt-1">
          Base value: {Array.isArray(baseValue) ? baseValue.map((v: number) => Number(v).toFixed(4)).join(', ') : Number(baseValue).toFixed(4)}
        </div>
      )}
    </div>
  )
}
