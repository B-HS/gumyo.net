import { Children, type FC, isValidElement, type PropsWithChildren, type ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { KOREAN_MARKDOWN_LABELS } from '@features/markdown/korean-markdown-labels.constant'
import { renderHtml } from '@features/markdown/render-html'
import { renderMarkdown } from '@features/markdown/render-markdown'
import { isNestedWithin } from '@features/trender/content-view/is-nested-within'
import { createRenderCache } from '@features/trender/content-view/render-cache'
import { looksLikeHtml } from '@shared/trender/lib/looks-like-html'
import { unwrapEscapedHtml } from '@shared/trender/lib/unwrap-escaped-html'
import { EmptyState } from '@shared/ui/empty-state'
import { ExternalAnchor } from '@shared/ui/external-anchor'
import { Prose } from '@shared/ui/prose'

export type ContentViewProps = {
    type: 'article' | 'report'
    id: number
    content: string | null
    /** Address of the original. Relative links and images of the body are resolved against it. */
    sourceUrl?: string
}

type RenderedBody = { status: 'rendered' | 'empty'; body: ReactNode } | { status: 'failed' }

const MAX_NESTING_DEPTH = 256
const DEEP_LIST_CLASS_NAME = '[&_li_li_li_li_li_li_li_li>:is(ul,ol)]:ps-0'
const EMPTY_BODY = { status: 'empty', body: null } as const

const renderedBodies = createRenderCache<RenderedBody>()

const hasBody = (body: ReactNode) =>
    isValidElement<PropsWithChildren>(body) && Children.toArray(body.props.children).some((child) => typeof child !== 'string' || child.trim() !== '')

const renderArticleBody = (content: string, baseUrl?: string) => {
    const body = unwrapEscapedHtml(content)
    return looksLikeHtml(body)
        ? renderHtml(body, { labels: KOREAN_MARKDOWN_LABELS, baseUrl })
        : renderMarkdown(body, { labels: KOREAN_MARKDOWN_LABELS, maxImageHeight: null, baseUrl })
}

const convertBody = ({ type, id, content, sourceUrl }: ContentViewProps & { content: string }) => {
    try {
        const { content: body } =
            type === 'report'
                ? renderMarkdown(content, { labels: KOREAN_MARKDOWN_LABELS, maxImageHeight: null })
                : renderArticleBody(content, sourceUrl)
        if (isNestedWithin(body, MAX_NESTING_DEPTH)) return body
        console.error(`[trender] 본문의 태그가 너무 깊다: ${type} ${id}`)
    } catch (error) {
        console.error(`[trender] 본문을 바꾸지 못했다: ${type} ${id} (${error instanceof Error ? error.name : 'unknown'})`)
    }

    return null
}

const renderBody = (props: ContentViewProps & { content: string }): RenderedBody => {
    const body = convertBody(props)
    if (body === null) return { status: 'failed' }
    return hasBody(body) ? { status: 'rendered', body } : EMPTY_BODY
}

/** Body of an article, written in HTML or Markdown, or of a report, which is always Markdown. A body that cannot be drawn leaves the page as it is. */
export const ContentView: FC<ContentViewProps> = ({ type, id, content, sourceUrl }) => {
    const rendered = content?.trim() ? renderedBodies.read({ type, id, content }, () => renderBody({ type, id, content, sourceUrl })) : EMPTY_BODY

    if (rendered.status === 'empty') return <EmptyState size='section' title='본문이 없습니다.' />
    if (rendered.status === 'failed')
        return (
            <EmptyState
                size='section'
                title='본문을 표시할 수 없습니다'
                action={
                    sourceUrl ? (
                        <Button asChild variant='outline' size='sm'>
                            <ExternalAnchor href={sourceUrl} newTabHint='(새 탭에서 열림)'>
                                원문 보기
                            </ExternalAnchor>
                        </Button>
                    ) : undefined
                }
            />
        )

    return <Prose className={DEEP_LIST_CLASS_NAME}>{rendered.body}</Prose>
}
