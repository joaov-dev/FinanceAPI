import Fastify from "fastify";
import helmet from "@fastify/helmet";
import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";

import accountsRoutes from "./routes/accounts";
import transactionsRoutes from "./routes/transactions";
import usersRoutes from "./routes/users";
import categoriesRoutes from "./routes/categories";

export function buildApp() {
  const app = Fastify({ logger: true });

  app.register(helmet);
  app.register(cors, { origin: true });

  app.register(swagger, {
    openapi: { info: { title: "Finance API", version: "1.0.0" } }
  });
  app.register(swaggerUI, { routePrefix: "/docs" });

  app.get("/health", async () => ({ ok: true, now: new Date().toISOString() }));

  app.register(accountsRoutes, { prefix: "/accounts" });
  app.register(transactionsRoutes, { prefix: "/transactions" });
  app.register(usersRoutes, { prefix: "/users" });
app.register(categoriesRoutes, { prefix: "/categories" });

  return app;
}