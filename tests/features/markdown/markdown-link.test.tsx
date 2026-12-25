import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'bun:test'
import { MarkdownLink } from '@features/markdown/markdown-link'

afterEach(cleanup)

test('제목 링크는 올릴 수 없는 터치 기기에서 늘 보이고 눌린다', () => {
    render(
        <MarkdownLink
            href='#intro'
            aria-label='소개 섹션 링크'
            node={{ type: 'element', tagName: 'a', properties: { dataHeadingLink: true }, children: [] }}
        />,
    )

    const classNames = screen.getByRole('link', { name: '소개 섹션 링크' }).className.split(' ')
    expect(classNames).toContain('pointer-coarse:pointer-events-auto')
    expect(classNames).toContain('pointer-coarse:opacity-100')
    expect(classNames).toContain('relative')
})
