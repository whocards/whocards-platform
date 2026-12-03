// The app isn't forced RTL: Hebrew mirrors through `direction`, which flips start/end but never left/right.
// shortcut: regex on literals, so `pl-${n}` and computed keys slip through; upgrade if one ships.
const KEY = /^(margin|padding)(Left|Right)$|^border(Top|Bottom)?(Left|Right)/
const CLASS = /^-?(ml|mr|pl|pr)-(\d|px|auto|\[)|^border-[lr](-|$)|^rounded-(l|r|tl|tr|bl|br)(-|$)/

const physicalClasses = (text) =>
  text.split(/\s+/).filter((token) => CLASS.test(token.slice(token.lastIndexOf(':') + 1)))

const rule = {
  meta: {
    type: 'problem',
    docs: {description: 'Bans left/right margin, padding and border sides; use start/end.'},
  },
  create(context) {
    const report = (node, what) =>
      context.report({
        node,
        message: `${what} stays put in Hebrew. Use start/end (marginStart, paddingEnd, borderStartWidth, ms-, pe-, border-s), or disable with why it's physical.`,
      })
    const checkText = (node, text) => {
      for (const token of physicalClasses(text)) report(node, `Class \`${token}\``)
    }
    return {
      Property(node) {
        const name = node.computed
          ? undefined
          : node.key.type === 'Identifier'
            ? node.key.name
            : node.key.value
        if (typeof name === 'string' && KEY.test(name)) report(node.key, `\`${name}\``)
      },
      Literal(node) {
        if (typeof node.value === 'string') checkText(node, node.value)
      },
      TemplateElement(node) {
        checkText(node, node.value.raw)
      },
    }
  },
}

// oxlint-disable-next-line import/no-default-export -- oxlint loads a plugin's default export
export default {meta: {name: 'whocards'}, rules: {'no-physical-sides': rule}}
