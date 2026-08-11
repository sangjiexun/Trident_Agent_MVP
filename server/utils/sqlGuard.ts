export function assertReadonlySql(sql: string): string {
  const trimmed = sql.trim().replace(/;+\s*$/, '')
  const upper = trimmed.toUpperCase()
  if (!trimmed || !/^SELECT\b/i.test(trimmed)) {
    throw new Error(`Only a single SELECT statement is allowed: ${sql.slice(0, 120)}`)
  }
  if (trimmed.includes(';')) {
    throw new Error(`Multiple SQL statements are not allowed: ${sql.slice(0, 120)}`)
  }
  for (const keyword of ['DROP', 'ALTER', 'CREATE', 'TRUNCATE', 'ATTACH', 'DETACH', 'PRAGMA']) {
    if (new RegExp(`\\b${keyword}\\b`, 'i').test(upper)) {
      throw new Error(`DDL keyword '${keyword}' not allowed in read query: ${sql.slice(0, 120)}`)
    }
  }
  for (const keyword of ['INSERT', 'UPDATE', 'DELETE', 'REPLACE']) {
    if (new RegExp(`\\b${keyword}\\b`, 'i').test(upper)) {
      throw new Error(`Write keyword '${keyword}' not allowed in read query: ${sql.slice(0, 120)}`)
    }
  }
  if (/\bsqlite_master\b/i.test(trimmed) || /\bsqlite_schema\b/i.test(trimmed)) {
    throw new Error(`Schema tables are not allowed in read query: ${sql.slice(0, 120)}`)
  }
  return sql
}
