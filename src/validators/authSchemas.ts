import { z } from "zod";

const strongPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must include at least one uppercase character")
  .regex(/[a-z]/, "Password must include at least one lowercase character")
  .regex(/[0-9]/, "Password must include at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must include at least one special character");

export const signupSchema = z.object({
  body: z.object({
    name: z.string().trim().regex(/^[A-Za-z ]+$/, "Name must contain only alphabets and spaces"),
    email: z.string().email("Email must be valid").transform((value) => value.toLowerCase()),
    password: strongPassword,
    role: z.enum(["author", "reader"], { required_error: "Role is required" })
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Email must be valid").transform((value) => value.toLowerCase()),
    password: z.string().min(1, "Password is required")
  })
});
