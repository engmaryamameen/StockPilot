import { app } from "./app.js";
import { env } from "./shared/config.js";

app.listen(env.port, () => console.log(`StockPilot API on ${env.port}`));
