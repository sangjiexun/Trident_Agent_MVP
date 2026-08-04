import { describe, expect, it } from 'vitest'
import { assertReadonlySql } from '../server/utils/sqlGuard'

describe('SQL read guard', () => {
  it('allows a single SELECT', () => {
    const sql = 'SELECT id, sentiment_score FROM ai_decisions WHERE settled = 0'
    expect(assertReadonlySql(sql)).toBe(sql)
  })

  it('allows a trailing semicolon', () => {
    const sql = 'SELECT 1;'
    expect(assertReadonlySql(sql)).toBe(sql)
  })

  it.each([
    'INSERT INTO raw_news (source, content) VALUES (\'a\', \'b\')',
    'UPDATE ai_decisions SET settled = 1',
    'DELETE FROM raw_news',
    'DROP TABLE ai_decisions',
    'ALTER TABLE ai_decisions ADD COLUMN x TEXT',
    'SELECT 1; DELETE FROM raw_news',
    'SELECT 1; DROP TABLE x',
  ])('blocks %s', (sql) => {
    expect(() => assertReadonlySql(sql)).toThrow()
  })

  it('blocks schema introspection and pragmas', () => {
    expect(() => assertReadonlySql('SELECT name FROM sqlite_master')).toThrow()
    expect(() => assertReadonlySql('PRAGMA table_info(raw_news)')).toThrow()
  })
})
