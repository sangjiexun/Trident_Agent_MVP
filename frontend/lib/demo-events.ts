// Vercel Serverless API — Trident Demo Mode
// 当部署到 Vercel（无后端 FastAPI）时，用内置示例数据让前端信号台完整可看。
// 生产模式：设置 NEXT_PUBLIC_API_URL 指向真实后端后，本路由不会被调用。

export type DemoEvent = {
  id: number
  timestamp: string
  ai_time: string
  source: string
  news_text: string
  action: 'BUY' | 'SELL' | 'HOLD'
  score: number
  reason: string
  market_category: 'CRYPTO' | 'GOLD' | 'OIL' | 'MACRO' | 'OTHER'
  target_asset: string
  parent_id: number | null
  child_count: number
  reasoning_path: string
  vip_tag: string
  entry_price: number | null
  exit_price: number | null
  max_price: number | null
  min_price: number | null
  max_price_time: number
  min_price_time: number
  entry_time: string
  is_correct: string
  settled: number
  doubao_action: string
  doubao_reasoning: string
  deepseek_action: string
  deepseek_reasoning: string
  gemini_action: string
  gemini_reasoning: string
  grok_action: string
  grok_reasoning: string
  prediction_type: string
  event_phase: string
  market_confirmation: string
  expected_horizon: string
  invalidation_condition: string
  decision_context: string
  mfe_pct: number | null
  mae_pct: number | null
  forward_pnl: number | null
  mfe_time_mins: number | null
  chatgpt_action: string
  chatgpt_reasoning: string
  cluster_size: number
}

