import { Rating, RatingsProvider } from "./ratings-provider";

export interface OmdbConfig {
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
  fetchFn?: typeof fetch; // injectable for tests
}

interface OmdbResponse {
  Response: "True" | "False";
  Error?: string;
  Ratings?: { Source: string; Value: string }[];
}

// OMDB answers 200 + Response "False" for unknown ids; that means "no rating",
// not a failure. Anything else (bad key, rate limit) is a failure.
const NOT_FOUND = /not found|incorrect imdb id/i;

// Rotten Tomatoes score via OMDB (https://www.omdbapi.com), looked up by imdbId.
export const createOmdbRatingsProvider = ({
  apiKey,
  baseUrl,
  timeoutMs,
  fetchFn = fetch,
}: OmdbConfig): RatingsProvider => ({
  name: "omdb",

  async getRating({ imdbId }): Promise<Rating | null> {
    if (!imdbId) return null;

    const url = new URL(baseUrl);
    url.searchParams.set("i", imdbId);
    url.searchParams.set("apikey", apiKey);

    // Errors below deliberately never include the URL: it carries the key.
    const res = await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs) });
    const body = (await res.json().catch(() => null)) as OmdbResponse | null;

    if (!body) {
      throw new Error(`OMDB returned a non-JSON response (HTTP ${res.status})`);
    }
    if (body.Response === "False") {
      if (NOT_FOUND.test(body.Error ?? "")) return null;
      throw new Error(`OMDB error (HTTP ${res.status}): ${body.Error}`);
    }

    const value = body.Ratings?.find((r) => r.Source === "Rotten Tomatoes")?.Value;
    const match = value?.match(/^(\d{1,3})%$/);
    if (!match) return null;

    const score = Number(match[1]);
    return {
      source: "Rotten Tomatoes",
      provider: "OMDB",
      score,
      maxScore: 100,
      display: `${score}%`,
    };
  },
});
