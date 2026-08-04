if (!Object.groupBy) {
  Object.groupBy = (items, callback) => items.reduce((groups, item, index) => {
    const key = callback(item, index)
    groups[key] ||= []
    groups[key].push(item)
    return groups
  }, {})
}

const { default: withNuxt } = await import('./.nuxt/eslint.config.mjs')

export default withNuxt(
  {
    ignores: ['.nuxt/**', '.output/**', 'node_modules/**', 'backend/**', 'frontend/**', 'dashboard/**'],
  },
  {
    rules: {
      'vue/max-attributes-per-line': ['error', {
        singleline: 2,
        multiline: 1,
      }],
      'vue/first-attribute-linebreak': ['error', {
        singleline: 'ignore',
        multiline: 'below',
      }],
      'vue/html-closing-bracket-newline': ['error', {
        singleline: 'never',
        multiline: 'always',
      }],
      'vue/singleline-html-element-content-newline': 'error',
      'vue/html-indent': ['error', 2, {
        attribute: 1,
        baseIndent: 0,
        closeBracket: 0,
        alignAttributesVertically: true,
        ignores: [],
      }],
      '@stylistic/max-statements-per-line': ['error', { max: 1 }],
      'curly': ['error', 'multi-line'],
    },
  },
)
