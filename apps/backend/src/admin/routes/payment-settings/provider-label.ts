const LABELS: Record<string, string> = {
  pp_system_default: "Manual payment",
  pp_cod_offline: "Cash on delivery",
  pp_instapay_offline: "InstaPay",
};

/** Admin-facing name for a payment provider id; unknown providers keep their id. */
export const providerLabel = (id: string) => LABELS[id] ?? id;

export const knownProviders = Object.keys(LABELS);
