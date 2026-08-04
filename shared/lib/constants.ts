import type { MarketCategory, TrackedAsset } from '../types/trident'

/** Preserved product decision from the reference implementation. */
export const VIP_SCORE_BOOST = 1.25
/** Preserved product decision from the reference implementation. */
export const BATCH_SIZE = 10
/** Preserved product decision from the reference implementation. */
export const IMPACT_THRESHOLD: Record<string, number> = {
  BTC: 2.0, ETH: 2.0, SOL: 2.0, XAU: 1.0, GOLD: 1.0, WTI: 1.5,
}
export const DEFAULT_IMPACT_THRESHOLD = 1.0
/** Preserved product decision from the reference implementation. */
export const AGG_WINDOW_HOURS = 1
/** Preserved product decision from the reference implementation. */
export const AGG_MIN_SCORE = 0.25
/** Preserved product decision from the reference implementation. */
export const CLUSTER_WINDOW_MINUTES = 30
/** Preserved product decision from the reference implementation. */
export const FORWARD_DURATION_SECONDS = 2 * 60 * 60
export const FORWARD_POLL_SECONDS = 30
export const WIN_MFE_TIME_MINUTES = 45
/** Preserved product decision from the reference implementation. */
export const LLM_CONCURRENCY = 8
export const LLM_TIMEOUT_SECONDS = 45
export const LLM_MAX_TOKENS = 2048
export const LLM_TEMPERATURE = 0.1
export const LLM_429_BACKOFF_SECONDS = [5, 10, 20] as const
/** Preserved product decision from the reference implementation. */
export const FILTER_MODEL = 'deepseek/deepseek-chat'
export const FILTER_TIMEOUT_SECONDS = 3
export const FILTER_MAX_TOKENS = 4
export const FILTER_TEMPERATURE = 0
/** Preserved product decision from the reference implementation. */
export const TRANSLATION_MODELS = [
  'Doubao',
  'google/gemini-2.5-flash',
  'deepseek/deepseek-chat',
] as const
export const TRANSLATION_TIMEOUT_SECONDS = 15
export const TRANSLATION_MAX_TOKENS = 256
export const TRANSLATION_TEMPERATURE = 0.1
/** Preserved product decision from the reference implementation. */
export const SNAPSHOT_COOLDOWN_S = 300
export const SNAPSHOT_FETCH_TIMEOUT_MS = 8000
export const SNAPSHOT_OHLCV_TIMEOUT_MS = 15000
export const SNAPSHOT_RETRY_DELAY_S = 1
export const SNAPSHOT_MAX_RETRIES = 1
export const TREND_CONSISTENCY_DAYS = 5
export const TREND_BULL_THRESHOLD = 3
export const TREND_BEAR_THRESHOLD = -3
export const MARKET_TABS: readonly MarketCategory[] = ['OTHER', 'CRYPTO', 'GOLD', 'OIL', 'MACRO']
export const TRACKED_ASSETS: readonly TrackedAsset[] = ['BTC', 'ETH', 'SOL', 'XAU', 'WTI']

/** Preserved product decision from the reference implementation. */
export const VIP_KOLS = {
  TRUMP: ['Trump', 'Donald Trump', '特朗普'],
  FED: ['Powell', 'Jerome Powell', '鲍威尔', '美联储主席'],
  MUSK: ['Musk', 'Elon Musk', '马斯克'],
} as const

/** Preserved UTF-8 keyword lists from the reference implementation. */
export const JUNK_WORDS = [
  '空投', 'airdrop', '抽奖', '赠金', '红包', '领取', '白名单', 'giveaway', 'lottery',
  '奖励发放', '福利', '返佣', '邀请返利', '注册即送', '开户即送', '新用户', '注册奖励',
  '邀请码', '推荐码', 'affiliate', 'referral', 'bonus', 'promo', '新手教程', '入门指南',
  '怎么买', '什么是', '科普', '小课堂', '初学者', '小白', '零基础', 'tutorial', 'beginner',
  'how to', '指南', '攻略', '技巧', '秘籍', 'AMA', 'Ask Me Anything', '直播预告', '直播',
  'webinar', 'Twitter Space', '社区活动', 'meetup', '线上活动', '活动预告', '活动时间',
  '敬请期待', 'NFT', 'mint', '铸造', '盲盒', '元宇宙', 'metaverse', 'GameFi', '链游', 'P2E',
  '土地', '测试网', 'testnet', 'devnet', 'previewnet', '主网上线', 'mainnet launch',
  '升级公告', '版本更新', 'patch', 'hotfix', 'sprint', '社区投票', '治理提案', 'governance',
  '提案通过', 'DAO', 'Snapshot', '投票开始', '社区治理', '周报', 'weekly report', '月报',
  'monthly report', '日报', 'daily report', '晨报', '晚报', '早报', '复盘', '总结', '回顾',
  '相关性矩阵', '相关性分析', '技术分析', 'K线图', '行情分析', '走势分析', '盘面分析', '涨粉',
  '粉丝', 'follow', '点赞', '转发抽奖', '评论有奖', '互动有奖', '打卡', '新币上线',
  '代币上线', 'token listing', '上架公告', '下架公告', 'delisting', '暂停交易', '辟谣',
  '假消息', 'fake news', '谣言', 'rumor', '不实信息', '虚假信息',
] as const

