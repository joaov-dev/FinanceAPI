import { FastifyPluginAsync } from "fastify";
import { prisma } from "../lib/prisma";
import crypto from "node:crypto";

// Hash simples com PBKDF2 (built-in). Depois podemos migrar para argon2 sem dor.
function hashPassword(plain: string) {
  const iterations = 100_000;
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(plain, salt, iterations, 32, "sha256").toString("hex");
  return `pbkdf2:${iterations}:${salt}:${hash}`;
}

function sanitizeUser(u: { id: string; email: string; createdAt: Date }) {
  return u; // já vem sem passwordHash
}

const routes: FastifyPluginAsync = async (app) => {
  // Criar usuário
  app.post(
    "/",
    {
      schema: {
        body: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string", minLength: 6, maxLength: 128 }
          },
          additionalProperties: false
        }
      }
    },
    async (req, reply) => {
      // @ts-ignore
      const { email, password } = req.body;
      try {
        const created = await prisma.user.create({
          data: { email, passwordHash: hashPassword(password) },
          select: { id: true, email: true, createdAt: true }
        });
        return reply.code(201).send(sanitizeUser(created));
      } catch (err: any) {
        if (err.code === "P2002") {
          return reply.code(409).send({ error: "email_already_in_use" });
        }
        app.log.error(err);
        return reply.code(500).send({ error: "internal_error" });
      }
    }
  );

  // Buscar por id
  app.get(
    "/:id",
    {
      schema: {
        params: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string", format: "uuid" } }
        }
      }
    },
    async (req, reply) => {
      // @ts-ignore
      const { id } = req.params;
      const user = await prisma.user.findUnique({
        where: { id },
        select: { id: true, email: true, createdAt: true }
      });
      if (!user) return reply.code(404).send({ error: "user_not_found" });
      return sanitizeUser(user);
    }
  );

  // Buscar por email (query)
  app.get(
    "/",
    {
      schema: {
        querystring: {
          type: "object",
          properties: { email: { type: "string", format: "email" } }
        }
      }
    },
    async (req, reply) => {
      // @ts-ignore
      const { email } = req.query;
      if (!email) return reply.code(400).send({ error: "email_query_required" });
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, createdAt: true }
      });
      if (!user) return reply.code(404).send({ error: "user_not_found" });
      return sanitizeUser(user);
    }
  );
};

export default routes;