import express from "express";
import cors from "cors";
import helmet from "helmet";
import { apodRouter } from "./routes/apod.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "NASA Mission & Space Explorer API is running!",
  });
});

app.use("/api/apod", apodRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