export const CORE_WORDS = [
  '美联储', 'FOMC', 'Powell', '鲍威尔', '降息', '加息', 'interest rate', '利率决议',
  '联邦基金利率', '点阵图', '央行', 'ECB', '欧洲央行', 'BOJ', '日本央行', 'BOE', '英国央行',
  'PBOC', '人民银行', 'LPR', 'MLF', '逆回购', '降准', '存款准备金', '量化宽松', 'QE',
  '量化紧缩', 'QT', '缩表', '扩表', 'taper', '缩减购债', '收益率曲线控制', 'YCC', '负利率',
  '零利率', 'NIRP', 'ZIRP', 'CPI', 'PPI', 'PCE', '通胀', '核心通胀', 'inflation', '房价',
  '房地产', '住房', '房屋销售', '抵押贷款', '非农', 'NFP', '失业率', '初请失业金', '就业数据',
  'GDP', 'PMI', 'ISM', '制造业', '服务业', '零售销售', '消费者信心', '密歇根', '耐用品订单',
  '贸易逆差', 'SEC', 'CFTC', '监管', '合规', '执法', '起诉', '罚款', '法案', '立法',
  'stablecoin', '稳定币法案', 'MiCA', 'FIT21', '禁止', 'ban', '限制', 'restriction', '牌照',
  '许可', 'license', '注册', '地缘', '战争', '冲突', '制裁', 'sanction', '中东', '伊朗',
  '以色列', '俄乌', '乌克兰', '台海', '朝鲜', 'OPEC', '欧佩克', '原油', '石油', '能源危机',
  '核', 'nuclear', '导弹', '军事', 'ETF', 'spot ETF', '期货ETF', '比特币ETF', '以太坊ETF',
  '流入', 'inflow', '流出', 'outflow', '净流入', '净流出', 'BlackRock', '贝莱德', 'Fidelity',
  '富达', 'Grayscale', '灰度', 'GBTC', 'IBIT', 'FBTC', '资产管理', 'AUM', '持仓', '增持',
  '减持', '清算', 'liquidation', '爆仓', '强制平仓', 'margin call', '挤兑', 'bank run',
  '赎回', '暂停赎回', '违约', 'default', '破产', 'bankruptcy', '暴雷', '黑客', 'hack', '被盗',
  'exploit', '漏洞', '攻击', '安全事件', '私钥', '热钱包', '冷钱包', '链上异动', '大额转账',
  'whale', '巨鲸', '特朗普', '拜登', 'Trump', 'Biden', '总统', '大选', '中选', '就职',
  '财长', '财政部长', 'Yellen', '耶伦', '流动性', 'liquidity', '做市商', 'market maker',
  '深度', '滑点', '价差', '波动率', 'VIX', '轧空', '逼空', 'short squeeze', '多头挤压',
  '美元指数', 'DXY', '美元', '美债', '国债收益率', 'yield', '收益率倒挂', '期限利差', '汇率',
  'forex', '日元', '欧元', '英镑', '去美元化', 'de-dollarization', 'BRICS', '减半', 'halving',
  '区块奖励', '供应冲击', '减仓', '仓位', '持仓量', 'OI', 'open interest', 'USDT', 'USDC',
  'DAI', '脱锚', 'depeg', '稳定币', 'Tether', 'Circle', '紧急', 'urgent', '突发', 'breaking',
  '闪崩', 'crash', '暴跌', '暴涨', '熔断',
] as const
