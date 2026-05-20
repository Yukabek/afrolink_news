import { createHash } from "node:crypto";
import type { Request } from "express";
import type { ReadLogRepository } from "../repositories/interfaces";

const REFRESH_WINDOW_MS = 10_000;

export class ReadTrackingService {
  constructor(private readonly reads: ReadLogRepository) {}

  async trackArticleRead(req: Request, articleId: string): Promise<boolean> {
    const readerId = req.auth?.id ?? null;
    const userAgent = req.get("user-agent") ?? null;
    const ipHash = hashFingerprint(`${req.ip}|${userAgent ?? ""}`);
    const input = {
      articleId,
      readerId,
      ipHash,
      userAgent
    };
    const since = new Date(Date.now() - REFRESH_WINDOW_MS);
    const recentReads = await this.reads.countRecent(input, since);

    if (recentReads > 0) {
      return false;
    }

    await this.reads.create(input);
    return true;
  }
}

function hashFingerprint(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
