const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

// The dataset stores 0 for an unknown budget; report that as null, not "$0".
export const formatBudget = (budget: number | null | undefined): string | null =>
  typeof budget === "number" && budget > 0 ? usdFormatter.format(budget) : null;

// genres / productionCompanies are JSON arrays of { name, id }.
export const parseJsonNames = (json: string | null | undefined): string[] => {
  if (!json) return [];
  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => (item as { name?: unknown })?.name)
      .filter((name): name is string => typeof name === "string");
  } catch {
    return [];
  }
};

// Empty strings in text columns mean "unknown".
export const emptyToNull = (value: string | null | undefined): string | null =>
  value ? value : null;
