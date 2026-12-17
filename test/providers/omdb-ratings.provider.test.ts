import { createOmdbRatingsProvider } from "../../src/providers/ratings/omdb-ratings.provider";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const makeProvider = (fetchFn: jest.Mock, timeoutMs = 2000) =>
  createOmdbRatingsProvider({
    apiKey: "secret-key",
    baseUrl: "https://www.omdbapi.com/",
    timeoutMs,
    fetchFn: fetchFn as unknown as typeof fetch,
  });

const movie = { movieId: 680, imdbId: "tt0110912" };

describe("OmdbRatingsProvider", () => {
  it("returns the Rotten Tomatoes score, looked up by imdbId", async () => {
    const fetchFn = jest.fn().mockResolvedValue(
      jsonResponse({
        Response: "True",
        Ratings: [
          { Source: "Internet Movie Database", Value: "8.9/10" },
          { Source: "Rotten Tomatoes", Value: "92%" },
          { Source: "Metacritic", Value: "95/100" },
        ],
      })
    );

    await expect(makeProvider(fetchFn).getRating(movie)).resolves.toEqual({
      source: "Rotten Tomatoes",
      provider: "OMDB",
      score: 92,
      maxScore: 100,
      display: "92%",
    });

    const url = fetchFn.mock.calls[0][0] as URL;
    expect(url.searchParams.get("i")).toBe("tt0110912");
    expect(url.searchParams.get("apikey")).toBe("secret-key");
  });

  it("returns null when OMDB has no Rotten Tomatoes score", async () => {
    const fetchFn = jest.fn().mockResolvedValue(
      jsonResponse({
        Response: "True",
        Ratings: [{ Source: "Internet Movie Database", Value: "6.3/10" }],
      })
    );
    await expect(makeProvider(fetchFn).getRating(movie)).resolves.toBeNull();
  });

  it.each(["Incorrect IMDb ID.", "Movie not found!"])(
    "returns null when OMDB doesn't know the movie (%p)",
    async (error) => {
      const fetchFn = jest
        .fn()
        .mockResolvedValue(jsonResponse({ Response: "False", Error: error }));
      await expect(makeProvider(fetchFn).getRating(movie)).resolves.toBeNull();
    }
  );

  it("skips the call when the movie has no imdbId", async () => {
    const fetchFn = jest.fn();
    await expect(
      makeProvider(fetchFn).getRating({ movieId: 1, imdbId: null })
    ).resolves.toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("throws on an invalid key without leaking the key", async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue(
        jsonResponse({ Response: "False", Error: "Invalid API key!" }, 401)
      );

    const error = await makeProvider(fetchFn).getRating(movie).catch((e) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("OMDB error (HTTP 401): Invalid API key!");
    expect(error.message).not.toContain("secret-key");
  });

  it("throws on a non-JSON response", async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue(new Response("<html>502</html>", { status: 502 }));
    await expect(makeProvider(fetchFn).getRating(movie)).rejects.toThrow(
      "non-JSON response (HTTP 502)"
    );
  });

  it("aborts after the timeout", async () => {
    // A fetch that only settles when its signal aborts.
    const fetchFn = jest.fn(
      (_url: URL, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal!.addEventListener("abort", () => reject(init.signal!.reason));
        })
    );

    await expect(makeProvider(fetchFn, 20).getRating(movie)).rejects.toThrow(
      /timeout|aborted/i
    );
  });
});
