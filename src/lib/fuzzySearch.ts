import type { Scenario } from '../types/scenario';

export interface SearchResult {
  scenario: Scenario;
  score: number;
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function subsequenceScore(query: string, target: string): number {
  if (!query || !target) return 0;
  let qi = 0;
  let streak = 0;
  let total = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (target[ti] === query[qi]) {
      streak++;
      total += 1 + streak * 0.5;
      qi++;
    } else {
      streak = 0;
    }
  }
  return qi === query.length ? total / target.length : 0;
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return dp[a.length];
}

function tokenMatchesText(token: string, norm: string, words: string[]): boolean {
  if (token.length <= 2) {
    return words.some((w) => w.startsWith(token));
  }
  if (norm.includes(token)) return true;
  if (token.length === 3) {
    return words.some((w) => w.length === 4 && editDistance(token, w) === 1);
  }
  const maxDist = token.length >= 5 ? 2 : 1;
  return words.some((w) => editDistance(token, w) <= maxDist);
}

function scoreField(query: string, tokens: string[], text: string, weight: number): number {
  const norm = normalize(text);
  if (!norm) return 0;

  let score = 0;
  if (norm === query) score += 120;
  else if (norm.startsWith(query)) score += 90;
  else if (norm.includes(query)) score += 70;

  const words = norm.split(' ');
  const acronym = words.map((w) => w[0]).join('');
  if (acronym === query || acronym.startsWith(query)) score += 65;

  for (const token of tokens) {
    if (token.length === 1) {
      if (words.some((w) => w.startsWith(token))) score += 20;
    } else if (norm.includes(token)) {
      score += 24;
    } else {
      const bestDist = Math.min(...words.map((w) => editDistance(token, w)));
      if (bestDist === 1 && token.length >= 3) score += 14;
      else if (bestDist === 2 && token.length >= 5) score += 8;
    }
  }

  const sub = subsequenceScore(query.replace(/\s+/g, ''), norm.replace(/\s+/g, ''));
  if (sub > 0.25) score += Math.round(sub * 30);

  return score * weight;
}

export function fuzzySearchScenarios(scenarios: Scenario[], rawQuery: string): SearchResult[] {
  const query = normalize(rawQuery);
  if (!query) {
    return scenarios.map((scenario) => ({ scenario, score: 1 }));
  }
  const tokens = query.split(' ').filter(Boolean);

  return scenarios
    .filter((scenario) => {
      const combined = normalize(
        [scenario.title, scenario.category, scenario.summary, ...scenario.tags].join(' '),
      );
      const words = combined.split(' ');
      // Every typed token must match word-start, substring, or typo tolerance
      return tokens.every((tok) => tokenMatchesText(tok, combined, words));
    })
    .map((scenario) => {
      const titleScore = scoreField(query, tokens, scenario.title, 1.5);
      const tagScore = Math.max(0, ...scenario.tags.map((t) => scoreField(query, tokens, t, 1.25)));
      const catScore = scoreField(query, tokens, scenario.category, 0.8);
      const summaryScore = scoreField(query, tokens, scenario.summary, 0.6);
      const total = Math.round(titleScore + tagScore + catScore + summaryScore);
      return { scenario, score: total };
    })
    .filter((r) => r.score >= 14)
    .sort((a, b) => b.score - a.score);
}
