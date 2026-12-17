"use strict";

import { config } from "./config";
import { createApp } from "./app";
import { closeAllConnections } from "./db/connections";
import { buildControllers } from "./container";

const app = createApp(buildControllers());

const server = app.listen(config.port, () => {
  console.log(`Server is running on http://localhost:${config.port}`);
});

const shutdown = () => {
  server.close(() => {
    closeAllConnections().finally(() => process.exit(0));
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
