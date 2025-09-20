import prisma from '../lib/prisma';

export class AuditRepo {
  async create(data: any) {
    const payload: any = {
      action_type: data.action_type,
      table_name: data.table_name ?? undefined,
      record_id: data.record_id ?? undefined,
      old_values: data.old_values ?? undefined,
      new_values: data.new_values ?? undefined,
      ip_address: data.ip_address ?? undefined,
      user_agent: data.user_agent ?? undefined,
      timestamp: data.timestamp ? new Date(data.timestamp) : undefined,
    };
    if (data.user_id) {
      payload.users = { connect: { user_id: data.user_id } };
    }
    return prisma.audit_logs.create({ data: payload });
  }

  async list(params: { user_id?: string; table_name?: string; action_type?: string; record_id?: string; start_date?: string; end_date?: string; page?: number; pageSize?: number; }) {
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(200, Math.max(1, Number(params.pageSize) || 50));

    const where: any = {};
    if (params.user_id) where.user_id = params.user_id;
    if (params.table_name) where.table_name = params.table_name;
    if (params.action_type) where.action_type = { contains: params.action_type, mode: 'insensitive' } as any;
    if (params.record_id) where.record_id = params.record_id;
    if (params.start_date || params.end_date) where.timestamp = {
      gte: params.start_date ? new Date(params.start_date) : undefined,
      lte: params.end_date ? new Date(params.end_date) : undefined,
    };

    const [items, total] = await Promise.all([
      prisma.audit_logs.findMany({ where, orderBy: { timestamp: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.audit_logs.count({ where })
    ]);

    return { items, total, page, pageSize, pages: Math.ceil(total / pageSize) };
  }
}
