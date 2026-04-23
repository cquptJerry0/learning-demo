export function normalizeKeywords(keywords: string[]) {
  return [...new Set(keywords.map((keyword) => keyword.trim()).filter(Boolean))];
}

export function serializeKeywords(keywords: string[]) {
  return JSON.stringify(normalizeKeywords(keywords));
}

export function deserializeKeywords(raw: string) {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return normalizeKeywords(
      parsed.filter((value): value is string => typeof value === "string"),
    );
  } catch {
    return [];
  }
}
