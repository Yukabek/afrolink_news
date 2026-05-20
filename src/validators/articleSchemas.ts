import { z } from "zod";

const statusSchema = z.enum(["Draft", "Published"]);

export const createArticleSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, "Title is required").max(150, "Title cannot exceed 150 characters"),
    content: z.string().trim().min(50, "Content must be at least 50 characters"),
    category: z.string().trim().min(1, "Category is required"),
    status: statusSchema.default("Draft")
  })
});

export const updateArticleSchema = z.object({
  params: z.object({
    id: z.string().uuid("Article id must be a UUID")
  }),
  body: z
    .object({
      title: z.string().trim().min(1, "Title is required").max(150, "Title cannot exceed 150 characters").optional(),
      content: z.string().trim().min(50, "Content must be at least 50 characters").optional(),
      category: z.string().trim().min(1, "Category is required").optional(),
      status: statusSchema.optional()
    })
    .refine((value) => Object.keys(value).length > 0, "At least one field is required")
});

export const articleIdSchema = z.object({
  params: z.object({
    id: z.string().uuid("Article id must be a UUID")
  })
});

export const listArticlesSchema = z.object({
  query: z.object({
    category: z.string().trim().min(1).optional(),
    author: z.string().trim().min(1).optional(),
    q: z.string().trim().min(1).optional(),
    page: z.coerce.number().int().positive().optional(),
    pageSize: z.coerce.number().int().positive().max(100).optional()
  })
});

export const listMineSchema = z.object({
  query: z.object({
    includeDeleted: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => value === "true"),
    page: z.coerce.number().int().positive().optional(),
    pageSize: z.coerce.number().int().positive().max(100).optional()
  })
});
