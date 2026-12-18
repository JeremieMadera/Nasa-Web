import "dotenv/config";
import { env } from "./lib/env.js";
import app from "./app.js";

app.listen(env.port, () => {
  console.log(`API server running on port ${env.port}`);
});
