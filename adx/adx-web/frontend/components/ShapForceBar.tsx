'use client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

type Contribution = { feature: string; value: number }

type ShapForceBarProps = {
  contributions: Contribution[]
  title?: string
}

export default function ShapForceBar({ contributions, title = 'SHAP Force (Horizontal)' }: ShapForceBarProps) {
  if (!contributions || contributions.length === 0) return null

  const sorted = [...contributions].sort((a, b) => b.value - a.value).slice(0, 12)
  const data = sorted.map((c) => ({
    name: c.feature.length > 25 ? c.feature.slice(0, 23) + '…' : c.feature,
    fullName: c.feature,
    value: c.value,
    fill: c.value >= 0 ? '#22c55e' : '#ef4444',
  }))

  return (
    <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-4">
      <h4 className="text-sm font-semibold mb-3">{title}</h4>
      <div className="h-56">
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
                `${val >= 0 ? '+' : ''}${val.toFixed(4)}`,
                props.payload.fullName,
              ]}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={18}>
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex gap-4 text-xs text-slate-500 mt-1">
        <span><span className="inline-block w-3 h-3 rounded bg-green-500 mr-1" /> Pushes up</span>
        <span><span className="inline-block w-3 h-3 rounded bg-red-500 mr-1" /> Pushes down</span>
      </div>
    </div>
  )
}
