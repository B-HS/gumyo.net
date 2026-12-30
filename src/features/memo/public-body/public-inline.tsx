import type { FC, ReactNode } from 'react'
import type { PublicNode } from '@entities/memo/publication/public-page.schema'
import { isButtonLink } from '@entities/memo/automation/button-link'
import { createMarkerAttributes, createTextAttributes } from '@entities/memo/body/body-style'
import { isMentionLink } from '@entities/memo/comment/mention-text'
import { isBodyLink, isMemoLink } from '@features/memo/body-schema/body-link'
import { MathView } from '@features/memo/math/math-view'
import { readText } from '@features/memo/public-body/read-attributes'
import { PAGE_PATH } from '@shared/memo/constants/site'
import { createPublicHref } from '@shared/memo/lib/public-address'

type Mark = NonNullable<PublicNode['marks']>[number]

type PublicInlineProps = { nodes: readonly PublicNode[]; slug: string; unnamed: string }

const MEMO_LINK = new RegExp(`^${PAGE_PATH}([\\w-]+)`)

const MARK_TAGS: Readonly<Record<string, 'strong' | 'em' | 's' | 'u' | 'code'>> = {
    bold: 'strong',
    italic: 'em',
    strike: 's',
    underline: 'u',
    code: 'code',
}

/** A link to another memo leads to where that is published. Of somebody who was mentioned, and of a button, only the name is left. */
const wrapLink = (children: ReactNode, href: string, slug: string) => {
    if (isMentionLink(href) || isButtonLink(href)) return children
    if (isMemoLink(href)) return <a href={createPublicHref(slug, MEMO_LINK.exec(href)?.[1] ?? null)}>{children}</a>
    return (
        <a href={href} target='_blank' rel='noopener noreferrer nofollow'>
            {children}
        </a>
    )
}

const wrapMark = (children: ReactNode, { type, attrs }: Mark, slug: string) => {
    if (type === 'link') return typeof attrs?.href === 'string' && isBodyLink(attrs.href) ? wrapLink(children, attrs.href, slug) : children
    if (type === 'textStyle') return <span {...createTextAttributes(attrs ?? {})}>{children}</span>
    if (type === 'highlight') return <mark {...createMarkerAttributes(attrs ?? {})}>{children}</mark>
    const Tag = MARK_TAGS[type]
    return Tag === undefined ? children : <Tag>{children}</Tag>
}

const InlineNode: FC<{ node: PublicNode; slug: string; unnamed: string }> = ({ node, slug, unnamed }) => {
    switch (node.type) {
        case 'text':
            return (node.marks ?? []).reduce<ReactNode>((children, mark) => wrapMark(children, mark, slug), node.text)
        case 'hardBreak':
            return <br />
        case 'pageMention': {
            const pageId = readText(node, 'pageId')
            return pageId === null ? null : <a href={createPublicHref(slug, pageId)}>{readText(node, 'title') ?? unnamed}</a>
        }
        case 'tag':
            return <span className='border border-border px-1 text-xs'>#{readText(node, 'name')}</span>
        case 'dateMention':
            return (
                <time className='font-mono text-xs'>
                    {[readText(node, 'from'), readText(node, 'to')].filter((value) => value !== null).join(' ~ ')}
                </time>
            )
        case 'inlineMath':
            return <MathView latex={readText(node, 'latex') ?? ''} />
        default:
            return null
    }
}

/** The letters of a line with what stands between them. */
export const PublicInline: FC<PublicInlineProps> = ({ nodes, slug, unnamed }) =>
    nodes.map((node, index) => <InlineNode key={index} node={node} slug={slug} unnamed={unnamed} />)
