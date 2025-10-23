import express, { type ErrorRequestHandler } from "express";
import { appConfig } from "./config/env";
import queueRoutes from "./routes/queueRoutes";

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use("/api", queueRoutes);

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({
    error: "Unexpected error",
    details: error instanceof Error ? error.message : "Unknown"
  });
};

app.use(errorHandler);

app.listen(appConfig.port, () => {
  console.log(`Queue test API ready on port ${appConfig.port}`);
});
