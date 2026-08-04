import ExcelJS from 'exceljs'
import { defineEventHandler, setHeader } from 'h3'
import { getDatabase } from '../../db'

export default defineEventHandler(async (event) => {
  const rows = getDatabase()
    .prepare(
      `
    SELECT ad.id, rn.timestamp, rn.source, rn.content AS news_text,
      UPPER(ad.suggested_action) AS action, ad.sentiment_score AS score,
      ad.reasoning_path, ad.reasoning, ad.extra_models_consensus,
      ad.target_asset, ad.vip_tag, ad.entry_price, ad.exit_price,
      ad.max_price, ad.min_price, ad.max_price_time, ad.min_price_time,
      ad.entry_time, ad.is_correct, ad.cluster_size, ad.prediction_type,
      ad.event_phase, ad.market_confirmation, ad.expected_horizon,
      ad.invalidation_condition, ad.decision_context, ad.mfe_pct,
      ad.mae_pct, ad.forward_pnl, ad.mfe_time_mins
    FROM ai_decisions ad INNER JOIN raw_news rn ON rn.id = ad.news_id
    WHERE date(ad.created_at) >= date('now', 'localtime', '-5 days')
      AND UPPER(ad.suggested_action) IN ('BUY', 'SELL')
      AND UPPER(ad.target_asset) IN ('XAU', 'GOLD', 'BTC', 'WTI')
      AND ad.entry_price IS NOT NULL
    ORDER BY ad.id DESC
  `,
    )
    .all() as Array<Record<string, unknown>>
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Signals')
  sheet.columns = [
    { header: 'ID', key: 'id' },
    { header: '时间', key: 'timestamp' },
    { header: '新闻', key: 'news_text' },
    { header: '资产', key: 'asset' },
    { header: '方向', key: 'action' },
    { header: '评分', key: 'score' },
    { header: '入场价', key: 'entry_price' },
    { header: '最高价', key: 'max_price' },
    { header: '最低价', key: 'min_price' },
    { header: '出场价', key: 'exit_price' },
    { header: 'MFE%', key: 'mfe_pct' },
    { header: 'MAE%', key: 'mae_pct' },
    { header: 'MFE时间(min)', key: 'mfe_time_mins' },
    { header: '高影响', key: 'high_impact' },
    { header: '结果', key: 'verdict' },
    { header: 'VIP', key: 'vip_tag' },
    { header: 'Kimi K3理由', key: 'reasoning' },
    { header: '模型共识', key: 'consensus' },
  ]
  for (const row of rows) {
    const action = String(row.action || '')
    const asset = String(row.target_asset || '').toUpperCase()
    const mfe = row.mfe_pct == null ? null : Number(row.mfe_pct)
    const threshold = asset === 'XAU' || asset === 'GOLD' ? 1 : asset === 'WTI' ? 1.5 : 2
    sheet.addRow({
      id: row.id,
      timestamp: row.timestamp,
      news_text: String(row.news_text || '')
        .replace(/\[hash:[a-f0-9]+\]\s*/i, '')
        .slice(0, 200),
      asset,
      action,
      score: Number(row.score || 0),
      entry_price: row.entry_price,
      max_price: row.max_price,
      min_price: row.min_price,
      exit_price: row.exit_price,
      mfe_pct: mfe,
      mae_pct: row.mae_pct,
      mfe_time_mins: row.mfe_time_mins,
      high_impact: mfe != null && mfe > threshold ? '是' : '否',
      verdict: row.is_correct || '-',
      vip_tag: row.vip_tag || '',
      reasoning: String(row.reasoning_path || row.reasoning || '').slice(0, 2000),
      consensus: row.extra_models_consensus || '',
    })
  }
  const buffer = await workbook.xlsx.writeBuffer()
  setHeader(
    event,
    'content-type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  setHeader(event, 'content-disposition', 'attachment; filename=trident_signals.xlsx')
  return buffer
})
