import { FastifyPluginAsync } from "fastify";
import { prisma } from "../lib/prisma";

const routes: FastifyPluginAsync = async (app) => {
  app.post(
    "/",
    {
      schema: {
        body: {
          type: "object",
          required: ["userId", "name"],
          properties: {
            userId: { type: "string", format: "uuid" },
            name: { type: "string", minLength: 1, maxLength: 100 }
          },
          additionalProperties: false
        }
      }
    },
    async (req, reply) => {
      // @ts-ignore
      const { userId, name } = req.body;
      const account = await prisma.account.create({ data: { userId, name, balance: 0 } });
      return reply.code(201).send(account);
    }
  );

  app.get(
    "/:id/balance",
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
      const acc = await prisma.account.findUnique({ where: { id }, select: { balance: true } });
      if (!acc) return reply.code(404).send({ error: "account_not_found" });
      return { accountId: id, balance: acc.balance };
    }
  );
};

export default routes;