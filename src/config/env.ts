import dotenv from "dotenv";

dotenv.config();

export interface AppConfig {
  databaseUrl?: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  port: number;
}

export function loadConfig(): AppConfig {
  return {
    databaseUrl: process.env.DATABASE_URL,
    jwtSecret: process.env.JWT_SECRET ?? "local-development-secret-change-me",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "24h",
    port: Number(process.env.PORT ?? 3000)
  };
}
