import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { BarSheet } from '@shared/ui/bar-sheet'

const DESCRIPTION = '주요 화면으로 이동합니다.'
const warnings = [spyOn(console, 'error'), spyOn(console, 'warn')]

const renderSheet = (props: Partial<ComponentProps<typeof BarSheet>> = {}) => {
    const onOpenChange = mock()
    render(
        <BarSheet isOpen size='detail' title='신고 내용' description={DESCRIPTION} closeLabel='닫기' onOpenChange={onOpenChange} {...props}>
            본문
        </BarSheet>,
    )
    return onOpenChange
}

beforeEach(() => warnings.forEach((warning) => warning.mockClear()))

afterEach(() => expect(warnings.map(({ mock: { calls } }) => calls)).toEqual([[], []]))

describe('BarSheet', () => {
    test('제목과 설명이 창의 이름과 설명이 된다', () => {
        renderSheet()
        const dialog = screen.getByRole('dialog', { name: '신고 내용' })

        expect(document.getElementById(dialog.getAttribute('aria-describedby') ?? '')?.textContent).toBe(DESCRIPTION)
        expect(screen.getByRole('heading').textContent).toBe('신고 내용')
    })

    test('제목이 사이트 링크면 따로 넘긴 이름을 쓰고 링크는 그대로 보인다', () => {
        renderSheet({ size: 'menu', title: <a href='/'>Sample</a>, accessibleTitle: '탐색 메뉴', footer: '바닥' })

        expect(screen.getByRole('dialog', { name: '탐색 메뉴' }).textContent).toContain('바닥')
        expect(screen.getByRole('link', { name: 'Sample' }).getAttribute('href')).toBe('/')
    })

    test('본문에 누를 것이 없어도 Tab 이 본문에 머물러 키보드로 읽을 수 있다', () => {
        renderSheet()
        const close = screen.getByRole('button', { name: '닫기' })
        close.focus()
        fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })

        expect([document.activeElement?.textContent, document.activeElement?.classList.contains('overflow-y-auto')]).toEqual(['본문', true])
    })

    test('닫기 칸과 Esc 로 닫는다', () => {
        const onOpenChange = renderSheet()

        fireEvent.click(screen.getByRole('button', { name: '닫기' }))
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

        expect(onOpenChange.mock.calls).toEqual([[false], [false]])
    })
})
