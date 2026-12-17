import { Request, Response } from "express";
import { MovieService } from "../services/movies";
import { NotFoundError } from "../lib/http-error";
import { parsePage } from "../lib/pagination";
import {
  parseGenre,
  parseId,
  parseOrder,
  parseYear,
} from "../lib/query-params";

export const createMoviesController = (movieService: MovieService) => ({
  // GET /movies?page=&year=&genre=&order=asc|desc
  async getMovies(req: Request, res: Response) {
    const query = {
      year: parseYear(req.query.year),
      genre: parseGenre(req.query.genre),
      order: parseOrder(req.query.order),
    };
    const page = parsePage(req.query.page);
    res.json(await movieService.listMovies(query, page));
  },

  // GET /movies/:id
  async getMovieById(req: Request, res: Response) {
    const movie = await movieService.getMovieDetails(parseId(req.params.id));
    if (!movie) {
      throw new NotFoundError("Movie not found");
    }
    res.json(movie);
  },
});

export type MoviesController = ReturnType<typeof createMoviesController>;
