import { createLocalRatingsProvider } from "../../src/providers/ratings/local-ratings.provider";
import { RatingsRepository } from "../../src/repositories/ratings.repository";

describe("LocalRatingsProvider", () => {
  const repoReturning = (average: number | null, count: number): RatingsRepository => ({
    getSummary: jest.fn().mockResolvedValue({ average, count }),
  });

  it("returns the average on a 5-point scale, rounded to 2 places", async () => {
    const provider = createLocalRatingsProvider(repoReturning(4.256172839, 324));

    await expect(provider.getRating({ movieId: 296, imdbId: null })).resolves.toEqual({
      source: "Average user rating",
      provider: "Ratings API (local)",
      score: 4.26,
      maxScore: 5,
      display: "4.26/5",
      votes: 324,
    });
  });

  it("returns null when the movie has no ratings", async () => {
    const provider = createLocalRatingsProvider(repoReturning(null, 0));
    await expect(provider.getRating({ movieId: 1, imdbId: null })).resolves.toBeNull();
  });
});
