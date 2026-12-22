import "./models/index";
import "dotenv/config";
import { initializeSemanticModel } from "./utils/semantic.matcher";
import { ensureAdmin } from "./services/admin.service";

import app from "./app";
import connectDB from "./config/database";

const PORT = process.env.PORT || 5000;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    await ensureAdmin();
    await initializeSemanticModel();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
