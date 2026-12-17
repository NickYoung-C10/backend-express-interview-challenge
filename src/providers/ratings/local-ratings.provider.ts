import { RatingsRepository } from "../../repositories/ratings.repository";
import { Rating, RatingsProvider } from "./ratings-provider";

const MAX_SCORE = 5;

// Average of user ratings in model/ratings.db (0.5–5 stars).
export const createLocalRatingsProvider = (
  ratingsRepository: RatingsRepository
): RatingsProvider => ({
  name: "local",

  async getRating({ movieId }): Promise<Rating | null> {
    const { average, count } = await ratingsRepository.getSummary(movieId);
    if (average === null || count === 0) return null;

    const score = Math.round(average * 100) / 100;
    return {
      source: "Average user rating",
      provider: "Ratings API (local)",
      score,
      maxScore: MAX_SCORE,
      display: `${score}/${MAX_SCORE}`,
      votes: count,
    };
  },
});
