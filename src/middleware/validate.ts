import type { RequestHandler } from "express";
import type { z } from "zod";

export function validate(schema: z.ZodTypeAny): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query
    });

    if (!result.success) {
      next(result.error);
      return;
    }

    res.locals.validated = result.data;
    next();
  };
}
