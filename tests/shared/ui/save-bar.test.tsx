import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { type FC, useState } from 'react'
import { SaveBar, type SaveBarLabels, type SaveBarProps, type SaveStatus } from '@shared/ui/save-bar'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'

const LABELS: SaveBarLabels = {
    dirty: '저장 안 된 변경',
    saving: '저장 중',
    saved: '저장됨',
    failed: '저장 실패',
    conflict: '저장 충돌',
    invalid: '입력 확인 필요',
    reset: '되돌리기',
    save: '저장',
    resetTitle: '변경 되돌리기',
    resetDescription: '마지막으로 저장한 내용으로 돌아갑니다.',
    resetConfirm: '버리기',
    resetCancel: '취소',
}

const ignore = () => undefined

const renderBar = (props: Partial<SaveBarProps> & { status: SaveStatus }) => render(<SaveBar labels={LABELS} onReset={ignore} {...props} />)
const getSave = () => screen.getByRole<HTMLButtonElement>('button', { name: '저장' })
const getReset = () => screen.getByRole<HTMLButtonElement>('button', { name: '되돌리기' })
const readStatus = () => screen.getByRole('status').textContent

const EditSample: FC = () => {
    const [status, setStatus] = useState<SaveStatus>('dirty')

    return (
        <>
            <input aria-label='이름' />
            <SaveBar labels={LABELS} status={status} onReset={() => setStatus('clean')} onSave={() => setStatus('saved')} />
        </>
    )
}

const readBlock = (button: HTMLButtonElement) => [button.disabled, button.getAttribute('aria-disabled')]

describe('SaveBar 의 초점', () => {
    test('저장을 마쳐도 누른 버튼에 초점이 남고, 떠나면 disabled 가 된다', async () => {
        render(<EditSample />)
        focusByKeyboard(getSave())
        await act(async () => fireEvent.click(getSave()))
        expect(document.activeElement === getSave()).toBe(true)
        expect([readStatus(), ...[getSave(), getReset()].map(readBlock)]).toEqual(['저장됨', [false, 'true'], [false, 'true']])

        act(() => screen.getByRole('textbox', { name: '이름' }).focus())
        expect([getSave(), getReset()].map(readBlock)).toEqual([
            [true, null],
            [true, null],
        ])
    })

    test('되돌리면 창이 닫힌 뒤 되돌리기에 초점이 오고 다시 열리지 않는다', async () => {
        render(<EditSample />)
        focusByKeyboard(getReset())
        await act(async () => fireEvent.click(getReset()))
        await act(async () => fireEvent.click(screen.getByRole('button', { name: '버리기' })))
        await waitFor(() => expect(document.activeElement === getReset()).toBe(true))
        expect(readBlock(getReset())).toEqual([false, 'true'])

        fireEvent.click(getReset())
        expect(screen.queryByRole('alertdialog')).toBeNull()
    })

    test('초점을 받지 않은 누름은 바로 disabled 로 막는다', () => {
        render(<EditSample />)
        fireEvent.click(getSave())

        expect(readBlock(getSave())).toEqual([true, null])
    })
})

describe('SaveBar', () => {
    test('바뀐 것이 없거나 저장을 마치면 두 버튼이 막힌다', () => {
        const { rerender } = renderBar({ status: 'clean' })
        expect([readStatus(), getReset().disabled, getSave().disabled]).toEqual(['', true, true])

        rerender(<SaveBar labels={LABELS} status='saved' savedTime='14:03' onReset={ignore} />)
        expect([readStatus(), getReset().disabled, getSave().disabled]).toEqual(['저장됨 14:03', true, true])
    })

    test('고치거나 저장하지 못하면 두 버튼이 켜지고 상태를 알린다', () => {
        const { rerender } = renderBar({ status: 'dirty' })

        for (const status of ['dirty', 'failed', 'conflict', 'invalid'] as const) {
            rerender(<SaveBar labels={LABELS} status={status} onReset={ignore} />)
            expect([readStatus(), getReset().disabled, getSave().disabled]).toEqual([LABELS[status], false, false])
        }
    })

    test('저장하는 동안 초점을 잃지 않게 aria-disabled 로 막고 다시 저장하지 않는다', () => {
        const onSave = mock()
        renderBar({ status: 'saving', onSave })
        fireEvent.click(getSave())

        expect(getSave().disabled).toBe(false)
        expect(getSave().getAttribute('aria-disabled')).toBe('true')
        expect(onSave).not.toHaveBeenCalled()
    })

    test('저장이 아닌 이유로도 두 버튼을 막을 수 있다', () => {
        renderBar({ status: 'conflict', isLocked: true })

        expect([readStatus(), getReset().disabled, getSave().disabled]).toEqual(['저장 충돌', true, true])
    })

    test('저장만 막으면 되돌리기는 쓸 수 있다', () => {
        renderBar({ status: 'invalid', isSaveBlocked: true })

        expect([readStatus(), getReset().disabled, getSave().disabled]).toEqual(['입력 확인 필요', false, true])
    })

    test('저장 버튼을 찾을 이름을 바꿀 수 있다', () => {
        renderBar({ status: 'dirty', saveSlot: 'site-settings-save' })

        expect(getSave().dataset.slot).toBe('site-settings-save')
    })

    test('formId 가 있으면 폼 밖에서 그 폼을 제출한다', () => {
        const onSubmit = mock((event: SubmitEvent) => event.preventDefault())
        render(<form id='settings' />)
        document.querySelector('form')?.addEventListener('submit', onSubmit)
        renderBar({ status: 'dirty', formId: 'settings' })

        expect([getSave().type, getSave().getAttribute('form')]).toEqual(['submit', 'settings'])
        fireEvent.click(getSave())
        expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    test('되돌리기는 한 번 묻고 확인해야 실행한다', async () => {
        const onReset = mock()
        renderBar({ status: 'dirty', onReset })

        fireEvent.click(getReset())
        expect(screen.getByRole('alertdialog', { name: '변경 되돌리기' })).toBeDefined()
        expect(onReset).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('button', { name: '버리기' }))
        await waitFor(() => expect(onReset).toHaveBeenCalledTimes(1))
    })

    test('되돌릴 수 없는 화면에는 되돌리기를 그리지 않는다', () => {
        renderBar({ status: 'dirty', onReset: undefined })

        expect(screen.queryByRole('button', { name: '되돌리기' })).toBeNull()
    })

    test('단축키는 저장할 수 있을 때만 보이고 저장 버튼이 읽어 준다', () => {
        const { container, rerender } = renderBar({ status: 'clean', hasShortcut: true })
        expect(container.querySelector('kbd')).toBeNull()

        rerender(<SaveBar labels={LABELS} status='dirty' hasShortcut />)
        expect(container.querySelector('kbd')).not.toBeNull()
        expect(getSave().getAttribute('aria-keyshortcuts')).toBe('Meta+S Control+S')
    })
})
