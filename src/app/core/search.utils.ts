/** Lightweight client-side typo correction for dashboard search. */

export function levenshtein(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const prev = new Array<number>(t.length + 1);
  const cur = new Array<number>(t.length + 1);
  for (let j = 0; j <= t.length; j += 1) prev[j] = j;
  for (let i = 1; i <= s.length; i += 1) {
    cur[0] = i;
    for (let j = 1; j <= t.length; j += 1) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= t.length; j += 1) prev[j] = cur[j];
  }
  return prev[t.length];
}

/**
 * Suggest close matches for a query that returned no results.
 * Matches on the whole string or on any word token so "adeola furnitur" suggests
 * "Adeola Furniture Stores" and "inv=0002" suggests "INV-0002".
 */
export function suggestCorrections(query: string, candidates: string[], limit = 4): string[] {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const clean = new Set<string>();
  const scored: { value: string; score: number }[] = [];
  const seen = new Set<string>();
  const qCompact = q.replace(/[^a-z0-9]/g, '');

  for (const raw of candidates) {
    const candidate = String(raw || '').trim();
    if (!candidate) continue;
    const lower = candidate.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);

    let best = 99;
    // Whole-string distance (allow small typos proportional to length)
    const wholeDist = levenshtein(qCompact, lower.replace(/[^a-z0-9]/g, ''));
    const wholeAllowed = Math.max(1, Math.min(3, Math.floor(qCompact.length / 3)));
    if (wholeDist <= wholeAllowed) best = wholeDist;

    // Token-level: compare the query against each word of the candidate
    for (const token of lower.split(/\s+/)) {
      if (token.startsWith(q) && q.length >= 2) best = Math.min(best, 0.4);
      const d = levenshtein(q, token);
      const allowed = q.length <= 3 ? 1 : q.length <= 6 ? 2 : 3;
      if (d <= allowed) best = Math.min(best, d);
    }
    // Any word of the query matching a word of the candidate
    for (const qt of q.split(/\s+/)) {
      if (qt.length < 3) continue;
      for (const token of lower.split(/\s+/)) {
        const d = levenshtein(qt, token);
        const allowed = qt.length <= 4 ? 1 : 2;
        if (d <= allowed) best = Math.min(best, d + 0.2);
      }
    }

    if (best <= 3) {
      scored.push({ value: candidate, score: best });
    }
  }

  return scored
    .sort((a, b) => a.score - b.score || a.value.localeCompare(b.value))
    .map((item) => {
      clean.add(item.value);
      return item.value;
    })
    .filter((value, index, arr) => arr.indexOf(value) === index)
    .slice(0, limit);
}
