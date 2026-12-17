import express, { Express } from "express";
import { createRoutes, RouteControllers } from "./routes";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";

export const createApp = (controllers: RouteControllers): Express => {
  const app = express();

  app.use(express.json());
  app.use("/", createRoutes(controllers));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
