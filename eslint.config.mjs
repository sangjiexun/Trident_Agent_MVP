if (!Object.groupBy) {
  Object.groupBy = (items, callback) =>
    items.reduce((groups, item, index) => {
      const key = callback(item, index)
      groups[key] ||= []
      groups[key].push(item)
      return groups
    }, {})
}

const { default: withNuxt } = await import('./.nuxt/eslint.config.mjs')
const { default: eslintConfigPrettier } = await import('eslint-config-prettier/flat')

export default withNuxt(
  {
    ignores: [
      '.nuxt/**',
      '.output/**',
      'node_modules/**',
      'backend/**',
      'frontend/**',
      'dashboard/**',
    ],
  },
  eslintConfigPrettier,
  {
    rules: {
      curly: ['error', 'multi-line'],
    },
  },
)
