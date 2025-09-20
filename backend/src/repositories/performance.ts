import prisma from '../lib/prisma';

export class PerformanceRepo {
  async daily(params: { page?: number; pageSize?: number; zone?: string; division?: string; start_date?: string; end_date?: string }) {
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(params.pageSize) || 30));
    const where: any = {};
    if (params.zone) where.zone = params.zone;
    if (params.division) where.division = params.division;
    if (params.start_date || params.end_date) where.metric_date = {
      gte: params.start_date ? new Date(params.start_date) : undefined,
      lte: params.end_date ? new Date(params.end_date) : undefined,
    };

    const [items, total] = await Promise.all([
      prisma.daily_performance_metrics.findMany({
        where,
        orderBy: { metric_date: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.daily_performance_metrics.count({ where }),
    ]);
    return { items, total, page, pageSize, pages: Math.ceil(total / pageSize) };
  }
}
