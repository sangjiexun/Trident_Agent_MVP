let warned = false

export async function sendFeishuAlert(
  newsText: string,
  action: string,
  score: number,
  reason: string,
  newsTime = '',
): Promise<void> {
  const webhook = process.env.FEISHU_WEBHOOK_URL?.trim()
  if (!webhook) {
    if (!warned) {
      warned = true
      console.warn('[FEISHU] FEISHU_WEBHOOK_URL is empty; alerts disabled')
    }
    return
  }
  const upper = action.toUpperCase()
  const template =
    upper.includes('BUY') || upper.includes('LONG')
      ? 'green'
      : upper.includes('SELL') || upper.includes('SHORT')
        ? 'red'
        : 'grey'
  const time = newsTime ? `\n\n**News time**: ${newsTime.slice(0, 19)}` : ''
  const payload = {
    msg_type: 'interactive',
    card: {
      header: { title: { tag: 'plain_text', content: '[Trident Signal]' }, template },
      elements: [
        {
          tag: 'markdown',
          content: `**News**: ${newsText}${time}\n\n**Action**: ${action} | **Score**: ${score}\n\n**AI reasoning**: ${reason}`,
        },
      ],
    },
  }
  try {
    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    })
  } catch (error) {
    console.warn('[FEISHU] alert failed', error)
  }
}
