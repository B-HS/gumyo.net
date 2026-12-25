import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { CommentItem } from '@features/comment/comment-item'

const BODY = '오하라를 추천합니다.\n오전에 가면 조용합니다.'

const renderItem = (props: Partial<ComponentProps<typeof CommentItem>> = {}) =>
    render(
        <ul>
            <CommentItem avatar={null} author='김하늘' timestamp={<time>2026.12.25 09:30</time>} {...props}>
                {props.children ?? BODY}
            </CommentItem>
        </ul>,
    )

describe('CommentItem', () => {
    test('목록의 항목 하나이고 본문의 줄바꿈을 남긴다', () => {
        renderItem()
        const item = screen.getByRole('listitem')

        expect(within(item).getByText('김하늘').tagName).toBe('SPAN')
        expect(item.querySelector('[data-slot="plain-text"]')?.textContent).toBe(BODY)
    })

    test('동작과 아래 버튼이 없으면 빈 자리를 남기지 않는다', () => {
        renderItem({ actions: null, footer: null })
        expect(screen.queryByRole('button')).toBeNull()
        expect(screen.getByRole('article').querySelector('div:empty')).toBeNull()
    })

    test('글자가 아닌 자식은 본문 자리에 그대로 그린다', () => {
        renderItem({ children: <textarea aria-label='댓글' /> })

        expect(screen.getByRole('textbox', { name: '댓글' }).closest('p')).toBeNull()
    })

    test('답글 목록은 같은 항목 안에서 본문 다음에 온다', () => {
        renderItem({
            thread: (
                <ul aria-label='답글'>
                    <CommentItem avatar={null} author='이바다' timestamp={null} isReply>
                        고맙습니다.
                    </CommentItem>
                </ul>
            ),
        })
        const replies = screen.getByRole('list', { name: '답글' })

        expect(replies.parentElement?.tagName).toBe('LI')
        expect(replies.previousElementSibling?.tagName).toBe('ARTICLE')
        expect(within(replies).getByRole('article').classList.contains('sm:ps-15')).toBe(true)
    })
})
