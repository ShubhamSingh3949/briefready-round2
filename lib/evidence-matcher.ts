import type { EvidenceMatchType, EvidenceSpan } from "./types";

export interface SpanMatch {
  start: number;
  end: number;
  matchedPassage: string;
  matchType: Exclude<EvidenceMatchType, "unverified">;
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
  active: boolean;
  start: number;
  end: number;
  spanIds: string[];
}

interface CollapsedTextIndex {
  collapsed: string;
  indexMap: number[];
}

/**
 * Collapses every run of whitespace characters (spaces, tabs, CR, LF, NBSP)
 * into a single ASCII space while retaining a 1-to-1 map back to the exact
 * UTF-16 character index in `originalText`. Leading and trailing whitespace is
 * skipped so every character in `collapsed` maps cleanly inside `originalText`.
 */
function buildCollapsedIndex(originalText: string): CollapsedTextIndex {
  const chars: string[] = [];
  const indexMap: number[] = [];

  let i = 0;
  // Skip leading whitespace
  while (i < originalText.length && /\s/.test(originalText[i])) {
    i++;
  }

  let pendingSpaceIndex: number | null = null;

  for (; i < originalText.length; i++) {
    const ch = originalText[i];
    if (/\s/.test(ch)) {
      if (pendingSpaceIndex === null) {
        pendingSpaceIndex = i;
      }
      continue;
    }

    if (pendingSpaceIndex !== null && chars.length > 0) {
      chars.push(" ");
      indexMap.push(pendingSpaceIndex);
    }
    pendingSpaceIndex = null;

    chars.push(ch);
    indexMap.push(i);
  }

  return {
    collapsed: chars.join(""),
    indexMap,
  };
}

function collapseWhitespace(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

/**
 * Finds all deterministic exact or whitespace-tolerant occurrences of `candidate`
 * inside `originalSource`, preserving the untouched original source and exact
 * `[start, end)` offsets. Never uses fuzzy/edit-distance matching.
 */
export function findAllEvidenceMatches(
  originalSource: string,
  candidate: string | null | undefined,
): SpanMatch[] {
  if (!originalSource || !candidate) return [];
  const collapsedCandidate = collapseWhitespace(candidate);
  if (collapsedCandidate.length === 0) return [];

  const { collapsed, indexMap } = buildCollapsedIndex(originalSource);
  if (collapsed.length < collapsedCandidate.length) return [];

  const matches: SpanMatch[] = [];
  let searchFrom = 0;

  while (searchFrom <= collapsed.length - collapsedCandidate.length) {
    const cStart = collapsed.indexOf(collapsedCandidate, searchFrom);
    if (cStart === -1) break;

    const cEnd = cStart + collapsedCandidate.length;
    const origStart = indexMap[cStart];
    const origEnd = indexMap[cEnd - 1] + 1;
    const matchedPassage = originalSource.slice(origStart, origEnd);

    matches.push({
      start: origStart,
      end: origEnd,
      matchedPassage,
      matchType:
        matchedPassage === candidate || matchedPassage === candidate.trim()
          ? "exact"
          : "whitespace_normalized",
    });

    searchFrom = cEnd;
  }

  return matches;
}

/**
 * Verifies a single candidate quote against `originalSource` and produces a
 * structured `EvidenceSpan` with exact offsets and match status.
 */
export function matchEvidenceQuote(
  originalSource: string,
  candidate: string | null | undefined,
  spanId = "span-1",
): EvidenceSpan {
  const rawQuote = candidate ?? "";
  const matches = findAllEvidenceMatches(originalSource, rawQuote);

  if (matches.length === 0) {
    return {
      id: spanId,
      quote: rawQuote.trim(),
      matchedPassage: null,
      start: null,
      end: null,
      verified: false,
      matchType: "unverified",
      occurrenceCount: 0,
    };
  }

  const primary = matches[0];
  return {
    id: spanId,
    quote: rawQuote.trim(),
    matchedPassage: primary.matchedPassage,
    start: primary.start,
    end: primary.end,
    verified: true,
    matchType: primary.matchType,
    occurrenceCount: matches.length,
  };
}

/**
 * Verifies multiple candidate passages for one finding deterministically,
 * avoiding duplicate identical `[start, end)` spans when possible.
 */
export function matchMultipleEvidencePassages(
  originalSource: string,
  candidates: string[],
  findingId = "finding",
): EvidenceSpan[] {
  const seenCandidates = new Set<string>();
  const usedSpans = new Set<string>();
  const results: EvidenceSpan[] = [];

  for (const raw of candidates) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const normalizedKey = collapseWhitespace(trimmed);
    if (seenCandidates.has(normalizedKey)) continue;
    seenCandidates.add(normalizedKey);

    const spanId = `${findingId}-span-${results.length + 1}`;
    const matches = findAllEvidenceMatches(originalSource, trimmed);

    if (matches.length === 0) {
      results.push({
        id: spanId,
        quote: trimmed,
        matchedPassage: null,
        start: null,
        end: null,
        verified: false,
        matchType: "unverified",
        occurrenceCount: 0,
      });
      continue;
    }

    // Prefer first unused occurrence if identical quote appears multiple times
    const chosen =
      matches.find((m) => !usedSpans.has(`${m.start}:${m.end}`)) ?? matches[0];
    usedSpans.add(`${chosen.start}:${chosen.end}`);

    results.push({
      id: spanId,
      quote: trimmed,
      matchedPassage: chosen.matchedPassage,
      start: chosen.start,
      end: chosen.end,
      verified: true,
      matchType: chosen.matchType,
      occurrenceCount: matches.length,
    });
  }

  return results;
}

/**
 * Splits `sourceText` into non-overlapping highlighted and plain segments,
 * safely handling adjacent and overlapping evidence spans.
 */
export function buildHighlightedSegments(
  sourceText: string,
  spans: EvidenceSpan[],
  activeSpanId: string | null = null,
): HighlightSegment[] {
  const validSpans = spans.filter(
    (s): s is EvidenceSpan & { start: number; end: number } =>
      s.verified &&
      typeof s.start === "number" &&
      typeof s.end === "number" &&
      s.start >= 0 &&
      s.end > s.start &&
      s.end <= sourceText.length,
  );

  if (validSpans.length === 0) {
    return [
      {
        text: sourceText,
        highlighted: false,
        active: false,
        start: 0,
        end: sourceText.length,
        spanIds: [],
      },
    ];
  }

  // Collect unique boundary points
  const boundaries = new Set<number>([0, sourceText.length]);
  for (const s of validSpans) {
    boundaries.add(s.start);
    boundaries.add(s.end);
  }
  const sortedPoints = Array.from(boundaries).sort((a, b) => a - b);

  const segments: HighlightSegment[] = [];
  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i];
    const end = sortedPoints[i + 1];
    if (start === end) continue;

    const covering = validSpans.filter((s) => s.start <= start && s.end >= end);
    const spanIds = covering.map((s) => s.id);
    const highlighted = covering.length > 0;
    const active = Boolean(activeSpanId && spanIds.includes(activeSpanId));

    segments.push({
      text: sourceText.slice(start, end),
      highlighted,
      active,
      start,
      end,
      spanIds,
    });
  }

  return segments;
}
