// Shared constants for ADX Dashboard

export const LABEL_MAP: Record<string, string> = {
  '0': 'Non-Tor',
  '1': 'NonVPN',
  '2': 'Tor',
  '3': 'VPN',
}

/** Dashboard feature descriptions for tooltips and help text */
export const FEATURE_DESCRIPTIONS = {
  // Batch Flow Analysis
  total_flows: 'Total number of network flows in the uploaded CSV that were processed.',
  flagged: 'Number of flows predicted as non-benign (Tor, VPN, or NonVPN) with anomaly score ≥ 50%.',
  top_3_explain: 'Percentage of total SHAP importance explained by the top 3 dominant features. Higher values mean fewer features drive most of the anomaly pattern.',
  top_5_explain: 'Percentage of total SHAP importance explained by the top 5 dominant features. Indicates how concentrated or spread the anomaly drivers are.',
  top_anomalous_flows: 'Flows ranked by anomaly score (1 − P(Non-Tor)). Higher score = more likely non-benign traffic.',
  dominant_features: 'Features that most influence anomaly predictions in this batch. Computed from aggregate SHAP over the top anomalous flows. Batch-specific.',

  // Global SHAP
  global_shap_summary: 'Model-level feature importance: mean absolute SHAP across a reference dataset. Shows which features the model uses most overall. Static per model.',
  top_features_per_class: 'Top 5 most important features for predicting each traffic class. Shows which features help distinguish Non-Tor, NonVPN, Tor, and VPN.',

  // Single Flow
  shap_waterfall: 'Per-flow explanation: how each feature pushes the prediction up (positive) or down (negative) from the base value.',
  shap_force: 'Same as waterfall, with green bars = pushing toward predicted class, red = pushing away.',
  single_flow_explain: 'Paste a JSON object with flow features to get per-flow SHAP explanations.',

  // Model Metrics
  accuracy: 'Proportion of correct predictions (TP+TN) out of all predictions.',
  f1: 'Harmonic mean of precision and recall. Balances false positives and false negatives.',
  roc_auc: 'Area under ROC curve. Measures how well the model ranks positive vs negative classes (1.0 = perfect).',
}

/**
 * Descriptions for external review / documentation
 */
export const EXTERNAL_REVIEW_DESCRIPTIONS = {
  top_3_explain: 'The percentage of total SHAP importance attributable to the top 3 dominant features in the batch. Computed as (sum of mean |SHAP| for top 3 features) / (sum for all features) × 100. Higher values indicate that a small number of features drive most of the anomaly signal in the batch.',
  top_5_explain: 'Same as Top 3 Explain but for the top 5 dominant features. Helps assess whether anomaly drivers are concentrated (few features) or distributed (many features).',

  dominant_shap_summary: 'Dominant SHAP Summary (Batch-Specific). Computed from the top anomalous flows in the uploaded CSV. Aggregates mean absolute SHAP values across those flows and ranks features by importance. Reflects which features most influenced the model to predict non-benign (Tor/VPN/NonVPN) for this specific batch. Changes with each CSV upload. Use this to interpret traffic patterns in the uploaded data.',

  global_shap_summary: 'Global SHAP Summary (Model-Level). Computed from a pre-cached reference dataset used during model training. Shows mean absolute SHAP per feature across many samples, representing overall model behavior. Does not change with user input. Use this to understand which features the model relies on in general, regardless of the current batch.',
}
