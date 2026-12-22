import express from "express";
import cors from "cors";

import studentRoutes from "./routes/student.route";
import studentProgressRoutes from "./routes/student.progress.route";
import classEvaluationRoutes from "./routes/class.evaluation.routes";
import adminRoutes from "./routes/admin.route";
import { errorHandler } from "./middleware/error.middleware";

const app = express();

const ORIGIN = process.env.ORIGIN || "http://localhost:3000";

app.use(
  cors({
    origin: `${ORIGIN}`,
    credentials: true,
  }),
);

app.use(express.json());

// Health check endpoint for Render cron job
app.get("/health", (_req, res) => {
  res.status(200).send("Ok");
});

app.use("/student", studentRoutes);
app.use("/student/progress", studentProgressRoutes);
app.use("/class/evaluation", classEvaluationRoutes);
app.use("/admin", adminRoutes);

app.use(errorHandler);

export default app;
