// src/server.ts
import "dotenv/config";
import { buildApp } from "./app";

const app = buildApp();

const envPort = process.env.PORT?.trim();
const port = envPort && /^\d+$/.test(envPort) ? Number(envPort) : 3333;

app
  .listen({ host: "0.0.0.0", port })
  .then((addr) => app.log.info(`listening on ${addr}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });