'use client'

import type { Element, Root } from 'hast'
import { defaultSchema, type Schema } from 'hast-util-sanitize'
import { toString } from 'hast-util-to-string'
import type { FC } from 'react'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import rehypeReact, { type Options as RehypeReactOptions } from 'rehype-react'
import rehypeSanitize from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'
import { CodeBlock } from '@sharpening/core/components/code-block'
import { cn } from '@sharpening/core/lib/cn'
import { AiMarkdownLink } from '@features/mail/ai-markdown/ai-markdown-link'
import { rehypeParseRaw } from '@features/mail/ai-markdown/rehype-parse-raw'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type AiMarkdownProps = {
    content: string
    className?: string
}

const PLAIN_LANGUAGE = 'text'
const LANGUAGE_CLASS_PREFIX = 'language-'
const RESOURCE_TAG_NAMES = ['picture', 'source']

const SANITIZE_SCHEMA: Schema = {
    ...defaultSchema,
    tagNames: defaultSchema.tagNames?.filter((tagName) => !RESOURCE_TAG_NAMES.includes(tagName)),
    strip: [...(defaultSchema.strip ?? []), 'style'],
    protocols: { ...defaultSchema.protocols, href: [...(defaultSchema.protocols?.href ?? []), 'tel'] },
}

const PROSE_CLASS_NAME = cn(
    'prose prose-sm max-w-none text-xs leading-relaxed',
    'prose-p:my-1 prose-headings:my-2 prose-headings:text-sm prose-pre:my-0 prose-table:my-0 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5',
    'prose-code:rounded-[var(--sp-radius-control)] prose-code:border prose-code:border-border prose-code:bg-muted prose-code:px-1 prose-code:py-px prose-code:font-mono prose-code:font-normal prose-code:before:content-none prose-code:after:content-none',
)

const ELEMENT_CLASS_NAME: Partial<Record<string, string>> = {
    ul: 'list-inside list-disc whitespace-normal [li_&]:ps-6',
    ol: 'list-inside list-decimal whitespace-normal [li_&]:ps-6',
    li: 'py-1 [&>p]:inline',
    blockquote: 'my-4 border-s-4 border-muted-foreground/30 ps-4 text-muted-foreground italic',
    hr: 'my-6 border-border',
    thead: 'bg-muted/80',
    tbody: 'divide-y divide-border',
    tr: 'border-border',
    th: 'px-4 py-2 text-start text-sm font-semibold whitespace-nowrap',
    td: 'px-4 py-2 text-sm',
    sup: 'text-sm',
    sub: 'text-sm',
}

const rehypeElementClassName = () => (tree: Root) => {
    visit(tree, 'element', ({ tagName, properties }) => {
        const className = ELEMENT_CLASS_NAME[tagName]
        if (!className) return
        properties.className = [...(Array.isArray(properties.className) ? properties.className : []), className]
    })
}

const readCodeLanguage = (pre: Element) => {
    const code = pre.children.find((child) => child.type === 'element')
    const classNames = Array.isArray(code?.properties.className) ? code.properties.className : []
    const languageClassName = classNames.map(String).find((className) => className.startsWith(LANGUAGE_CLASS_PREFIX))
    return languageClassName?.slice(LANGUAGE_CLASS_PREFIX.length) ?? PLAIN_LANGUAGE
}

const COMPONENTS: RehypeReactOptions['components'] = {
    a: ({ href, children }) => <AiMarkdownLink href={href}>{children}</AiMarkdownLink>,
    img: ({ alt }) => alt,
    pre: ({ node }) => {
        if (!node) return null
        const language = readCodeLanguage(node)
        return (
            <CodeBlock
                code={toString(node)}
                language={language}
                showLineNumbers={false}
                isHighlighted={language !== PLAIN_LANGUAGE}
                className='not-prose my-2'
            />
        )
    },
    table: ({ children }) => (
        <ScrollFrame data-slot='markdown-table' orientation='horizontal' className='my-2 border border-border'>
            <table className='w-full'>{children}</table>
        </ScrollFrame>
    ),
}

const PROCESSOR = unified()
    .use(remarkParse)
    .use(remarkGfm, { singleTilde: false })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeParseRaw)
    .use(rehypeSanitize, SANITIZE_SCHEMA)
    .use(rehypeElementClassName)
    .use(rehypeReact, { Fragment, jsx, jsxs, components: COMPONENTS, passNode: true })
    .freeze()

/** Markdown of an AI answer. It loads nothing from outside: images keep only their alternative text, and links open after a confirmation. */
export const AiMarkdown: FC<AiMarkdownProps> = ({ content, className }) => (
    <div data-slot='ai-markdown' className={cn(PROSE_CLASS_NAME, className)}>
        <div className='space-y-4 whitespace-normal [&>*:first-child]:mt-0 [&>*:last-child]:mb-0'>{PROCESSOR.processSync(content).result}</div>
    </div>
)
