const { query, transaction } = require('../database/connection');

class AIDecisionRepository {
  // Create a new AI decision
  async create(decisionData) {
    const {
      model_id,
      decision_type,
      input_data,
      output_data,
      confidence_score,
      reasoning,
      factors,
      alternatives,
      train_id,
      route_id
    } = decisionData;

    const sql = `
      INSERT INTO ai_decisions (
        model_id, decision_type, input_data, output_data, confidence_score,
        reasoning, factors, alternatives, train_id, route_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      model_id, decision_type, 
      JSON.stringify(input_data), JSON.stringify(output_data), 
      confidence_score, JSON.stringify(reasoning), 
      JSON.stringify(factors), JSON.stringify(alternatives),
      train_id, route_id
    ];

    const result = await query(sql, values);
    return result.rows[0];
  }

  // Get AI decisions with pagination and filtering
  async getDecisions(filters = {}) {
    const { 
      decision_type, 
      implementation_status, 
      limit = 50, 
      offset = 0,
      start_date,
      end_date 
    } = filters;

    let sql = `
      SELECT 
        ad.*,
        am.name as model_name,
        am.version as model_version,
        am.algorithm_type,
        t.train_number,
        t.train_name
      FROM ai_decisions ad
      JOIN ai_models am ON ad.model_id = am.model_id
      LEFT JOIN trains t ON ad.train_id = t.train_id
      WHERE 1=1
    `;
    
    const values = [];
    let paramCount = 1;

    if (decision_type) {
      sql += ` AND ad.decision_type = $${paramCount}`;
      values.push(decision_type);
      paramCount++;
    }

    if (implementation_status) {
      sql += ` AND ad.implementation_status = $${paramCount}`;
      values.push(implementation_status);
      paramCount++;
    }

    if (start_date) {
      sql += ` AND ad.created_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      sql += ` AND ad.created_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    sql += ` ORDER BY ad.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await query(sql, values);
    return result.rows;
  }

  // Update decision status
  async updateStatus(decisionId, status, overrideReason = null, overrideBy = null) {
    const sql = `
      UPDATE ai_decisions 
      SET 
        implementation_status = $1,
        human_override = $2,
        override_reason = $3,
        override_by = $4,
        updated_at = NOW()
      WHERE decision_id = $5
      RETURNING *
    `;

    const values = [
      status,
      overrideReason !== null,
      overrideReason,
      overrideBy,
      decisionId
    ];

    const result = await query(sql, values);
    return result.rows[0];
  }

  // Get decision effectiveness metrics
  async getEffectivenessMetrics(days = 30) {
    const sql = `
      SELECT 
        decision_type,
        COUNT(*) as total_decisions,
        AVG(confidence_score) as avg_confidence,
        COUNT(*) FILTER (WHERE implementation_status = 'implemented') as implemented_count,
        COUNT(*) FILTER (WHERE human_override = true) as override_count,
        (COUNT(*) FILTER (WHERE implementation_status = 'implemented')::FLOAT / COUNT(*) * 100) as implementation_rate
      FROM ai_decisions 
      WHERE created_at > NOW() - INTERVAL '${days} days'
      GROUP BY decision_type
      ORDER BY total_decisions DESC
    `;

    const result = await query(sql);
    return result.rows;
  }
}

class AuditLogRepository {
  // Create audit log entry
  async create(logData) {
    const {
      user_id,
      user_role,
      user_name,
      action,
      category,
      resource_type,
      resource_id,
      details,
      old_values,
      new_values,
      outcome,
      severity,
      ip_address,
      user_agent,
      session_id
    } = logData;

    const sql = `
      INSERT INTO audit_logs (
        user_id, user_role, user_name, action, category, resource_type,
        resource_id, details, old_values, new_values, outcome, severity,
        ip_address, user_agent, session_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *
    `;

    const values = [
      user_id, user_role, user_name, action, category, resource_type,
      resource_id, JSON.stringify(details), JSON.stringify(old_values),
      JSON.stringify(new_values), outcome, severity, ip_address, user_agent, session_id
    ];

    const result = await query(sql, values);
    return result.rows[0];
  }

