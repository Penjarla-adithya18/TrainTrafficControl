import prisma from '../lib/prisma';

export class SimulationRepo {
  async createScenario(data: any) {
    return prisma.simulation_scenarios.create({
      data: {
        scenario_name: data.scenario_name,
        scenario_type: data.scenario_type,
        description: data.description ?? undefined,
        created_by: data.created_by ?? undefined,
        parameters: data.parameters,
        baseline_metrics: data.baseline_metrics ?? undefined,
        predicted_metrics: data.predicted_metrics ?? undefined,
        improvement_percentage: data.improvement_percentage ?? undefined,
        risk_assessment: data.risk_assessment ?? undefined,
        cost_analysis: data.cost_analysis ?? undefined,
        status: data.status ?? 'draft',
      }
    });
  }

  async runScenario(scenario_id: string, results: any) {
    // emulate a transaction sequence
    const scenario = await prisma.simulation_scenarios.update({
      where: { scenario_id },
      data: { run_count: { increment: 1 }, last_run_at: new Date(), status: 'running' }
    });

    const runNumber = scenario.run_count as number;

    const result = await prisma.simulation_results.create({
      data: {
        scenario_id,
        run_number: runNumber,
        status: 'completed',
        results_data: results.results_data ?? {},
        performance_comparison: results.performance_comparison ?? {},
        insights: results.insights ?? {},
        recommendations: results.recommendations ?? {},
      }
    });

    await prisma.simulation_scenarios.update({ where: { scenario_id }, data: { status: 'completed' } });

    return result;
  }

  async list(params: { created_by?: string; scenario_type?: string; status?: string; page?: number; pageSize?: number; }) {
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(params.pageSize) || 20));
    const where: any = {};
    if (params.created_by) where.created_by = params.created_by;
    if (params.scenario_type) where.scenario_type = params.scenario_type;
    if (params.status) where.status = params.status;

    const [items, total] = await Promise.all([
      prisma.simulation_scenarios.findMany({
        where,
        orderBy: { created_at: 'desc' },
        include: {
          simulation_results: { select: { result_id: true, start_time: true, status: true }, orderBy: { start_time: 'desc' } }
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.simulation_scenarios.count({ where }),
    ]);
    return { items, total, page, pageSize, pages: Math.ceil(total / pageSize) };
  }
}
