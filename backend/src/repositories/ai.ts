import prisma from '../lib/prisma';

export class AIDecisionRepo {
  async list(params: { decision_type?: string; implementation_status?: string; start_date?: string; end_date?: string; page?: number; pageSize?: number }) {
    const { decision_type, implementation_status, start_date, end_date } = params;
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(params.pageSize) || 20));

    const where: any = {};
    if (decision_type) where.decision_type = decision_type;
    if (implementation_status) where.implementation_status = implementation_status as any;
    if (start_date || end_date) where.created_at = {
      gte: start_date ? new Date(start_date) : undefined,
      lte: end_date ? new Date(end_date) : undefined,
    };

    const [items, total] = await Promise.all([
      prisma.ai_decisions.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.ai_decisions.count({ where }),
    ]);
    return { items, total, page, pageSize, pages: Math.ceil(total / pageSize) };
  }

  async updateStatus(decision_id: string, status: string, override_reason?: string | null, override_by?: string | null) {
    const data: any = {
      implementation_status: status as any,
      updated_at: new Date(),
    };
    if (override_reason !== undefined) {
      data.human_override = !!override_reason;
      data.override_reason = override_reason === undefined ? undefined : override_reason;
    }
    if (override_by !== undefined) {
      if (override_by === null) {
        data.users = { disconnect: true };
      } else {
        data.users = { connect: { user_id: override_by } };
      }
    }
    return prisma.ai_decisions.update({ where: { decision_id }, data });
  }

  async create(data: any) {
    return prisma.ai_decisions.create({
      data: {
        model_id: data.model_id,
        decision_type: data.decision_type,
        input_data: data.input_data,
        output_data: data.output_data,
        confidence_score: data.confidence_score,
        reasoning: data.reasoning ?? undefined,
        factors: data.factors ?? undefined,
        alternatives: data.alternatives ?? undefined,
        train_id: data.train_id ?? undefined,
        route_id: data.route_id ?? undefined,
      }
    });
  }
}

export class AIModelRepo {
  async list(params: { page?: number; pageSize?: number; sort?: string }) {
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(params.pageSize) || 20));
    const sort = (params.sort || 'created_at:desc').split(':');
    const [field, direction] = [sort[0] as any, (sort[1] || 'desc') as 'asc' | 'desc'];

    const [items, total] = await Promise.all([
      prisma.ai_models.findMany({
        orderBy: { [field]: direction },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.ai_models.count(),
    ]);
    return { items, total, page, pageSize, pages: Math.ceil(total / pageSize) };
  }
}
