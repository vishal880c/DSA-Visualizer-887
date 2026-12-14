import type { AlgorithmStep, StringAlgorithm, StringStepState } from './types';

function computeLPS(pattern: string): number[] {
  const lps = new Array(pattern.length).fill(0);
  let len = 0;
  let i = 1;
  while (i < pattern.length) {
    if (pattern[i] === pattern[len]) {
      len += 1;
      lps[i] = len;
      i += 1;
    } else if (len !== 0) {
      len = lps[len - 1];
    } else {
      lps[i] = 0;
      i += 1;
    }
  }
  return lps;
}

export function makeStringIdleStep(
  text: string,
  pattern: string,
  algorithm: StringAlgorithm,
): AlgorithmStep<StringStepState> {
  const lpsTable = algorithm === 'kmp' && pattern ? computeLPS(pattern) : [];
  return {
    id: 0,
    description:
      algorithm === 'palindrome'
        ? `Two-Pointer Palindrome ready for "${text}". Click Run to check symmetry.`
        : `${algorithm === 'kmp' ? 'KMP' : 'Rabin-Karp'} ready to search "${pattern}" inside "${text}".`,
    state: {
      algorithm,
      text,
      pattern,
      textIndex: null,
      patternIndex: null,
      windowStart: null,
      windowEnd: null,
      matchedRanges: [],
      lpsTable,
      textHash: null,
      patternHash: null,
      spuriousHit: false,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `Text len=${text.length}${algorithm !== 'palindrome' ? ` · Pattern="${pattern}"` : ''}`,
    tone: 'idle',
    variables: { textLen: text.length, patternLen: pattern.length },
  };
}

export function buildStringSteps(
  rawText: string,
  rawPattern: string,
  algorithm: StringAlgorithm,
): AlgorithmStep<StringStepState>[] {
  const text = (rawText || 'ABABDABACDABABCABAB').slice(0, 22);
  const pattern = (rawPattern || 'ABABCABAB').slice(0, 10);
  const steps: AlgorithmStep<StringStepState>[] = [];
  let stepId = 0;

  if (algorithm === 'palindrome') {
    let l = 0;
    let r = text.length - 1;
    const matchedRanges: [number, number][] = [];
    while (l < r) {
      const same = text[l].toLowerCase() === text[r].toLowerCase();
      steps.push({
        id: stepId++,
        description: same
          ? `Match at pointers left=${l} ('${text[l]}') == right=${r} ('${text[r]}').`
          : `Mismatch at left=${l} ('${text[l]}') != right=${r} ('${text[r]}') — not a palindrome.`,
        state: {
          algorithm,
          text,
          pattern: '',
          textIndex: l,
          patternIndex: r,
          windowStart: l,
          windowEnd: r,
          matchedRanges: [...matchedRanges],
          lpsTable: [],
          textHash: null,
          patternHash: null,
          spuriousHit: !same,
        },
        activeLineJava: 4,
        activeLinePython: 4,
        stateSummary: `Checking s[${l}] vs s[${r}]`,
        tone: same ? 'compare' : 'delete',
        variables: { left: l, right: r, leftChar: text[l], rightChar: text[r] },
      });
      if (!same) return steps;
      matchedRanges.push([l, l], [r, r]);
      l += 1;
      r -= 1;
    }

    steps.push({
      id: stepId++,
      description: `"${text}" is a valid Palindrome!`,
      state: {
        algorithm,
        text,
        pattern: '',
        textIndex: null,
        patternIndex: null,
        windowStart: null,
        windowEnd: null,
        matchedRanges: [[0, text.length - 1]],
        lpsTable: [],
        textHash: null,
        patternHash: null,
        spuriousHit: false,
      },
      activeLineJava: 7,
      activeLinePython: 6,
      stateSummary: `Palindrome verified (length ${text.length})`,
      tone: 'found',
      variables: { result: 'true' },
    });
    return steps;
  }

  if (pattern.length === 0 || pattern.length > text.length) {
    return [makeStringIdleStep(text, pattern, algorithm)];
  }

  if (algorithm === 'kmp') {
    const lps = computeLPS(pattern);
    steps.push({
      id: stepId++,
      description: `Precomputed LPS (Longest Proper Prefix-Suffix) table for "${pattern}": [${lps.join(', ')}].`,
      state: {
        algorithm,
        text,
        pattern,
        textIndex: 0,
        patternIndex: 0,
        windowStart: 0,
        windowEnd: pattern.length - 1,
        matchedRanges: [],
        lpsTable: lps,
        textHash: null,
        patternHash: null,
        spuriousHit: false,
      },
      activeLineJava: 2,
      activeLinePython: 2,
      stateSummary: `LPS = [${lps.join(', ')}]`,
      tone: 'active',
      variables: { lps: `[${lps.join(',')}]`, i: 0, j: 0 },
    });

    let i = 0;
    let j = 0;
    const matchedRanges: [number, number][] = [];
    let guard = 0;

    while (i < text.length && guard < 180) {
      guard += 1;
      const winStart = i - j;
      if (text[i] === pattern[j]) {
        steps.push({
          id: stepId++,
          description: `Match text[${i}] ('${text[i]}') == pat[${j}] ('${pattern[j]}'). Advance i=${i + 1}, j=${j + 1}.`,
          state: {
            algorithm,
            text,
            pattern,
            textIndex: i,
            patternIndex: j,
            windowStart: winStart,
            windowEnd: winStart + pattern.length - 1,
            matchedRanges: [...matchedRanges],
            lpsTable: lps,
            textHash: null,
            patternHash: null,
            spuriousHit: false,
          },
          activeLineJava: 5,
          activeLinePython: 5,
          stateSummary: `i=${i}, j=${j} · matches=${matchedRanges.length}`,
          tone: 'compare',
          variables: { i, j, char: text[i], matches: matchedRanges.length },
        });
        i += 1;
        j += 1;
        if (j === pattern.length) {
          const foundAt = i - j;
          matchedRanges.push([foundAt, foundAt + pattern.length - 1]);
          steps.push({
            id: stepId++,
            description: `Full pattern match found at index ${foundAt}! Reset j = lps[${j - 1}] = ${lps[j - 1]}.`,
            state: {
              algorithm,
              text,
              pattern,
              textIndex: i - 1,
              patternIndex: j - 1,
              windowStart: foundAt,
              windowEnd: foundAt + pattern.length - 1,
              matchedRanges: [...matchedRanges],
              lpsTable: lps,
              textHash: null,
              patternHash: null,
              spuriousHit: false,
            },
            activeLineJava: 6,
            activeLinePython: 6,
            stateSummary: `Found "${pattern}" at index ${foundAt}`,
            tone: 'found',
            variables: { foundIndex: foundAt, nextJ: lps[j - 1] },
          });
          j = lps[j - 1];
        }
      } else {
        const nextJ = j !== 0 ? lps[j - 1] : 0;
        steps.push({
          id: stepId++,
          description:
            j !== 0
              ? `Mismatch text[${i}] ('${text[i]}') != pat[${j}] ('${pattern[j]}'). Jump j -> lps[${j - 1}] = ${nextJ} (no backtrack on text).`
              : `Mismatch text[${i}] ('${text[i]}') != pat[0] ('${pattern[0]}'). Advance i -> ${i + 1}.`,
          state: {
            algorithm,
            text,
            pattern,
            textIndex: i,
            patternIndex: j,
            windowStart: winStart,
            windowEnd: winStart + pattern.length - 1,
            matchedRanges: [...matchedRanges],
            lpsTable: lps,
            textHash: null,
            patternHash: null,
            spuriousHit: false,
          },
          activeLineJava: 8,
          activeLinePython: 8,
          stateSummary: `Mismatch at i=${i}, j=${j}`,
          tone: 'swap',
          variables: { i, j, nextJ },
        });
        if (j !== 0) j = nextJ;
        else i += 1;
      }
    }

    steps.push({
      id: stepId++,
      description:
        matchedRanges.length > 0
          ? `KMP search complete! Found ${matchedRanges.length} occurrence(s) at [${matchedRanges.map((r) => r[0]).join(', ')}].`
          : `KMP search complete! Pattern "${pattern}" not found in text.`,
      state: {
        algorithm,
        text,
        pattern,
        textIndex: null,
        patternIndex: null,
        windowStart: null,
        windowEnd: null,
        matchedRanges,
        lpsTable: lps,
        textHash: null,
        patternHash: null,
        spuriousHit: false,
      },
      activeLineJava: 11,
      activeLinePython: 10,
      stateSummary: `Matches: ${matchedRanges.length}`,
      tone: matchedRanges.length > 0 ? 'found' : 'delete',
      variables: { totalMatches: matchedRanges.length },
    });
    return steps;
  }

  // Rabin-Karp Rolling Hash (mod 101, base 256)
  const base = 256;
  const mod = 101;
  const m = pattern.length;
  const n = text.length;
  let h = 1;
  for (let i = 0; i < m - 1; i++) h = (h * base) % mod;

  let pHash = 0;
  let tHash = 0;
  for (let i = 0; i < m; i++) {
    pHash = (base * pHash + pattern.charCodeAt(i)) % mod;
    tHash = (base * tHash + text.charCodeAt(i)) % mod;
  }

  const matchedRanges: [number, number][] = [];
  steps.push({
    id: stepId++,
    description: `Computed pattern hash = ${pHash} (mod ${mod}) and initial window [0..${m - 1}] hash = ${tHash}.`,
    state: {
      algorithm,
      text,
      pattern,
      textIndex: 0,
      patternIndex: 0,
      windowStart: 0,
      windowEnd: m - 1,
      matchedRanges: [],
      lpsTable: [],
      textHash: tHash,
      patternHash: pHash,
      spuriousHit: false,
    },
    activeLineJava: 3,
    activeLinePython: 3,
    stateSummary: `pHash=${pHash}, tHash=${tHash}`,
    tone: 'active',
    variables: { pHash, tHash, mod },
  });

  for (let i = 0; i <= n - m; i++) {
    const substr = text.slice(i, i + m);
    if (pHash === tHash) {
      const exact = substr === pattern;
      if (exact) matchedRanges.push([i, i + m - 1]);
      steps.push({
        id: stepId++,
        description: exact
          ? `Hash match (${tHash} == ${pHash}) and exact substring "${substr}" verified at index ${i}!`
          : `Spurious hash collision (${tHash} == ${pHash}) at index ${i}: "${substr}" != "${pattern}".`,
        state: {
          algorithm,
          text,
          pattern,
          textIndex: i,
          patternIndex: 0,
          windowStart: i,
          windowEnd: i + m - 1,
          matchedRanges: [...matchedRanges],
          lpsTable: [],
          textHash: tHash,
          patternHash: pHash,
          spuriousHit: !exact,
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: exact ? `Match at ${i}` : `Spurious hit at ${i}`,
        tone: exact ? 'found' : 'delete',
        variables: { window: `[${i}..${i + m - 1}]`, tHash, pHash, exact: String(exact) },
      });
    } else {
      steps.push({
        id: stepId++,
        description: `Window [${i}..${i + m - 1}] ("${substr}") hash ${tHash} != ${pHash} — skip in O(1).`,
        state: {
          algorithm,
          text,
          pattern,
          textIndex: i,
          patternIndex: null,
          windowStart: i,
          windowEnd: i + m - 1,
          matchedRanges: [...matchedRanges],
          lpsTable: [],
          textHash: tHash,
          patternHash: pHash,
          spuriousHit: false,
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Slide window [${i}..${i + m - 1}]`,
        tone: 'compare',
        variables: { window: `[${i}..${i + m - 1}]`, tHash, pHash },
      });
    }

    if (i < n - m) {
      tHash = (base * (tHash - text.charCodeAt(i) * h) + text.charCodeAt(i + m)) % mod;
      if (tHash < 0) tHash += mod;
    }
  }

  steps.push({
    id: stepId++,
    description: `Rabin-Karp complete! Found ${matchedRanges.length} match(es).`,
    state: {
      algorithm,
      text,
      pattern,
      textIndex: null,
      patternIndex: null,
      windowStart: null,
      windowEnd: null,
      matchedRanges,
      lpsTable: [],
      textHash: tHash,
      patternHash: pHash,
      spuriousHit: false,
    },
    activeLineJava: 8,
    activeLinePython: 7,
    stateSummary: `Matches: ${matchedRanges.length}`,
    tone: matchedRanges.length > 0 ? 'found' : 'delete',
    variables: { totalMatches: matchedRanges.length },
  });
  return steps;
}
