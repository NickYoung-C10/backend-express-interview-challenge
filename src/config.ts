"use strict";

import { existsSync } from "fs";

// Load .env if present. Real environment variables take precedence.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  moviesDbPath: process.env.MOVIES_DB_PATH || "./model/movies.db",
  ratingsDbPath: process.env.RATINGS_DB_PATH || "./model/ratings.db",
  omdb: {
    apiKey: process.env.OMDB_API_KEY || "",
    baseUrl: process.env.OMDB_BASE_URL || "https://www.omdbapi.com/",
    timeoutMs: Number(process.env.OMDB_TIMEOUT_MS) || 2000,
  },
};
