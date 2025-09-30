import { FastifyPluginAsync } from "fastify";
import { prisma } from "../lib/prisma";

const routes: FastifyPluginAsync = async (app) => {
  // Criar categoria
  app.post(
    "/",
    {
      schema: {
        body: {
          type: "object",
          required: ["userId", "name", "type"],
          properties: {
            userId: { type: "string", format: "uuid" },
            name: { type: "string", minLength: 1, maxLength: 50 },
            type: { type: "string", enum: ["INCOME", "EXPENSE"] }
          },
          additionalProperties: false
        }
      }
    },
    async (req, reply) => {
      // @ts-ignore
      const { userId, name, type } = req.body;
      const created = await prisma.category.create({ data: { userId, name, type } });
      return reply.code(201).send(created);
    }
  );

  // Listar categorias de um usuário (opcional filtrar por type)
  app.get(
    "/",
    {
      schema: {
        querystring: {
          type: "object",
          required: ["userId"],
          properties: {
            userId: { type: "string", format: "uuid" },
            type: { type: "string", enum: ["INCOME", "EXPENSE"] }
          },
          additionalProperties: false
        }
      }
    },
    async (req) => {
      // @ts-ignore
      const { userId, type } = req.query;
      return prisma.category.findMany({
        where: { userId, ...(type ? { type } : {}) },
        orderBy: { createdAt: "desc" }
      });
    }
  );

  // Atualizar nome/type da categoria
  app.patch(
    "/:id",
    {
      schema: {
        params: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } },
        body: {
          type: "object",
          properties: {
            name: { type: "string", minLength: 1, maxLength: 50 },
            type: { type: "string", enum: ["INCOME", "EXPENSE"] }
          },
          additionalProperties: false,
          minProperties: 1
        }
      }
    },
    async (req, reply) => {
      // @ts-ignore
      const { id } = req.params;
      // @ts-ignore
      const data = req.body;
      try {
        const updated = await prisma.category.update({ where: { id }, data });
        return updated;
      } catch (err: any) {
        if (err.code === "P2025") return reply.code(404).send({ error: "category_not_found" });
        app.log.error(err);
        return reply.code(500).send({ error: "internal_error" });
      }
    }
  );

  // Remover categoria (bloqueia se houver transações usando a categoria)
  app.delete(
    "/:id",
    {
      schema: {
        params: { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } }
      }
    },
    async (req, reply) => {
      // @ts-ignore
      const { id } = req.params;
      const refs = await prisma.transaction.count({ where: { categoryId: id } });
      if (refs > 0) {
        return reply.code(409).send({ error: "category_in_use", refs });
      }
      try {
        await prisma.category.delete({ where: { id } });
        return reply.code(204).send();
      } catch (err: any) {
        if (err.code === "P2025") return reply.code(404).send({ error: "category_not_found" });
        app.log.error(err);
        return reply.code(500).send({ error: "internal_error" });
      }
    }
  );
};

export default routes;