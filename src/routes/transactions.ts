import { FastifyPluginAsync } from "fastify";
import { prisma, } from "../lib/prisma";
import { Prisma } from "@prisma/client";

const routes: FastifyPluginAsync = async (app) => {
  app.get(
    "/",
    {
      schema: {
        querystring: {
          type: "object",
          properties: {
            limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
            offset: { type: "integer", minimum: 0, default: 0 }
          }
        }
      }
    },
    async (req) => {
      // @ts-ignore
      const { limit = 20, offset = 0 } = req.query;
      const [items, total] = await Promise.all([
        prisma.transaction.findMany({ take: limit, skip: offset, orderBy: { date: "desc" } }),
        prisma.transaction.count()
      ]);
      return { items, total, limit, offset };
    }
  );

  app.post(
    "/",
    {
      schema: {
        body: {
          type: "object",
          required: ["userId", "accountId", "type", "amount", "date"],
          properties: {
            userId: { type: "string", format: "uuid" },
            accountId: { type: "string", format: "uuid" },
            categoryId: { type: "string", format: "uuid", nullable: true },
            type: { type: "string", enum: ["INCOME", "EXPENSE"] },
            amount: { type: "number", exclusiveMinimum: 0 },
            date: { type: "string", format: "date-time" },
            description: { type: "string", maxLength: 255, nullable: true }
          },
          additionalProperties: false
        }
      }
    },
    async (req, reply) => {
      // @ts-ignore
      const { userId, accountId, categoryId, type, amount, date, description } = req.body;

      const delta = new Prisma.Decimal(type === "INCOME" ? amount : -amount);

      const [created] = await prisma.$transaction([
        prisma.transaction.create({
          data: { userId, accountId, categoryId: categoryId ?? null, type, amount, date, description }
        }),
        prisma.account.update({
          where: { id: accountId },
          data: { balance: { increment: delta } }
        })
      ]);

      return reply.code(201).send(created);
    }
  );
};

export default routes;