import { Router, Request, Response } from "express";
import { MoviesController } from "./controllers/movies.controller";
import { asyncHandler } from "./middleware/async-handler";

export interface RouteControllers {
  movies: MoviesController;
}

export const createRoutes = ({ movies }: RouteControllers): Router => {
  const router = Router();

  // A route to check the health of the API
  router.get("/heartbeat", (req: Request, res: Response) => {
    res.json({ message: "Welcome to the movie API!" });
  });

  // A route to get a movie by id
  router.get("/movies/:id", asyncHandler(movies.getMovieById));

  // A route to get all movies
  router.get("/movies", asyncHandler(movies.getMovies));

  return router;
};
