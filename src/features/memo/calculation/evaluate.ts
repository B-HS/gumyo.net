export type Variables = ReadonlyMap<string, number>

type Token = { type: 'number'; value: number; isGrouped: boolean } | { type: 'name'; value: string } | { type: 'symbol'; value: string }

/** A percentage counts as a share of what stands before it: `200 + 10%` is 220. */
type Operand = { value: number; isPercent: boolean }

export type Calculation = { value: number; isGrouped: boolean }

const TOKEN_PATTERN = /\s*(?:(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+)|(\p{L}[\p{L}\p{N}_]*)|(\S))/uy
/** Between two numbers an `x` is a multiplication. */
const TIMES_PATTERN = /([\d)])\s*x\s*(?=[\d(.])/gi
const SYMBOLS: Readonly<Record<string, string>> = { '×': '*', '·': '*', '∙': '*', '÷': '/', '−': '-', '–': '-' }
const OPERATORS = '+-*/^%()'
const PERCENT = 100
const MAX_DEPTH = 60
const DIGITS = 12
const GROUPED_FROM = 1000

const CONSTANTS: Variables = new Map([
    ['pi', Math.PI],
    ['π', Math.PI],
    ['e', Math.E],
])

const FUNCTIONS: ReadonlyMap<string, (value: number) => number> = new Map([
    ['sqrt', Math.sqrt],
    ['abs', Math.abs],
    ['round', Math.round],
    ['floor', Math.floor],
    ['ceil', Math.ceil],
    ['sin', Math.sin],
    ['cos', Math.cos],
    ['tan', Math.tan],
    ['log', Math.log10],
    ['ln', Math.log],
    ['exp', Math.exp],
])

const readTokens = (given: string): readonly Token[] => {
    const text = given.replaceAll(TIMES_PATTERN, '$1*')
    const tokens: Token[] = []
    TOKEN_PATTERN.lastIndex = 0
    for (let match = TOKEN_PATTERN.exec(text); match !== null; match = TOKEN_PATTERN.exec(text)) {
        const [, digits, name, symbol = ''] = match
        if (digits !== undefined) tokens.push({ type: 'number', value: Number(digits.replaceAll(',', '')), isGrouped: digits.includes(',') })
        else if (name !== undefined) tokens.push({ type: 'name', value: name })
        else tokens.push({ type: 'symbol', value: SYMBOLS[symbol] ?? symbol })
    }
    return tokens
}

/** Works out a sum, or returns `null` for what is none. */
const calculate = (tokens: readonly Token[], variables: Variables) => {
    const progress = { index: 0, depth: 0 }

    const peek = (symbols: string) => {
        const token = tokens[progress.index]
        return token?.type === 'symbol' && symbols.includes(token.value) ? token.value : null
    }
    const take = (symbols: string) => {
        const symbol = peek(symbols)
        if (symbol !== null) progress.index += 1
        return symbol
    }

    const readGroup = () => {
        if (take('(') === null) return null
        const operand = readSum()
        return operand === null || take(')') === null ? null : operand
    }

    const readValue = (): Operand | null => {
        const token = tokens[progress.index]
        if (token === undefined) return null
        if (token.type === 'symbol') return readGroup()
        progress.index += 1
        if (token.type === 'number') return { value: token.value, isPercent: false }
        const apply = FUNCTIONS.get(token.value.toLowerCase())
        if (apply !== undefined && peek('(') !== null) {
            const operand = readGroup()
            return operand === null ? null : { value: apply(operand.value), isPercent: false }
        }
        const value = variables.get(token.value) ?? CONSTANTS.get(token.value.toLowerCase())
        return value === undefined ? null : { value, isPercent: false }
    }

    const readPower = (): Operand | null => {
        const base = readValue()
        if (base === null || take('^') === null) return base
        const exponent = readSigned()
        return exponent === null ? null : { value: base.value ** exponent.value, isPercent: false }
    }

    const readSigned = (): Operand | null => {
        progress.depth += 1
        if (progress.depth > MAX_DEPTH) return null
        const sign = take('+-')
        const operand = sign === null ? readPower() : readSigned()
        progress.depth -= 1
        if (operand === null) return null
        const value = sign === '-' ? -operand.value : operand.value
        if (take('%') === null) return { value, isPercent: operand.isPercent }
        return { value: value / PERCENT, isPercent: true }
    }

    const readProduct = (): Operand | null => {
        let result = readSigned()
        for (let symbol = take('*/'); symbol !== null && result !== null; symbol = take('*/')) {
            const next = readSigned()
            if (next === null) return null
            result = { value: symbol === '*' ? result.value * next.value : result.value / next.value, isPercent: false }
        }
        return result
    }

    const readSum = (): Operand | null => {
        let result = readProduct()
        for (let symbol = take('+-'); symbol !== null && result !== null; symbol = take('+-')) {
            const next = readProduct()
            if (next === null) return null
            const amount: number = next.isPercent && !result.isPercent ? result.value * next.value : next.value
            result = { value: symbol === '+' ? result.value + amount : result.value - amount, isPercent: result.isPercent && next.isPercent }
        }
        return result
    }

    const result = readSum()
    return result === null || progress.index < tokens.length || !Number.isFinite(result.value) ? null : result.value
}

const isOperator = (token: Token | undefined) => token?.type === 'symbol' && OPERATORS.includes(token.value)

/** A number alone is no sum. A name is one, because it stands for a number. */
const isSum = (tokens: readonly Token[]) => tokens.length > 1 || tokens[0]?.type === 'name'

/** In a sum without commas a year or a number of a room stays as it is written. */
const isGroupedSum = (tokens: readonly Token[]) =>
    tokens.some((token) => token.type === 'number' && token.isGrouped) ||
    !tokens.some((token) => token.type === 'number' && token.value >= GROUPED_FROM)

/** Works out a value that is given to a name, such as `18,000` or `price * 2`. */
export const evaluate = (text: string, variables: Variables) => calculate(readTokens(text), variables)

/** Works out what stands at the end of a text and `isWanted`. Words may stand before it. */
const findEnd = (text: string, variables: Variables, isWanted: (tokens: readonly Token[]) => boolean): Calculation | null => {
    const tokens = readTokens(text)
    for (const index of tokens.keys()) {
        const before = tokens[index - 1]
        const rest = tokens.slice(index)
        if (isOperator(before) || (index > 0 && isOperator(rest[0]) && rest[0]?.value !== '(')) continue
        const value = isWanted(rest) ? calculate(rest, variables) : null
        if (value !== null) return { value, isGrouped: isGroupedSum(rest) }
    }
    return null
}

/** Works out the sum at the end of a text, as in `Total 3 + 4`. */
export const evaluateEnd = (text: string, variables: Variables) => findEnd(text, variables, isSum)

/** Works out a sum or takes the number at the end of a text, as in `lunch 12.50`. */
export const evaluateAmount = (text: string, variables: Variables) => findEnd(text, variables, () => true)?.value ?? null

/** Writes a result without the noise of binary fractions. */
export const formatResult = ({ value, isGrouped }: Calculation) => {
    const rounded = Number(value.toPrecision(DIGITS))
    const text = new Intl.NumberFormat('en-US', { useGrouping: isGrouped, maximumSignificantDigits: DIGITS }).format(rounded)
    return text === '-0' ? '0' : text
}
