// One rating from one source, self-describing so clients can tell sources
// apart without knowing which provider produced it.
export interface Rating {
  source: string; // what the rating is, e.g. "Rotten Tomatoes"
  provider: string; // where it came from, e.g. "OMDB"
  score: number;
  maxScore: number;
  display: string; // e.g. "3.87/5" or "87%"
  votes?: number;
}

export interface RatedMovie {
  movieId: number;
  imdbId: string | null;
}

export interface RatingsProvider {
  readonly name: string;
  // Resolve to null when the source has no rating for this movie.
  getRating(movie: RatedMovie): Promise<Rating | null>;
}
