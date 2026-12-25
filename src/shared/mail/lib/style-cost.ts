type RuleScope = {
    rules: CSSRuleList
    selectorCount: number
    isScoped: boolean
}

const NESTED_SELECTOR_COST = 5
const SIBLING_STEP_COST = 0.3
const DESCENDANT_STEP_COST = 0.1

const QUOTED_OR_ESCAPED_PATTERN = /"(?:\\[\s\S]|[^"\\])*"|\\[\s\S]/g
const HAS_PATTERN = /:has\(/g
const SIBLING_SEARCH_PATTERN = /~(?!=)| of /g
const DESCENDANT_PATTERN = /[^\s,(>+~]\s(?=[^\s,)>+~])/g

const COLUMN_PROPERTIES = ['column-count', 'column-width', 'column-height']
const COLUMN_FREE_VALUES = ['auto', 'initial', 'unset', 'revert', 'revert-layer']

const hasNestedRules = (rule: CSSRule): rule is CSSGroupingRule => 'cssRules' in rule

const hasStyle = (rule: CSSRule): rule is CSSStyleRule => 'style' in rule

const isScopeRule = (rule: CSSRule) => 'start' in rule && 'end' in rule

export const flattenRuleColumns = (sheets: Iterable<CSSStyleSheet>) => {
    const pendingRules = Array.from(sheets, (sheet) => sheet.cssRules)
    for (let rules = pendingRules.pop(); rules; rules = pendingRules.pop()) {
        for (const rule of rules) {
            if (hasNestedRules(rule)) pendingRules.push(rule.cssRules)
            if (!hasStyle(rule)) continue
            const { style } = rule
            const canInherit = style.getPropertyValue('all') !== ''
            COLUMN_PROPERTIES.forEach((property) => {
                style.removeProperty(property)
                if (canInherit) style.setProperty(property, 'auto', style.getPropertyPriority('all'))
            })
        }
    }
}

const hasInlineColumns = ({ style }: HTMLElement) =>
    [...COLUMN_PROPERTIES, 'all'].some(
        (property) => Array.from(style).includes(property) && !COLUMN_FREE_VALUES.includes(style.getPropertyValue(property)),
    )

const hasNestedInlineColumns = (doc: Document) => {
    const columnBoxes = new Set<Element | null>([...doc.querySelectorAll<HTMLElement>('[style]')].filter(hasInlineColumns))
    return [...columnBoxes].some((box) => {
        let ancestor = box?.parentElement
        while (ancestor && !columnBoxes.has(ancestor)) ancestor = ancestor.parentElement
        return !!ancestor
    })
}

const measureTree = (doc: Document) => {
    const depths = new Map<Element | null, number>()
    const searchSteps = new Map<Element | null, number>()
    let descendantSteps = 0
    let siblingSteps = 0
    for (const element of doc.querySelectorAll('*')) {
        const depth = (depths.get(element.parentElement) ?? 0) + 1
        const steps = (searchSteps.get(element.previousElementSibling ?? element.parentElement) ?? 0) + 1
        depths.set(element, depth)
        searchSteps.set(element, steps)
        descendantSteps += depth
        siblingSteps += steps
    }
    return { elementCount: depths.size, descendantSteps, siblingSteps }
}

const measureSelectors = (selectorText: string) => {
    const text = selectorText.replace(QUOTED_OR_ESCAPED_PATTERN, '')
    const count = (pattern: RegExp) => text.match(pattern)?.length ?? 0
    return {
        selectorCount: text.split(',').reduce((total, selector) => total + Math.max(1, selector.split('&').length - 1), 0),
        isNested: text.includes('&'),
        hasCount: count(HAS_PATTERN),
        siblingSearchCount: count(SIBLING_SEARCH_PATTERN),
        descendantSearchCount: count(DESCENDANT_PATTERN),
    }
}

const measureSheetCost = (css: string, { elementCount, descendantSteps, siblingSteps }: ReturnType<typeof measureTree>) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    const pendingScopes: RuleScope[] = [{ rules: sheet.cssRules, selectorCount: 1, isScoped: false }]
    let cost = 0

    for (let scope = pendingScopes.pop(); scope; scope = pendingScopes.pop()) {
        for (const rule of scope.rules) {
            const selectors = measureSelectors('selectorText' in rule ? String(rule.selectorText) : '')
            const selectorCount = scope.selectorCount * selectors.selectorCount
            if (hasStyle(rule)) {
                const declarationCount = Math.max(1, rule.style.cssText.split(';').length - 1)
                const searchCost =
                    elementCount ** 2 * selectors.hasCount +
                    siblingSteps * SIBLING_STEP_COST * selectors.siblingSearchCount +
                    descendantSteps * DESCENDANT_STEP_COST * (selectors.descendantSearchCount + Number(scope.isScoped))
                cost += elementCount * selectorCount * (declarationCount + (selectors.isNested ? NESTED_SELECTOR_COST : 0))
                cost += scope.selectorCount * searchCost
            }
            if (hasNestedRules(rule)) pendingScopes.push({ rules: rule.cssRules, selectorCount, isScoped: scope.isScoped || isScopeRule(rule) })
        }
    }
    return cost
}

export const measureStyleCost = (html: string) => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    if (hasNestedInlineColumns(doc)) return Infinity
    const tree = measureTree(doc)
    return [...doc.querySelectorAll('style')].reduce((total, style) => total + measureSheetCost(style.textContent, tree), 0)
}
