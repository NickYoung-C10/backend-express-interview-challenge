import { createMovieService } from "../../src/services/movies";
import { MovieRepository } from "../../src/repositories/movie.repository";
import { MovieRow } from "../../src/types/movie";
import { parsePage } from "../../src/lib/pagination";
import {
  Rating,
  RatingsProvider,
} from "../../src/providers/ratings/ratings-provider";

const movieRow = (overrides: Partial<MovieRow> = {}): MovieRow => ({
  movieId: 1,
  imdbId: "tt0000001",
  title: "Test Movie",
  overview: null,
  productionCompanies: null,
  releaseDate: "2020-01-01",
  budget: null,
  revenue: null,
  runtime: null,
  language: null,
  genres: null,
  status: null,
  ...overrides,
});

describe("Movies Service", () => {
  let movieRepository: jest.Mocked<MovieRepository>;
  let service: ReturnType<typeof createMovieService>;
  let ratingsProviders: RatingsProvider[];

  beforeEach(() => {
    movieRepository = {
      list: jest.fn(),
      count: jest.fn(),
      findById: jest.fn(),
    };
    ratingsProviders = [];
    service = createMovieService({ movieRepository, ratingsProviders });
  });

  describe("listMovies", () => {
    it("maps rows to list items with pagination", async () => {
      movieRepository.list.mockResolvedValue([
        movieRow({
          movieId: 2,
          imdbId: "tt0094675",
          title: "Ariel",
          genres: '[{"id": 18, "name": "Drama"}, {"id": 80, "name": "Crime"}]',
          releaseDate: "1988-10-21",
          budget: 0,
        }),
        movieRow({ movieId: 5, imdbId: "", releaseDate: "", budget: 4000000 }),
      ]);
      movieRepository.count.mockResolvedValue(51);

      const result = await service.listMovies({ order: "asc" }, parsePage("2"));

      expect(movieRepository.list).toHaveBeenCalledWith({
        order: "asc",
        limit: 50,
        offset: 50,
      });
      expect(movieRepository.count).toHaveBeenCalledWith({});
      expect(result).toEqual({
        data: [
          {
            movieId: 2,
            imdbId: "tt0094675",
            title: "Ariel",
            genres: ["Drama", "Crime"],
            releaseDate: "1988-10-21",
            budget: null,
          },
          {
            movieId: 5,
            imdbId: null,
            title: "Test Movie",
            genres: [],
            releaseDate: null,
            budget: "$4,000,000",
          },
        ],
        pagination: { page: 2, pageSize: 50, total: 51, totalPages: 2 },
      });
    });

    it("returns an empty page past the end", async () => {
      movieRepository.list.mockResolvedValue([]);
      movieRepository.count.mockResolvedValue(10);

      const result = await service.listMovies({ order: "asc" }, parsePage("5"));
      expect(result.data).toEqual([]);
      expect(result.pagination.total).toBe(10);
    });

    it("passes filters to both list and count, order only to list", async () => {
      movieRepository.list.mockResolvedValue([]);
      movieRepository.count.mockResolvedValue(0);

      await service.listMovies(
        { year: 1999, genre: "Drama", order: "desc" },
        parsePage(undefined)
      );

      expect(movieRepository.list).toHaveBeenCalledWith({
        year: 1999,
        genre: "Drama",
        order: "desc",
        limit: 50,
        offset: 0,
      });
      expect(movieRepository.count).toHaveBeenCalledWith({
        year: 1999,
        genre: "Drama",
      });
    });

    it("should propagate repository errors", async () => {
      movieRepository.list.mockRejectedValue(
        new Error("Database connection failed")
      );
      movieRepository.count.mockResolvedValue(0);

      await expect(
        service.listMovies({ order: "asc" }, parsePage(undefined))
      ).rejects.toThrow(
        "Database connection failed"
      );
    });
  });

  describe("getMovieDetails", () => {
    const localRating: Rating = {
      source: "Average user rating",
      provider: "Ratings API (local)",
      score: 3.9,
      maxScore: 5,
      display: "3.9/5",
      votes: 10,
    };
    const rtRating: Rating = {
      source: "Rotten Tomatoes",
      provider: "OMDB",
      score: 87,
      maxScore: 100,
      display: "87%",
    };
    const provider = (name: string, impl: RatingsProvider["getRating"]) => ({
      name,
      getRating: jest.fn(impl),
    });

    it("maps the row to the details shape with ratings from every provider", async () => {
      movieRepository.findById.mockResolvedValue(
        movieRow({
          movieId: 2,
          imdbId: "tt0094675",
          title: "Ariel",
          overview: "A Finnish coal miner...",
          productionCompanies:
            '[{"name": "Villealfa Filmproduction Oy", "id": 2303}]',
          releaseDate: "1988-10-21",
          budget: 0,
          runtime: 69,
          language: "fi",
          genres: '[{"id": 18, "name": "Drama"}]',
        })
      );
      const local = provider("local", async () => localRating);
      const omdb = provider("omdb", async () => rtRating);
      ratingsProviders.push(local, omdb);

      const result = await service.getMovieDetails(2);

      expect(local.getRating).toHaveBeenCalledWith({ movieId: 2, imdbId: "tt0094675" });
      expect(result).toEqual({
        movieId: 2,
        imdbId: "tt0094675",
        title: "Ariel",
        description: "A Finnish coal miner...",
        releaseDate: "1988-10-21",
        budget: null,
        runtime: 69,
        genres: ["Drama"],
        originalLanguage: "fi",
        productionCompanies: ["Villealfa Filmproduction Oy"],
        ratings: [localRating, rtRating],
      });
    });

    it("formats a known budget in USD", async () => {
      movieRepository.findById.mockResolvedValue(movieRow({ budget: 50000000 }));

      const result = await service.getMovieDetails(1);
      expect(result?.budget).toBe("$50,000,000");
    });

    it("leaves out sources with no rating", async () => {
      movieRepository.findById.mockResolvedValue(movieRow());
      ratingsProviders.push(
        provider("local", async () => null),
        provider("omdb", async () => rtRating)
      );

      const result = await service.getMovieDetails(1);
      expect(result?.ratings).toEqual([rtRating]);
    });

    it("leaves out a failing source without failing the request", async () => {
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
      movieRepository.findById.mockResolvedValue(movieRow());
      ratingsProviders.push(
        provider("local", async () => localRating),
        provider("omdb", async () => {
          throw new Error("OMDB down");
        })
      );

      const result = await service.getMovieDetails(1);

      expect(result?.ratings).toEqual([localRating]);
      expect(warn).toHaveBeenCalled();
      warn.mockRestore();
    });

    it("returns null and skips providers when the movie doesn't exist", async () => {
      movieRepository.findById.mockResolvedValue(undefined);
      const local = provider("local", async () => localRating);
      ratingsProviders.push(local);

      await expect(service.getMovieDetails(999)).resolves.toBeNull();
      expect(local.getRating).not.toHaveBeenCalled();
    });

    it("should propagate repository errors", async () => {
      movieRepository.findById.mockRejectedValue(new Error("Database query failed"));

      await expect(service.getMovieDetails(1)).rejects.toThrow("Database query failed");
    });
  });
});
