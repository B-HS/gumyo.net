import { evaluate, type Variables } from '@features/memo/calculation/evaluate'

export type GraphLine = { id: number; text: string; expression: string }
export type GraphConstant = { name: string; value: number }
export type Graph = { curves: readonly GraphLine[]; surfaces: readonly GraphLine[]; constants: readonly GraphConstant[]; mistakes: readonly string[] }

const ASSIGNMENT = /^([\p{L}][\p{L}\p{N}_]*)\s*(?:\(\s*x\s*(?:,\s*y\s*)?\))?\s*=\s*(.+)$/u
const COMMENT = /^(?:#|\/\/)/
const HEIGHT_NAMES: readonly string[] = ['y', 'f', 'g', 'h']
const SURFACE_NAME = 'z'
/** Two numbers that no usual formula is undefined for at once. */
const PROBES = [
    { x: 0.7, y: 0.3 },
    { x: 1.9, y: 2.3 },
    { x: -1.3, y: -0.4 },
]

const isFormula = (expression: string, constants: Variables) =>
    PROBES.some(({ x, y }) => evaluate(expression, new Map([...constants, ['x', x], ['y', y]])) !== null)

/** Reads the formulas of a graph, one in each line: `y = a * x^2` is a curve, `z = x * y` a surface, and `a = 2` a number to move. */
export const readGraph = (code: string): Graph => {
    const constants = new Map<string, number>()
    const lines = code
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '' && !COMMENT.test(line))
    const formulas = lines.flatMap((text, id) => {
        const [, name, right] = ASSIGNMENT.exec(text) ?? []
        const expression = right ?? text
        const value = name === undefined || HEIGHT_NAMES.includes(name) || name === SURFACE_NAME ? null : evaluate(expression, constants)
        if (name === undefined || value === null) return [{ id, text, expression, name }]
        constants.set(name, value)
        return []
    })
    const drawn = formulas.filter(({ expression }) => isFormula(expression, constants))
    return {
        curves: drawn.filter(({ name }) => name !== SURFACE_NAME),
        surfaces: drawn.filter(({ name }) => name === SURFACE_NAME),
        constants: Array.from(constants, ([name, value]) => ({ name, value })),
        mistakes: formulas.filter((formula) => !drawn.includes(formula)).map(({ text }) => text),
    }
}
