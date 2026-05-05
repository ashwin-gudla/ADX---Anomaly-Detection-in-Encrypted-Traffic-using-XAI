import { FEATURE_DESCRIPTIONS } from '../lib/constants'

export default function ModelCard({ name, metrics }: { name: string; metrics: any }) {
  return (
    <div className="p-4 bg-slate-800 rounded-xl shadow-lg">
      <h3 className="font-semibold text-lg mb-2 first-letter:uppercase">{name.replace('_', ' ')}</h3>
      <div className="text-sm text-slate-300 space-y-1">
        <div title={FEATURE_DESCRIPTIONS.accuracy}>Accuracy: {metrics?.accuracy != null ? metrics.accuracy.toFixed(3) : 'n/a'}</div>
        <div title={FEATURE_DESCRIPTIONS.f1}>F1: {metrics?.f1 != null ? metrics.f1.toFixed(3) : 'n/a'}</div>
        <div title={FEATURE_DESCRIPTIONS.roc_auc}>ROC AUC: {metrics?.roc_auc != null ? metrics.roc_auc.toFixed(3) : 'n/a'}</div>
      </div>
    </div>
  )
}
