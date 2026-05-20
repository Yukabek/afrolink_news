import type { AnalyticsRepository } from "../repositories/interfaces";

export class AnalyticsQueue {
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private readonly analytics: AnalyticsRepository) {}

  enqueueDailyAggregation(dayIso: string): Promise<number> {
    const next = this.chain.then(() => this.analytics.aggregateReadsForDay(dayIso));
    this.chain = next.catch(() => undefined);
    return next;
  }
}
