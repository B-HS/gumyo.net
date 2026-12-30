import type { Node } from '@tiptap/pm/model'
import { compute } from '@features/memo/calculation/compute'
import { evaluate } from '@features/memo/calculation/evaluate'
import type { Rates } from '@features/memo/calculation/rates'

/** A line in which an answer stands behind the `=` of its sum. */
export type AnsweredLine = { pos: number; answer: string; from: number; to: number; result: string | null }

const OBJECT_CHARACTER = '\uFFFC'
const VARIABLE_PATTERN = /^\s*(\p{L}[\p{L}\p{N}_]*)\s*=\s*(.+?)\s*$/u
const ANSWER_PATTERN = /^(.*[^\s=<>!:]\s*=\s*)([^=]*\d[^=]*?)\s*$/u
const EQUALS = '='

export const readLine = (node: Node) => node.textBetween(0, node.content.size, undefined, OBJECT_CHARACTER)

const isCode = (node: Node) => node.type.spec.code === true

const assign = (variables: Map<string, number>, line: string) => {
    const [, name, text] = VARIABLE_PATTERN.exec(line) ?? []
    const value = name === undefined || text === undefined ? null : evaluate(text, variables)
    if (name !== undefined && value !== null) variables.set(name, value)
    return name !== undefined
}

/** The names that got a number in the lines above. A later line wins. */
export const readVariables = (doc: Node, end: number) => {
    const variables = new Map<string, number>()
    doc.nodesBetween(0, end, (node, pos) => {
        if (!node.isTextblock || pos + node.nodeSize > end || isCode(node)) return
        assign(variables, readLine(node))
    })
    return variables
}

/** The lines with an answer, and what each of them comes to by now. */
export const listAnsweredLines = (doc: Node, rates: Rates | null): readonly AnsweredLine[] => {
    const variables = new Map<string, number>()
    const lines: AnsweredLine[] = []
    doc.descendants((node, pos) => {
        if (!node.isTextblock) return !node.isAtom
        if (isCode(node) || !node.textContent.includes(EQUALS)) return false
        const line = readLine(node)
        if (assign(variables, line)) return false
        const [, sum = '', answer = ''] = ANSWER_PATTERN.exec(line) ?? []
        if (answer === '') return false
        const from = pos + 1 + sum.length
        lines.push({ pos, answer, from, to: from + answer.length, result: compute(sum.replace(/\s*=\s*$/, ''), variables, rates) })
        return false
    })
    return lines
}