// 基于 dashboard/trident_signals_sample.xlsx 的真实样例（5 条）
// 时间戳用"今天"动态生成，让 Demo 看起来是实时数据
function buildDemoEvents(): DemoEvent[] {
  const now = Date.now()
  const min = 60 * 1000
  const mk = (id: number, minsAgo: number, e: Partial<DemoEvent>): DemoEvent => {
    const ts = new Date(now - minsAgo * min).toISOString()
    const base: DemoEvent = {
      id,
      timestamp: ts,
      ai_time: ts,
      source: 'FinancialJuice',
      action: 'BUY',
      score: 0.7,
      reason: '',
      news_text: '',
      market_category: 'GOLD',
      target_asset: 'XAU',
      parent_id: null,
      child_count: 1,
      reasoning_path: '',
      vip_tag: '',
      entry_price: null,
      exit_price: null,
      max_price: null,
      min_price: null,
      max_price_time: 0,
      min_price_time: 0,
      entry_time: '',
      is_correct: '',
      settled: 0,
      doubao_action: 'BUY',
      doubao_reasoning: '',
      deepseek_action: 'BUY',
      deepseek_reasoning: '',
      gemini_action: 'BUY',
      gemini_reasoning: '',
      grok_action: 'BUY',
      grok_reasoning: '',
      prediction_type: 'continuation',
      event_phase: 'mid',
      market_confirmation: 'unknown',
      expected_horizon: '1-3d',
      invalidation_condition: '',
      decision_context: '{}',
      mfe_pct: null,
      mae_pct: null,
      forward_pnl: null,
      mfe_time_mins: null,
      chatgpt_action: 'BUY',
      chatgpt_reasoning: '',
      cluster_size: 1,
    }
    return { ...base, ...e }
  }

  return [
    mk(1, 3, {
      action: 'BUY', score: 0.75, market_category: 'GOLD', target_asset: 'XAU',
      vip_tag: '[FED]',
      news_text: '美联储主席鲍威尔发表鸽派讲话，暗示降息可能在下个月提上日程，市场流动性预期改善。',
      reason: '鸽派信号暗示货币政策转向，流动性宽松预期主导市场，黄金有望突破 2400 关键位。',
      reasoning_path: '[驱动力] 鲍威尔鸽派信号暗示货币政策转向，流动性宽松预期主导市场。→[水位博弈] 黄金处于年内高位但未过度拥挤，降息预期提供进一步上行空间。→[跨资产联动] 债券收益率下行预期利好黄金，美股科技股承压导致资金轮动。→[反共识结论] 市场过度定价鹰派风险，鸽派反转将推动黄金突破 2400。',
      doubao_reasoning: '鲍威尔讲话偏鸽，利好风险资产，黄金看涨。',
      deepseek_reasoning: '降息预期支撑贵金属，XAU 目标 2400。',
      gemini_reasoning: 'Monetary easing expectations support gold. Bullish.',
      grok_reasoning: 'Fed pivot + weak USD = gold up. Long bias confirmed.',
      chatgpt_reasoning: '流动性宽松预期利好黄金，维持看多。',
      entry_price: 2350.5, exit_price: 2370.0, max_price: 2375.0, min_price: 2345.0,
      is_correct: 'WIN', settled: 1, mfe_pct: 1.04, mae_pct: -0.21, forward_pnl: 0.83,
      cluster_size: 3,
    }),
    mk(2, 8, {
      action: 'BUY', score: 0.82, market_category: 'OIL', target_asset: 'WTI',
      vip_tag: '[OPEC+]',
      news_text: 'OPEC+ 宣布意外减产 50 万桶/日，原油供应收紧预期强烈，地缘政治风险溢价上升。',
      reason: 'OPEC+ 意外减产直接收紧供需平衡，供应冲击主导定价，WTI 有望重回 90 美元。',
      reasoning_path: '[驱动力] OPEC+ 意外减产直接收紧原油供需平衡，供应冲击主导定价。→[水位博弈] 原油处于中期整理区间下沿，减产推动价格快速脱离成本区。→[跨资产联动] 原油上涨推高通胀预期，利空长期债券，间接支撑黄金。→[反共识结论] 市场对 OPEC+ 团结度预期过低，减产执行力度将超预期。',
      doubao_reasoning: 'OPEC+ 减产超预期，供应收紧，原油多单持有。',
      deepseek_reasoning: '供应冲击 + 地缘溢价，WTI 看多。',
      gemini_reasoning: 'Supply cut tightens market. Oil bullish.',
      grok_reasoning: 'OPEC+ surprise cut → oil squeeze. Long WTI.',
      chatgpt_reasoning: '减产执行若超预期，原油上行空间打开。',
      entry_price: 85.2, exit_price: 86.8, max_price: 87.5, min_price: 84.8,
      is_correct: 'WIN', settled: 1, mfe_pct: 2.7, mae_pct: -0.47, forward_pnl: 1.88,
      cluster_size: 4,
    }),
    mk(3, 15, {
      action: 'SELL', score: 0.58, market_category: 'GOLD', target_asset: 'XAU',
      news_text: '美国 10 年期国债收益率突破 4.5%，科技股承压，资金流向避险资产黄金。',
      reason: '收益率上行实际利率走高压制金价短期波动，但避险买盘提供支撑，信号中性偏多。',
      reasoning_path: '[驱动力] 美债收益率突破 4.5%，实际利率上行压制金价。→[水位博弈] 黄金短线超买，回调压力累积。→[跨资产联动] 科技股承压资金轮动，避险需求支撑黄金。→[反共识结论] 收益率与避险双因素对冲，金价区间震荡概率大。',
      doubao_reasoning: '收益率上行利空黄金，但避险需求托底。',
      deepseek_reasoning: '实际利率上行，XAU 短期承压。',
      gemini_reasoning: 'Rising yields vs safe-haven demand — mixed.',
      grok_reasoning: 'Yield spike caps gold upside near-term.',
      chatgpt_reasoning: '多空因素交织，黄金维持震荡判断。',
      entry_price: 2380.0, exit_price: 2390.0, max_price: 2395.0, min_price: 2370.0,
      is_correct: 'WIN', settled: 1, mfe_pct: 0.63, mae_pct: -0.42, forward_pnl: 0.42,
      cluster_size: 2,
    }),
    mk(4, 28, {
      action: 'BUY', score: 0.65, market_category: 'CRYPTO', target_asset: 'BTC',
      news_text: '比特币 ETF 资金流入创历史新高，机构配置需求强劲，突破关键阻力位。',
      reason: 'ETF 资金流入创历史新高，机构配置需求强劲，BTC 站稳关键阻力位。',
      reasoning_path: '[驱动力] 比特币 ETF 资金流入创历史新高，机构配置需求强劲。→[水位博弈] BTC 突破关键阻力位后空头回补加速。→[跨资产联动] 加密与纳指相关性回升，风险偏好改善。→[反共识结论] 市场低估 ETF 持续流入的边际定价力。',
      doubao_reasoning: 'ETF 流入强劲，BTC 突破后看延续。',
      deepseek_reasoning: '机构资金持续流入，BTC 多头格局。',
      gemini_reasoning: 'ETF inflows hit record — crypto bullish.',
      grok_reasoning: 'Institutional demand drives BTC higher.',
      chatgpt_reasoning: '突破确认 + 资金流入，BTC 看多。',
      entry_price: 67500.0, exit_price: 68500.0, max_price: 69200.0, min_price: 66800.0,
      is_correct: 'WIN', settled: 1, mfe_pct: 2.52, mae_pct: -1.04, forward_pnl: 1.48,
      cluster_size: 5,
    }),
    mk(5, 55, {
      action: 'BUY', score: 0.45, market_category: 'GOLD', target_asset: 'XAU',
      news_text: '中国央行宣布降准 25 个基点，释放长期流动性，支持实体经济复苏。',
      reason: '央行降准释放长期流动性，人民币资产风险偏好回升，对黄金影响中性偏多。',
      reasoning_path: '[驱动力] 中国央行降准 25bp 释放长期流动性。→[水位博弈] 流动性宽松利好大宗商品整体估值。→[跨资产联动] 人民币企稳削弱美元，间接支撑黄金。→[反共识结论] 市场对国内流动性宽松传导至黄金的路径定价不足。',
      doubao_reasoning: '降准利好流动性，黄金中性偏多。',
      deepseek_reasoning: '流动性宽松环境利好贵金属。',
      gemini_reasoning: 'PBOC easing supports macro liquidity — mild gold support.',
      grok_reasoning: 'Liquidity injection → soft USD → gold bid.',
      chatgpt_reasoning: '降准传导温和，黄金略偏多。',
      entry_price: 2345.0, exit_price: 2355.0, max_price: 2360.0, min_price: 2338.0,
      is_correct: 'WIN', settled: 1, mfe_pct: 0.64, mae_pct: -0.3, forward_pnl: 0.43,
      cluster_size: 2,
    }),
  ]
}

export const demoEvents: DemoEvent[] = buildDemoEvents()
