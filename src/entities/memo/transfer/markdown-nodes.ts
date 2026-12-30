import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import type { BodyNode } from '@entities/memo/transfer/body-node'
import { readHtml } from '@entities/memo/transfer/read-html'

const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype)

/** Reads a Markdown text as the blocks of a memo. */
export const readMarkdownNodes = (markdown: string, resolve: (address: string) => string | null): readonly BodyNode[] =>
    readHtml(processor.runSync(processor.parse(markdown)), { resolve })
