import dart from 'highlight.js/lib/languages/dart'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import nginx from 'highlight.js/lib/languages/nginx'
import powershell from 'highlight.js/lib/languages/powershell'
import { common, createLowlight } from 'lowlight'
import type { CodeLanguage } from '@entities/memo/body/code-language'

/** A piece of a code with what it is. `null` for plain letters. */
export type CodePiece = { text: string; kind: string | null }

type CodeTree = ReturnType<ReturnType<typeof createLowlight>['highlight']>
type CodeNode = CodeTree['children'][number]

/** Coloring a longer one would hold up the typing. */
const MAX_LENGTH = 20_000

const lowlight = createLowlight({ ...common, dart, dockerfile, nginx, powershell })

const listPieces = (node: CodeNode, kind: string | null): readonly CodePiece[] => {
    if (node.type === 'text') return [{ text: node.value, kind }]
    if (node.type !== 'element') return []
    const { className } = node.properties
    const own = Array.isArray(className) ? className.join(' ') : null
    return node.children.flatMap((child) => listPieces(child, own ?? kind))
}

/** Tells what the words of a code are, by the names of highlight.js. */
export const highlightCode = (code: string, language: CodeLanguage | null): readonly CodePiece[] =>
    language === null || !lowlight.registered(language) || code.length > MAX_LENGTH
        ? [{ text: code, kind: null }]
        : lowlight.highlight(language, code).children.flatMap((node) => listPieces(node, null))
