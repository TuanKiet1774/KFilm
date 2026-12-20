import axios from 'axios';
import { TMDB_WEB_URL, TMDB_API_URL, TMDB_IMAGE_URL } from '../utils/constants';

const tmdbClient = axios.create({
  baseURL: TMDB_API_URL,
  timeout: 8000,
});

const castCache = new Map();
const personDetailCache = new Map();
const episodeStillsCache = new Map();
const actorSearchCache = new Map();

function getTmdbCredentials() {
  const apiKey = (import.meta.env.VITE_TMDB_API_KEY || '').trim();
  const accessToken = (import.meta.env.VITE_TMDB_ACCESS_TOKEN || '').trim();
  return { apiKey, accessToken };
}

function buildRequestConfig(params = {}) {
  const { apiKey, accessToken } = getTmdbCredentials();
  const config = {
    params: {
      language: 'vi-VN',
      ...params,
    },
  };

  if (accessToken) {
    config.headers = {
      Authorization: `Bearer ${accessToken}`,
    };
  } else if (apiKey) {
    config.params.api_key = apiKey;
  }

  return config;
}

export function isTmdbConfigured() {
  const { apiKey, accessToken } = getTmdbCredentials();
  return Boolean(apiKey || accessToken);
}

export function getTmdbImageUrl(path, size = 'w185') {
  if (!path) return '';
  return `${TMDB_IMAGE_URL}/${size}${path}`;
}

function normalizeCastList(rawCast = []) {
  if (!Array.isArray(rawCast)) return [];

  const seenIds = new Set();
  const normalized = [];

  for (const person of rawCast) {
    if (!person || !person.name || seenIds.has(person.id)) continue;
    seenIds.add(person.id);

    const character =
      person.character ||
      (Array.isArray(person.roles) && person.roles[0]?.character) ||
      '';

    normalized.push({
      id: person.id,
      name: person.name,
      originalName: person.original_name || person.name,
      character: character.trim(),
      profileUrl: getTmdbImageUrl(person.profile_path, 'w185'),
      tmdbUrl: person.id ? `${TMDB_WEB_URL}/person/${person.id}` : '',
    });

    if (normalized.length >= 40) break;
  }

  return normalized;
}

async function resolveTmdbTarget(movie) {
  if (movie?.tmdb?.id) {
    return {
      id: movie.tmdb.id,
      type: movie.tmdb.type === 'tv' ? 'tv' : 'movie',
      season: movie.tmdb.season || null,
    };
  }

  const query = (movie?.origin_name || movie?.name || '').trim();
  if (!query) return null;

  const res = await tmdbClient.get(
    '/search/multi',
    buildRequestConfig({
      query,
      include_adult: false,
      page: 1,
    })
  );

  const results = Array.isArray(res?.data?.results)
    ? res.data.results.filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    : [];

  if (results.length === 0) return null;

  const targetYear = movie?.year ? String(movie.year) : '';
  const exactYearMatch = targetYear
    ? results.find((r) => {
        const releaseDate = r.release_date || r.first_air_date || '';
        return releaseDate.startsWith(targetYear);
      })
    : null;

  const best = exactYearMatch || results[0];
  return {
    id: best.id,
    type: best.media_type,
    season: null,
  };
}

const GENDER_MAP = {
  1: 'Nữ',
  2: 'Nam',
  3: 'Phi nhị nguyên',
};

const DEPARTMENT_MAP = {
  Acting: 'Diễn xuất',
  Directing: 'Đạo diễn',
  Writing: 'Biên kịch',
  Production: 'Sản xuất',
  Sound: 'Âm thanh',
  Camera: 'Quay phim',
  Editing: 'Dựng phim',
  Art: 'Thiết kế mỹ thuật',
  Crew: 'Ê-kíp',
};