  // Get audit logs with filtering
  async getLogs(filters = {}) {
    const {
      user_id,
      category,
      resource_type,
      action,
      outcome,
      severity,
      start_date,
      end_date,
      limit = 100,
      offset = 0
    } = filters;

    let sql = `
      SELECT 
        al.*,
        u.full_name,
        u.email
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.user_id
      WHERE 1=1
    `;

    const values = [];
    let paramCount = 1;

    if (user_id) {
      sql += ` AND al.user_id = $${paramCount}`;
      values.push(user_id);
      paramCount++;
    }

    if (category) {
      sql += ` AND al.category = $${paramCount}`;
      values.push(category);
      paramCount++;
    }

    if (resource_type) {
      sql += ` AND al.resource_type = $${paramCount}`;
      values.push(resource_type);
      paramCount++;
    }

    if (action) {
      sql += ` AND al.action ILIKE $${paramCount}`;
      values.push(`%${action}%`);
      paramCount++;
    }

    if (outcome) {
      sql += ` AND al.outcome = $${paramCount}`;
      values.push(outcome);
      paramCount++;
    }

    if (severity) {
      sql += ` AND al.severity = $${paramCount}`;
      values.push(severity);
      paramCount++;
    }

    if (start_date) {
      sql += ` AND al.created_at >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      sql += ` AND al.created_at <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    sql += ` ORDER BY al.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await query(sql, values);
    return result.rows;
  }

  // Get audit statistics
  async getStatistics(days = 30) {
    const sql = `
      SELECT 
        category,
        outcome,
        COUNT(*) as count,
        DATE_TRUNC('day', created_at) as log_date
      FROM audit_logs 
      WHERE created_at > NOW() - INTERVAL '${days} days'
      GROUP BY category, outcome, DATE_TRUNC('day', created_at)
      ORDER BY log_date DESC, count DESC
    `;

    const result = await query(sql);
    return result.rows;
  }
}

class PerformanceMetricsRepository {
  // Create performance metric
  async create(metricData) {
    const {
      train_id,
      route_id,
      metric_type,
      metric_value,
      measurement_unit,
      measurement_date,
      measurement_time,
      baseline_value,
      target_value,
      category,
      source,
      metadata
    } = metricData;

    const sql = `
      INSERT INTO performance_metrics (
        train_id, route_id, metric_type, metric_value, measurement_unit,
        measurement_date, measurement_time, baseline_value, target_value,
        category, source, metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `;

    const values = [
      train_id, route_id, metric_type, metric_value, measurement_unit,
      measurement_date, measurement_time, baseline_value, target_value,
      category, source, JSON.stringify(metadata)
    ];

    const result = await query(sql, values);
    return result.rows[0];
  }

  // Get metrics with aggregation
  async getMetrics(filters = {}) {
    const {
      metric_type,
      train_id,
      start_date,
      end_date,
      category,
      aggregation = 'daily' // daily, weekly, monthly
    } = filters;

    let dateTrunc;
    switch (aggregation) {
      case 'weekly':
        dateTrunc = 'week';
        break;
      case 'monthly':
        dateTrunc = 'month';
        break;
      default:
        dateTrunc = 'day';
    }

    let sql = `
      SELECT 
        metric_type,
        AVG(metric_value) as avg_value,
        MIN(metric_value) as min_value,
        MAX(metric_value) as max_value,
        COUNT(*) as measurement_count,
        AVG(baseline_value) as avg_baseline,
        AVG(target_value) as avg_target,
        DATE_TRUNC('${dateTrunc}', measurement_date) as period
      FROM performance_metrics
      WHERE 1=1
    `;

    const values = [];
    let paramCount = 1;

    if (metric_type) {
      sql += ` AND metric_type = $${paramCount}`;
      values.push(metric_type);
      paramCount++;
    }

    if (train_id) {
      sql += ` AND train_id = $${paramCount}`;
      values.push(train_id);
      paramCount++;
    }

    if (category) {
      sql += ` AND category = $${paramCount}`;
      values.push(category);
      paramCount++;
    }

    if (start_date) {
      sql += ` AND measurement_date >= $${paramCount}`;
      values.push(start_date);
      paramCount++;
    }

    if (end_date) {
      sql += ` AND measurement_date <= $${paramCount}`;
      values.push(end_date);
      paramCount++;
    }

    sql += ` GROUP BY metric_type, DATE_TRUNC('${dateTrunc}', measurement_date)`;
    sql += ` ORDER BY period DESC, metric_type`;

    const result = await query(sql, values);
    return result.rows;
  }

  // Get comparison metrics (before vs after optimization)
  async getComparisonMetrics(beforeDate, afterDate, train_id = null) {
    let sql = `
      WITH before_metrics AS (
        SELECT 
          metric_type,
          AVG(metric_value) as before_value
        FROM performance_metrics
        WHERE measurement_date < $1
    `;

    let afterSql = `
      ), after_metrics AS (
        SELECT 
          metric_type,
          AVG(metric_value) as after_value
        FROM performance_metrics
        WHERE measurement_date >= $2
    `;

    const values = [beforeDate, afterDate];
    let paramCount = 3;

    if (train_id) {
      sql += ` AND train_id = $${paramCount}`;
      afterSql += ` AND train_id = $${paramCount}`;
      values.push(train_id);
      paramCount++;
    }

    sql += ` GROUP BY metric_type`;
    afterSql += ` GROUP BY metric_type`;

    const finalSql = sql + afterSql + `
      )
      SELECT 
        COALESCE(b.metric_type, a.metric_type) as metric_type,
        b.before_value,
        a.after_value,
        CASE 
          WHEN b.before_value > 0 THEN 
            ((a.after_value - b.before_value) / b.before_value * 100)
          ELSE 0
        END as improvement_percentage
      FROM before_metrics b
      FULL OUTER JOIN after_metrics a ON b.metric_type = a.metric_type
      ORDER BY improvement_percentage DESC NULLS LAST
    `;

    const result = await query(finalSql, values);
    return result.rows;
  }
}

class SimulationRepository {
  // Create simulation scenario
  async createScenario(scenarioData) {
    const {
      scenario_name,
      scenario_type,
      description,
      created_by,
      parameters,
      baseline_metrics,
      predicted_metrics,
      improvement_percentage,
      risk_assessment,
      cost_analysis
    } = scenarioData;

    const sql = `
      INSERT INTO simulation_scenarios (
        scenario_name, scenario_type, description, created_by, parameters,
        baseline_metrics, predicted_metrics, improvement_percentage,
        risk_assessment, cost_analysis
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      scenario_name, scenario_type, description, created_by,
      JSON.stringify(parameters), JSON.stringify(baseline_metrics),
      JSON.stringify(predicted_metrics), improvement_percentage,
      JSON.stringify(risk_assessment), JSON.stringify(cost_analysis)
    ];

    const result = await query(sql, values);
    return result.rows[0];
  }

  // Run simulation and store results
  async runSimulation(scenario_id, resultsData) {
    return await transaction(async (client) => {
      // Update scenario run count and last run time
      await client.query(`
        UPDATE simulation_scenarios 
        SET 
          run_count = run_count + 1,
          last_run_at = NOW(),
          status = 'running'
        WHERE scenario_id = $1
      `, [scenario_id]);

      // Get current run number
      const runResult = await client.query(`
        SELECT run_count FROM simulation_scenarios WHERE scenario_id = $1
      `, [scenario_id]);

      const run_number = runResult.rows[0].run_count;

      // Insert simulation result
      const insertResult = await client.query(`
        INSERT INTO simulation_results (
          scenario_id, run_number, results_data, performance_comparison,
          insights, recommendations, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `, [
        scenario_id,
        run_number,
        JSON.stringify(resultsData.results_data),
        JSON.stringify(resultsData.performance_comparison),
        JSON.stringify(resultsData.insights),
        JSON.stringify(resultsData.recommendations),
        'completed'
      ]);

      // Update scenario status
      await client.query(`
        UPDATE simulation_scenarios 
        SET status = 'completed'
        WHERE scenario_id = $1
      `, [scenario_id]);

      return insertResult.rows[0];
    });
  }

  // Get scenarios with results
  async getScenarios(filters = {}) {
    const { created_by, scenario_type, status, limit = 20, offset = 0 } = filters;

    let sql = `
      SELECT 
        ss.*,
        u.full_name as creator_name,
        COUNT(sr.result_id) as total_runs,
        MAX(sr.start_time) as last_run_time
      FROM simulation_scenarios ss
      LEFT JOIN users u ON ss.created_by = u.user_id
      LEFT JOIN simulation_results sr ON ss.scenario_id = sr.scenario_id
      WHERE 1=1
    `;

    const values = [];
    let paramCount = 1;

    if (created_by) {
      sql += ` AND ss.created_by = $${paramCount}`;
      values.push(created_by);
      paramCount++;
    }

    if (scenario_type) {
      sql += ` AND ss.scenario_type = $${paramCount}`;
      values.push(scenario_type);
      paramCount++;
    }

    if (status) {
      sql += ` AND ss.status = $${paramCount}`;
      values.push(status);
      paramCount++;
    }

    sql += ` GROUP BY ss.scenario_id, u.full_name`;
    sql += ` ORDER BY ss.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    values.push(limit, offset);

    const result = await query(sql, values);
    return result.rows;
  }
}

module.exports = {
  AIDecisionRepository,
  AuditLogRepository,
  PerformanceMetricsRepository,
  SimulationRepository
};