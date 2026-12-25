'use client'

import { useRouter } from 'next/navigation'
import type { FC, KeyboardEvent } from 'react'
import { Command } from '@sharpening/core/components/command'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@sharpening/core/components/dialog'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import type { listVisibleMenus } from '@shared/gumyo/lib/console-location'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { requestLeave } from '@shared/ui/request-leave'

type ConsoleCommandProps = {
    menus: ReturnType<typeof listVisibleMenus>
    shortcutKey: string
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
}

const stopComposingEnter = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' && !isConfirmEnter(event)) event.stopPropagation()
}

const keepOpenForInput = (event: Event) => {
    if (event.target instanceof HTMLInputElement) event.preventDefault()
}

/** Search over the visible menus and tabs. Escape in the input first clears the text and then closes the dialog. */
export const ConsoleCommand: FC<ConsoleCommandProps> = ({ menus, shortcutKey, isOpen, onOpenChange }) => {
    const router = useRouter()

    const close = () => onOpenChange(false)

    const items = menus.flatMap((menu) =>
        menu.tabs.map(({ label, href }) => ({
            id: href,
            group: menu.label,
            label,
            onSelect: () => {
                close()
                requestLeave(() => router.push(href))
            },
        })),
    )

    useKeyboardShortcut([{ key: shortcutKey, hasModifier: true, isAllowedInEditable: true, onTrigger: () => onOpenChange(!isOpen) }])

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent hasCloseButton={false} onEscapeKeyDown={keepOpenForInput} onKeyDownCapture={stopComposingEnter}>
                <DialogTitle className='sr-only'>메뉴 찾기</DialogTitle>
                <DialogDescription className='sr-only'>메뉴와 탭의 이름을 입력해 화면을 옮깁니다.</DialogDescription>
                <Command items={items} placeholder='메뉴 이름으로 찾기' onEscape={close} className='border-0' />
            </DialogContent>
        </Dialog>
    )
}