function normalizePersonCredits(rawCast = []) {
  if (!Array.isArray(rawCast)) return [];

  const seen = new Set();
  const list = [];

  for (const item of rawCast) {
    if (!item || (item.media_type !== 'movie' && item.media_type !== 'tv')) continue;
    const key = `${item.media_type}-${item.id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const title = item.title || item.name || item.original_title || item.original_name || '';
    if (!title) continue;

    const releaseDate = item.release_date || item.first_air_date || '';
    const year = releaseDate ? releaseDate.slice(0, 4) : '';

    list.push({
      id: item.id,
      mediaType: item.media_type,
      title,
      originalTitle: item.original_title || item.original_name || '',
      character: (item.character || '').trim(),
      posterUrl: getTmdbImageUrl(item.poster_path, 'w342'),
      releaseDate,
      year,
      voteAverage: typeof item.vote_average === 'number' ? Number(item.vote_average.toFixed(1)) : 0,
      popularity: item.popularity || 0,
      episodeCount: item.episode_count || 0,
    });
  }

  // Sắp xếp theo thời gian phát hành mới nhất trước (dạng timeline), phim chưa có ngày xếp cuối
  list.sort((a, b) => {
    if (a.releaseDate && b.releaseDate) {
      const cmp = b.releaseDate.localeCompare(a.releaseDate);
      if (cmp !== 0) return cmp;
    } else if (a.releaseDate || b.releaseDate) {
      return a.releaseDate ? -1 : 1;
    }
    return (b.popularity || 0) - (a.popularity || 0);
  });
  return list;
}

export const tmdbService = {
  isConfigured: isTmdbConfigured,

  /**
   * Lấy danh sách diễn viên từ TMDB dựa theo thông tin phim từ PhimAPI
   * @param {Object} movie
   * @returns {Promise<{ configured: boolean, cast: Array }>}
   */
  async getMovieCast(movie) {
    if (!movie) return { configured: isTmdbConfigured(), cast: [] };
    if (!isTmdbConfigured()) {
      return { configured: false, cast: [] };
    }

    const cacheKey = movie.slug || `${movie.tmdb?.type || ''}-${movie.tmdb?.id || movie.name}`;
    if (castCache.has(cacheKey)) {
      return { configured: true, cast: castCache.get(cacheKey) };
    }

    try {
      const target = await resolveTmdbTarget(movie);
      if (!target?.id) {
        return { configured: true, cast: [] };
      }

      let rawCast = [];

      if (target.type === 'tv') {
        if (target.season) {
          try {
            const seasonRes = await tmdbClient.get(
              `/tv/${target.id}/season/${target.season}/aggregate_credits`,
              buildRequestConfig()
            );
            rawCast = seasonRes?.data?.cast || [];
          } catch {
            // Fallback sang credits chung của series nếu season aggregate lỗi
          }
        }

        if (rawCast.length === 0) {
          const tvRes = await tmdbClient.get(
            `/tv/${target.id}/credits`,
            buildRequestConfig()
          );
          rawCast = tvRes?.data?.cast || [];
        }
      } else {
        const movieRes = await tmdbClient.get(
          `/movie/${target.id}/credits`,
          buildRequestConfig()
        );
        rawCast = movieRes?.data?.cast || [];
      }

      const cast = normalizeCastList(rawCast);
      castCache.set(cacheKey, cast);
      return { configured: true, cast };
    } catch (err) {
      console.warn('Không thể tải danh sách diễn viên từ TMDB:', err?.message || err);
      return { configured: true, cast: [] };
    }
  },

  /**
   * Lấy thông tin chi tiết diễn viên & danh sách phim đã tham gia từ TMDB
   * @param {string|number} personId
   * @returns {Promise<{ configured: boolean, person: Object|null }>}
   */
  async getPersonDetail(personId) {
    const cleanId = String(personId || '').trim();
    if (!cleanId) return { configured: isTmdbConfigured(), person: null };
    if (!isTmdbConfigured()) {
      return { configured: false, person: null };
    }

    if (personDetailCache.has(cleanId)) {
      return { configured: true, person: personDetailCache.get(cleanId) };
    }

    try {
      const res = await tmdbClient.get(
        `/person/${cleanId}`,
        buildRequestConfig({ append_to_response: 'combined_credits' })
      );

      const data = res?.data;
      if (!data || !data.id) {
        return { configured: true, person: null };
      }

      let biography = (data.biography || '').trim();
      if (!biography) {
        try {
          const enRes = await tmdbClient.get(
            `/person/${cleanId}`,
            buildRequestConfig({ language: 'en-US' })
          );
          biography = (enRes?.data?.biography || '').trim();
        } catch {
          // Bỏ qua nếu không lấy được tiểu sử tiếng Anh
        }
      }

      const person = {
        id: data.id,
        name: data.name || 'Chưa rõ tên',
        alsoKnownAs: Array.isArray(data.also_known_as)
          ? data.also_known_as.filter(Boolean).slice(0, 5)
          : [],
        biography,
        birthday: data.birthday || '',
        deathday: data.deathday || '',
        placeOfBirth: data.place_of_birth || '',
        knownForDepartment:
          DEPARTMENT_MAP[data.known_for_department] || data.known_for_department || 'Diễn xuất',
        gender: GENDER_MAP[data.gender] || 'Chưa rõ',
        profileUrl: getTmdbImageUrl(data.profile_path, 'h632'),
        popularity: typeof data.popularity === 'number' ? Number(data.popularity.toFixed(1)) : 0,
        credits: normalizePersonCredits(data.combined_credits?.cast),
      };

      personDetailCache.set(cleanId, person);
      return { configured: true, person };
    } catch (err) {
      console.warn('Không thể tải thông tin chi tiết diễn viên:', err?.message || err);
      return { configured: true, person: null };
    }
  },

  /**
   * Lấy ảnh thumbnail (still) & tiêu đề từng tập từ TMDB theo số tập
   * @param {Object} movie
   * @returns {Promise<Record<number, { stillUrl: string, title: string, runtime: number }>>}
   */
  async getEpisodeStills(movie) {
    if (!movie || !isTmdbConfigured()) return {};

    const cacheKey = movie.slug || `${movie.tmdb?.type || ''}-${movie.tmdb?.id || movie.name}`;
    if (episodeStillsCache.has(cacheKey)) {
      return episodeStillsCache.get(cacheKey);
    }

    try {
      const target = await resolveTmdbTarget(movie);
      if (!target?.id) return {};

      const stillsMap = {};

      if (target.type === 'tv') {
        const seasonNum = target.season || 1;
        const res = await tmdbClient.get(
          `/tv/${target.id}/season/${seasonNum}`,
          buildRequestConfig()
        );
        const eps = Array.isArray(res?.data?.episodes) ? res.data.episodes : [];
        for (const ep of eps) {
          if (!ep || !ep.episode_number) continue;
          stillsMap[ep.episode_number] = {
            stillUrl: getTmdbImageUrl(ep.still_path, 'w500'),
            title: (ep.name || '').trim(),
            runtime: ep.runtime || 0,
          };
        }
      } else {
        const res = await tmdbClient.get(`/movie/${target.id}`, buildRequestConfig());
        const data = res?.data;
        if (data) {
          stillsMap[1] = {
            stillUrl: getTmdbImageUrl(data.backdrop_path || data.poster_path, 'w500'),
            title: (data.title || '').trim(),
            runtime: data.runtime || 0,
          };
        }
      }

      episodeStillsCache.set(cacheKey, stillsMap);
      return stillsMap;
    } catch {
      return {};
    }
  },

  /**
   * Tìm kiếm diễn viên theo tên trên TMDB và trả về danh sách phim nổi bật đã tham gia
   * @param {string} query
   * @returns {Promise<{ person: Object, credits: Array } | null>}
   */
  async searchActorFilmography(query) {
    const cleanQuery = String(query || '').trim();
    if (!cleanQuery || !isTmdbConfigured()) return null;

    const cacheKey = cleanQuery.toLowerCase();
    if (actorSearchCache.has(cacheKey)) {
      return actorSearchCache.get(cacheKey);
    }

    try {
      const res = await tmdbClient.get(
        '/search/person',
        buildRequestConfig({
          query: cleanQuery,
          include_adult: false,
          page: 1,
        })
      );

      const results = Array.isArray(res?.data?.results) ? res.data.results : [];
      if (results.length === 0) {
        actorSearchCache.set(cacheKey, null);
        return null;
      }

      const qLower = cacheKey;
      const exactOrClose = results.find((p) => {
        const n = (p.name || '').toLowerCase();
        const orig = (p.original_name || '').toLowerCase();
        return n === qLower || orig === qLower || n.includes(qLower) || qLower.includes(n);
      });

      const best = exactOrClose || results[0];
      if (!best?.id) {
        actorSearchCache.set(cacheKey, null);
        return null;
      }

      const detailRes = await tmdbService.getPersonDetail(best.id);
      const person = detailRes?.person;
      if (!person) {
        actorSearchCache.set(cacheKey, null);
        return null;
      }

      // Ưu tiên các phim phổ biến nhất để đối chiếu với kho phim KFilm
      const topCredits = [...(person.credits || [])]
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 12);

      const payload = {
        person: {
          id: person.id,
          name: person.name,
          knownForDepartment: person.knownForDepartment,
          profileUrl: person.profileUrl,
        },
        credits: topCredits,
      };

      actorSearchCache.set(cacheKey, payload);
      return payload;
    } catch {
      return null;
    }
  },
};

export default tmdbService;
