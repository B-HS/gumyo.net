import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'
import { ResumeEditControls } from '@widgets/resume/resume-edit-controls/resume-edit-controls'

type ControlsState = Partial<Pick<ComponentProps<typeof ResumeEditControls>, 'isEditing' | 'isStarting' | 'isSaving'>>

const renderControls = (state: ControlsState = {}) => {
    const handlers = { onStart: mock(), onSave: mock(), onCancel: mock() }
    const createControls = (next: ControlsState) => (
        <ResumeEditControls isEditing={false} isStarting={false} isSaving={false} {...handlers} {...next} />
    )
    const { container, rerender } = render(createControls(state))

    return { ...handlers, container, update: (next: ControlsState) => rerender(createControls(next)) }
}

const getNames = () => screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))

const clickAll = () => screen.getAllByRole('button').forEach((button) => fireEvent.click(button))

describe('ResumeEditControls', () => {
    test('편집 전에는 편집 버튼만 있고 누르면 시작한다', () => {
        const { onStart, onSave, onCancel } = renderControls()

        expect(getNames()).toEqual(['이력서 편집'])
        clickAll()
        expect([onStart, onSave, onCancel].map(({ mock }) => mock.calls.length)).toEqual([1, 0, 0])
    })

    test('편집 중에는 저장과 취소 버튼이 있고 각각의 일을 한다', () => {
        const { onStart, onSave, onCancel } = renderControls({ isEditing: true })

        expect(getNames()).toEqual(['저장', '편집 취소'])
        clickAll()
        expect([onStart, onSave, onCancel].map(({ mock }) => mock.calls.length)).toEqual([0, 1, 1])
    })

    test.each([{ isStarting: true }, { isEditing: true, isSaving: true }])('처리 중에는 다시 눌리지 않는다 %o', (state) => {
        const { onStart, onSave, onCancel } = renderControls(state)

        clickAll()

        expect(screen.getAllByRole('button')[0].getAttribute('aria-busy')).toBe('true')
        expect([onStart, onSave, onCancel].map(({ mock }) => mock.calls.length)).toEqual([0, 0, 0])
    })

    test('편집을 시작하고 저장을 마쳐도 초점이 같은 버튼에 남는다', () => {
        const { update } = renderControls()
        const button = screen.getByRole('button', { name: '이력서 편집' })
        button.focus()

        update({ isEditing: true })
        expect(document.activeElement === screen.getByRole('button', { name: '저장' })).toBe(true)

        update({ isEditing: false })
        expect(document.activeElement === button).toBe(true)
    })

    test('키보드로 편집을 취소하면 초점이 편집 버튼으로 간다', async () => {
        const { update } = renderControls({ isEditing: true })
        focusByKeyboard(screen.getByRole('button', { name: '편집 취소' }))

        await act(async () => update({ isEditing: false }))
        expect(document.activeElement === screen.getByRole('button', { name: '이력서 편집' })).toBe(true)
    })

    test('인쇄에는 나오지 않는다', () => {
        expect(renderControls().container.firstElementChild?.classList.contains('print:hidden')).toBe(true)
    })
})
