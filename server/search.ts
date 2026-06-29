import { db, normalizePhonetically } from './db.js';

// Calculate Levenshtein Distance between two strings
export function getLevenshteinDistance(a: string, b: string): number {
  const tmp: number[][] = [];
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  for (let i = 0; i <= a.length; i++) {
    tmp[i] = [i];
  }
  for (let j = 0; j <= b.length; j++) {
    tmp[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      tmp[i][j] = Math.min(
        tmp[i - 1][j] + 1, // deletion
        tmp[i][j - 1] + 1, // insertion
        tmp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1) // substitution
      );
    }
  }
  return tmp[a.length][b.length];
}

export interface SearchFilters {
  query?: string;
  village?: string;
  booth_number?: number;
  part_number?: number;
  gender?: string;
  age_min?: number;
  age_max?: number;
  house_number?: string;
  epic_number?: string;
  limit?: number;
  offset?: number;
}

export async function searchElectors(filters: SearchFilters) {
  const {
    query,
    village,
    booth_number,
    part_number,
    gender,
    age_min,
    age_max,
    house_number,
    epic_number,
    limit = 20,
    offset = 0
  } = filters;

  let baseQuery = `SELECT * FROM electors WHERE 1=1`;
  const params: any[] = [];

  // 1. Direct filters
  if (village) {
    baseQuery += ` AND village = ?`;
    params.push(village);
  }
  if (booth_number !== undefined && !isNaN(booth_number)) {
    baseQuery += ` AND booth_number = ?`;
    params.push(booth_number);
  }
  if (part_number !== undefined && !isNaN(part_number)) {
    baseQuery += ` AND part_number = ?`;
    params.push(part_number);
  }
  if (gender) {
    baseQuery += ` AND gender = ?`;
    params.push(gender);
  }
  if (age_min !== undefined && !isNaN(age_min)) {
    baseQuery += ` AND age >= ?`;
    params.push(age_min);
  }
  if (age_max !== undefined && !isNaN(age_max)) {
    baseQuery += ` AND age <= ?`;
    params.push(age_max);
  }
  if (house_number) {
    baseQuery += ` AND house_number LIKE ?`;
    params.push(`%${house_number}%`);
  }
  if (epic_number) {
    baseQuery += ` AND epic_number LIKE ?`;
    params.push(`%${epic_number}%`);
  }

  // 2. Fetch candidates
  let candidates = await db.all(baseQuery, ...params);

  // 3. Smart English / Kannada query match & rank
  if (query && query.trim() !== '') {
    const q = query.trim().toLowerCase();
    const qNormalized = normalizePhonetically(q);
    const hasKannadaChar = /[\u0D80-\u0DFF]/.test(q) || /[\u0B80-\u0BFF]/.test(q) || /[\u0C80-\u0CFF]/.test(q);

    candidates = candidates.map(e => {
      let score = 0; // lower score is better (Levenshtein distance)
      let matchedBy: 'phonetic' | 'levenshtein' | 'kannada' | 'epic' | 'house' | 'father' | 'none' = 'none';

      const enName = e.elector_name_en.toLowerCase();
      const knName = e.elector_name_kn;
      const enFather = e.father_husband_name_en.toLowerCase();
      const enNameNorm = e.elector_name_en_normalized || '';

      if (hasKannadaChar) {
        // Query is Kannada - direct substring match
        if (knName.includes(q) || e.father_husband_name_kn.includes(q)) {
          score = 0;
          matchedBy = 'kannada';
        } else {
          score = 100; // Not matching
        }
      } else {
        // Query is English
        // Check exact prefix
        if (enName.startsWith(q) || enFather.startsWith(q)) {
          score = 0;
          matchedBy = 'levenshtein';
        } else if (enNameNorm === qNormalized) {
          score = 0;
          matchedBy = 'phonetic';
        } else {
          // Compute Levenshtein distance on full string and words
          const distanceName = getLevenshteinDistance(q, enName);
          const distanceFather = getLevenshteinDistance(q, enFather);
          score = Math.min(distanceName, distanceFather);
          matchedBy = 'levenshtein';
        }
      }

      return { elector: e, score, matchedBy };
    });

    // Filter to candidates with reasonable matches
    candidates = candidates.filter(item => {
      if (item.matchedBy === 'kannada') return true;
      if (item.matchedBy === 'phonetic') return true;
      // Allow Levenshtein up to 3 for shorter queries, 4 for longer queries
      const maxDistance = q.length <= 4 ? 2 : 3;
      return item.score <= maxDistance;
    });

    // Sort by relevance score
    candidates.sort((a, b) => a.score - b.score);
    candidates = candidates.map(item => item.elector);
  }

  // 4. Return paginated results
  const total = candidates.length;
  const data = candidates.slice(offset, offset + limit);

  return {
    total,
    data,
    limit,
    offset
  };
}

export async function getSuggestions(query: string, limit: number = 5): Promise<string[]> {
  if (!query || query.trim() === '') return [];
  const q = query.trim().toLowerCase();
  const qNormalized = normalizePhonetically(q);

  // Fetch prefix matching or phonetic candidates
  const candidates = await db.all(
    `SELECT elector_name_en FROM electors WHERE elector_name_en LIKE ? OR elector_name_en_normalized = ? LIMIT 50`,
    `${q}%`,
    qNormalized
  );

  const uniqueNames = Array.from(new Set((candidates as any[]).map(c => c.elector_name_en as string)));
  
  // Sort by Levenshtein distance to query
  const ranked = uniqueNames.map(name => ({
    name,
    distance: getLevenshteinDistance(q, name.toLowerCase())
  }));

  ranked.sort((a, b) => a.distance - b.distance);
  return ranked.slice(0, limit).map(r => r.name);
}
