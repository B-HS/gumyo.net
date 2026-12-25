import { describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createRef, useState, type FC, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { BarIconButton } from '@shared/ui/bar-icon-button'

const LABEL = '이미지 추가'
const HINT = '저장소가 없습니다'

const renderInProvider = (children: ReactNode) => render(<TooltipProvider>{children}</TooltipProvider>)
const getButton = () => screen.getByRole('button', { name: LABEL })
const focusButton = () => act(async () => getButton().focus())

const RenameCell: FC = () => {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            <BarIconButton label={LABEL} onClick={() => setIsOpen(true)} />
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent>
                    <DialogTitle>이름 바꾸기</DialogTitle>
                    <DialogDescription>새 이름을 적습니다.</DialogDescription>
                </DialogContent>
            </Dialog>
        </>
    )
}

describe('BarIconButton', () => {
    test('켜고 끄는 칸만 aria-pressed 를 갖는다', () => {
        renderInProvider(
            <>
                <BarIconButton label='보통' />
                <BarIconButton label='켜짐' isActive />
                <BarIconButton label='꺼짐' isActive={false} />
            </>,
        )

        expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-pressed'))).toEqual([null, 'true', 'false'])
    })

    test('초점을 받으면 이름과 단축키를 툴팁으로 보인다', async () => {
        renderInProvider(<BarIconButton label={LABEL} shortcut={{ shortcutKey: 'S', hasShiftModifier: true }} />)
        await focusButton()

        expect(screen.getByRole('tooltip').textContent).toContain(LABEL)
        expect(getButton().getAttribute('aria-keyshortcuts')).toBe('Meta+Shift+S Control+Shift+S')
    })

    test('막힌 이유를 주면 눌리지 않지만 초점을 받고 이유를 보인다', async () => {
        const handleClick = mock()
        renderInProvider(<BarIconButton label={LABEL} hint={HINT} onClick={handleClick} />)
        await focusButton()
        fireEvent.click(getButton())

        expect(screen.getByRole('tooltip').textContent).toBe(HINT)
        expect([getButton().getAttribute('aria-disabled'), getButton().hasAttribute('disabled')]).toEqual(['true', false])
        expect(handleClick).not.toHaveBeenCalled()
    })

    test('처리 중이면 이름을 두고 누름을 막는다', () => {
        const handleClick = mock()
        renderInProvider(<BarIconButton label={LABEL} isBusy onClick={handleClick} />)
        fireEvent.click(getButton())

        expect(getButton().getAttribute('aria-busy')).toBe('true')
        expect(handleClick).not.toHaveBeenCalled()
    })

    test('툴팁을 끄면 초점을 받아도 뜨지 않는다', async () => {
        renderInProvider(<BarIconButton label={LABEL} hasTooltip={false} />)
        await focusButton()

        expect(screen.queryByRole('tooltip')).toBeNull()
    })

    test('메뉴를 여는 칸의 열림 상태가 툴팁의 상태에 덮이지 않는다', async () => {
        renderInProvider(
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <BarIconButton label={LABEL} />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem>항목</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>,
        )
        const button = getButton()
        await focusButton()
        expect(button.getAttribute('data-state')).toBe('closed')

        await act(async () => fireEvent.keyDown(button, { key: 'Enter' }))

        expect([button.getAttribute('data-state'), button.getAttribute('aria-expanded')]).toEqual(['open', 'true'])
        expect(screen.queryByRole('tooltip')).toBeNull()
    })

    test('작은 창을 닫아 초점이 돌아와도 툴팁이 뜨지 않는다', async () => {
        const buttonRef = createRef<HTMLButtonElement>()
        renderInProvider(
            <Popover>
                <PopoverTrigger asChild>
                    <BarIconButton ref={buttonRef} label={LABEL} />
                </PopoverTrigger>
                <PopoverContent aria-label='주소'>
                    <input aria-label='주소 입력' />
                </PopoverContent>
            </Popover>,
        )
        await focusButton()
        await act(async () => fireEvent.click(getButton()))
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

        await waitFor(() => expect(document.activeElement === buttonRef.current).toBe(true))
        expect(screen.queryByRole('tooltip')).toBeNull()
    })

    test.each([
        { source: '포인터', isKeyboard: false },
        { source: '키보드', isKeyboard: true },
    ])('상태로 연 대화상자를 닫으면 키보드로 돌아온 초점에만 툴팁이 뜬다: $source', async ({ isKeyboard }) => {
        renderInProvider(<RenameCell />)
        const button = getButton()
        const matchSelector = button.matches.bind(button)
        button.matches = (selector: string) => (selector.startsWith(':focus-visible') ? isKeyboard : matchSelector(selector))
        await focusButton()
        await act(async () => fireEvent.click(button))
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

        await waitFor(() => expect(document.activeElement === button).toBe(true))
        expect(screen.queryAllByRole('tooltip')).toHaveLength(isKeyboard ? 1 : 0)
    })

    test('주소가 있으면 링크이고 이름이 남는다', () => {
        renderInProvider(<BarIconButton label={LABEL} href='https://example.com' linkComponent='a' />)

        expect(screen.getByRole('link', { name: LABEL }).getAttribute('href')).toBe('https://example.com')
    })
})
