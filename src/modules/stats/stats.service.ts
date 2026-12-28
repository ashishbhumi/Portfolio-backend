import { Injectable } from '@nestjs/common';

import {
  BUDGET_TIER_MIDPOINT_PAISE,
  BUDGET_TIER_MIDPOINT_USD,
  USD_TO_INR,
} from '@/common/constants/budget-bands';
import type { BudgetTier, Currency, LeadStatus } from '@/common/constants/enums';
import { BookingsService } from '@/modules/bookings/bookings.service';
import { LeadsAdminService } from '@/modules/leads/leads-admin.service';
import { LeadsRepository } from '@/modules/leads/repositories/leads.repository';

import { istDateKey, lastIstWeeks } from './ist-weeks.util';

const DAY_MS = 86_400_000;
const CLOSED: LeadStatus[] = ['won', 'lost'];
const WEEKS = 8;
const TOP_SOURCES = 6;

interface Facets {
  thisWeek: { n: number }[];
  lastWeek: { n: number }[];
  hot: { n: number }[];
  conversion: { total: number; won: number }[];
  pipeline: { _id: { tier: BudgetTier; currency: Currency }; n: number }[];
  perWeek: { _id: string; hot: number; other: number }[];
  sources: { _id: string; count: number }[];
}

@Injectable()
export class StatsService {
  constructor(
    private readonly leads: LeadsRepository,
    private readonly leadsAdmin: LeadsAdminService,
    private readonly bookings: BookingsService,
  ) {}

  async overview(now = new Date()) {
    const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
    const twoWeeksAgo = new Date(now.getTime() - 14 * DAY_MS);
    const ninetyDaysAgo = new Date(now.getTime() - 90 * DAY_MS);
    const weeks = lastIstWeeks(now, WEEKS);

    // One round trip for every lead number: $facet runs the sub-pipelines on the same input.
    const [facetsP, callsBooked, counts, recent, upcomingCalls] = await Promise.all([
      this.leads.collection
        .aggregate<Facets>([
          {
            $facet: {
              thisWeek: [{ $match: { createdAt: { $gte: weekAgo } } }, { $count: 'n' }],
              lastWeek: [
                { $match: { createdAt: { $gte: twoWeeksAgo, $lt: weekAgo } } },
                { $count: 'n' },
              ],
              hot: [{ $match: { score: 'hot', status: { $nin: CLOSED } } }, { $count: 'n' }],
              conversion: [
                { $match: { createdAt: { $gte: ninetyDaysAgo } } },
                {
                  $group: {
                    _id: null,
                    total: { $sum: 1 },
                    won: { $sum: { $cond: [{ $eq: ['$status', 'won'] }, 1, 0] } },
                  },
                },
              ],
              pipeline: [
                { $match: { status: { $nin: CLOSED } } },
                {
                  $group: {
                    _id: { tier: '$brief.budget.tier', currency: '$brief.budget.currency' },
                    n: { $sum: 1 },
                  },
                },
              ],
              perWeek: [
                { $match: { createdAt: { $gte: weeks[0] } } },
                {
                  $group: {
                    _id: {
                      $dateToString: {
                        format: '%Y-%m-%d',
                        timezone: 'Asia/Kolkata',
                        date: {
                          $dateTrunc: {
                            date: '$createdAt',
                            unit: 'week',
                            startOfWeek: 'monday',
                            timezone: 'Asia/Kolkata',
                          },
                        },
                      },
                    },
                    hot: { $sum: { $cond: [{ $eq: ['$score', 'hot'] }, 1, 0] } },
                    other: { $sum: { $cond: [{ $eq: ['$score', 'hot'] }, 0, 1] } },
                  },
                },
              ],
              sources: [
                { $match: { createdAt: { $gte: ninetyDaysAgo } } },
                {
                  $project: {
                    source: {
                      $let: {
                        vars: {
                          utm: {
                            $toLower: { $trim: { input: { $ifNull: ['$source.utmSource', ''] } } },
                          },
                          host: {
                            $regexFind: {
                              input: { $ifNull: ['$source.referrer', ''] },
                              regex: /^https?:\/\/(?:www\.)?([^/:?#]+)/i,
                            },
                          },
                        },
                        in: {
                          $cond: [
                            { $ne: ['$$utm', ''] },
                            '$$utm',
                            {
                              // $toLower(null) is "", so default before lowering
                              $toLower: {
                                $ifNull: [{ $arrayElemAt: ['$$host.captures', 0] }, 'direct'],
                              },
                            },
                          ],
                        },
                      },
                    },
                  },
                },
                { $group: { _id: '$source', count: { $sum: 1 } } },
                { $sort: { count: -1, _id: 1 } },
                { $limit: TOP_SOURCES },
              ],
            },
          },
        ])
        .exec(),
      this.bookings.countScheduledSince(new Date(now.getTime() - 30 * DAY_MS)),
      this.leads.counts(),
      this.leadsAdmin.list({ page: 1, limit: 5 }),
      this.bookings.upcoming(3),
    ]);
    const f = facetsP[0];

    const conv = f.conversion[0];
    const pipelineInr = f.pipeline.reduce((sum, { _id, n }) => {
      const each =
        _id.currency === 'USD'
          ? BUDGET_TIER_MIDPOINT_USD[_id.tier] * USD_TO_INR * 100
          : BUDGET_TIER_MIDPOINT_PAISE[_id.tier];
      return sum + (each ?? 0) * n;
    }, 0);

    const byWeek = new Map(f.perWeek.map((w) => [w._id, w]));
    return {
      kpis: {
        newThisWeek: f.thisWeek[0]?.n ?? 0,
        newLastWeek: f.lastWeek[0]?.n ?? 0,
        hot: f.hot[0]?.n ?? 0,
        callsBooked,
        conversionRate: conv?.total ? Math.round((conv.won / conv.total) * 10_000) / 10_000 : 0,
        pipelineInr,
      },
      leadsPerWeek: weeks.map((start) => {
        const key = istDateKey(start);
        const w = byWeek.get(key);
        return { weekStart: key, hot: w?.hot ?? 0, other: w?.other ?? 0 };
      }),
      sources: f.sources.map((s) => ({ source: s._id, count: s.count })),
      byStatus: counts.byStatus,
      recentLeads: recent.items,
      upcomingCalls,
    };
  }
}
