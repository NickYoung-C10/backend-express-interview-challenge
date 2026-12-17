import request from "supertest";
import { createApp } from "../../src/app";
import { createMoviesController } from "../../src/controllers/movies.controller";
import { createMovieService } from "../../src/services/movies";
import { MovieRepository } from "../../src/repositories/movie.repository";
import { RatingsProvider } from "../../src/providers/ratings/ratings-provider";
import { MovieRow } from "../../src/types/movie";

// Full HTTP stack (routing, validation, controllers, service, error handling)
// with the data layer faked, so no DB or network is involved.

const ariel: MovieRow = {
  movieId: 2,
  imdbId: "tt0094675",
  title: "Ariel",
  overview: "A Finnish coal miner...",
  productionCompanies: '[{"name": "Villealfa Filmproduction Oy", "id": 2303}]',
  releaseDate: "1988-10-21",
  budget: 0,
  revenue: 0,
  runtime: 69,
  language: null,
  genres: '[{"id": 18, "name": "Drama"}, {"id": 80, "name": "Crime"}]',
  status: "Released",
};

const build = () => {
  const movieRepository: jest.Mocked<MovieRepository> = {
    list: jest.fn().mockResolvedValue([ariel]),
    count: jest.fn().mockResolvedValue(51),
    findById: jest.fn(async (id: number) => (id === 2 ? ariel : undefined)),
  };
  const rt: RatingsProvider = {
    name: "omdb",
    getRating: jest.fn().mockResolvedValue({
      source: "Rotten Tomatoes",
      provider: "OMDB",
      score: 100,
      maxScore: 100,
      display: "100%",
    }),
  };
  const service = createMovieService({ movieRepository, ratingsProviders: [rt] });
  const app = createApp({ movies: createMoviesController(service) });
  return { app, movieRepository };
};

describe("GET /heartbeat", () => {
  it("responds", async () => {
    const res = await request(build().app).get("/heartbeat");
    expect(res.status).toBe(200);
  });
});

describe("GET /movies", () => {
  it("returns a page of list items", async () => {
    const res = await request(build().app).get("/movies");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [
        {
          movieId: 2,
          imdbId: "tt0094675",
          title: "Ariel",
          genres: ["Drama", "Crime"],
          releaseDate: "1988-10-21",
          budget: null,
        },
      ],
      pagination: { page: 1, pageSize: 50, total: 51, totalPages: 2 },
    });
  });

  it("passes query params through to the repository", async () => {
    const { app, movieRepository } = build();

    await request(app)
      .get("/movies")
      .query({ page: "3", year: "1988", genre: "Drama", order: "DESC" })
      .expect(200);

    expect(movieRepository.list).toHaveBeenCalledWith({
      year: 1988,
      genre: "Drama",
      order: "desc",
      limit: 50,
      offset: 100,
    });
    expect(movieRepository.count).toHaveBeenCalledWith({ year: 1988, genre: "Drama" });
  });

  it.each([
    ["page=0", "page must be a positive integer"],
    ["year=88", "year must be a 4-digit year"],
    ["order=newest", "order must be 'asc' or 'desc'"],
    ["genre=", "genre must be 1-50 characters"],
    ["year=1988&year=1989", "year must be given once"],
  ])("400s on %s", async (qs, message) => {
    const { app, movieRepository } = build();

    const res = await request(app).get(`/movies?${qs}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: message });
    expect(movieRepository.list).not.toHaveBeenCalled();
  });

  it("returns a generic 500 when the data layer fails", async () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    const { app, movieRepository } = build();
    movieRepository.list.mockRejectedValue(new Error("SQLITE_CORRUPT: secret detail"));

    const res = await request(app).get("/movies");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
    error.mockRestore();
  });
});

describe("GET /movies/:id", () => {
  it("returns details with labelled ratings", async () => {
    const res = await request(build().app).get("/movies/2");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      movieId: 2,
      title: "Ariel",
      description: "A Finnish coal miner...",
      budget: null,
      runtime: 69,
      genres: ["Drama", "Crime"],
      productionCompanies: ["Villealfa Filmproduction Oy"],
      ratings: [{ source: "Rotten Tomatoes", provider: "OMDB", display: "100%" }],
    });
  });

  it("404s for an unknown movie", async () => {
    const res = await request(build().app).get("/movies/999");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Movie not found" });
  });

  it("400s for a non-integer id", async () => {
    const res = await request(build().app).get("/movies/2abc");
    expect(res.status).toBe(400);
  });
});

describe("unknown routes", () => {
  it("return a JSON 404", async () => {
    const res = await request(build().app).get("/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Route not found: GET /nope" });
  });
});
