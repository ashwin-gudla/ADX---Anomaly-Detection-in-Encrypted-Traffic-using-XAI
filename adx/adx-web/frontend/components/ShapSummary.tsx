// frontend/components/ShapSummary.tsx
export default function ShapSummary() {
    // static demo bars — replace with real data from API later
    const demo = [
      { name: 'packet_length', val: 0.32 },
      { name: 'flow_duration', val: 0.22 },
      { name: 'tls_records', val: 0.18 },
      { name: 'src_entropy', val: 0.12 },
      { name: 'dst_entropy', val: 0.08 },
    ];
  
    return (
      <div>
        {demo.map((d) => (
          <div key={d.name} className="mb-3">
            <div className="flex justify-between text-sm text-slate-300">
              <span>{d.name}</span>
              <span>{(d.val*100).toFixed(0)}%</span>
            </div>
            <div className="mt-1 bg-slate-700 rounded h-3">
              <div className="h-3 rounded bg-gradient-to-r from-cyan-400 to-purple-500" style={{ width: `${d.val*100}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  