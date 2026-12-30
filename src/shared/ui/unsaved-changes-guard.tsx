'use client'

import { useRouter } from 'next/navigation'
import { type FC, useEffect, useEffectEvent, useRef, useState, useTransition } from 'react'
import { useHistoryGuard } from '@shared/hooks/use-history-guard'
import { useUnsavedChangesWarning } from '@shared/hooks/use-unsaved-changes-warning'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { LEAVE_REQUEST_EVENT, type LeaveAction } from '@shared/ui/request-leave'

export type UnsavedChangesGuardProps = {
    isDirty: boolean
    labels: { title: string; description: string; confirm: string; cancel: string }
    /** Also asks when the back or forward button of the browser leaves the screen. */
    isHistoryGuarded?: boolean
    pendingAction?: (() => void) | null
    onPendingActionChange?: (action: (() => void) | null) => void
}

const PRIMARY_MOUSE_BUTTON = 0
const SAME_TAB_TARGETS = ['', '_self']
const OVERLAY_SELECTOR = '[role=menu], [role=dialog], [role=alertdialog]'

const findLeavingLink = ({ target, button, metaKey, ctrlKey, shiftKey, altKey }: MouseEvent) => {
    if (button !== PRIMARY_MOUSE_BUTTON || metaKey || ctrlKey || shiftKey || altKey) return null

    const link = target instanceof Element ? target.closest('a') : null
    if (!link?.href || link.hasAttribute('download') || !SAME_TAB_TARGETS.includes(link.target)) return null

    const { origin, pathname, search, hash } = new URL(link.href)
    const isSamePage = pathname === window.location.pathname && search === window.location.search
    return origin === window.location.origin && !isSamePage ? { link, href: `${pathname}${search}${hash}` } : null
}

const findMenuButton = (item: Element) => document.getElementById(item.closest('[role=menu]')?.getAttribute('aria-labelledby') ?? '')

/**
 * Asks before unsaved input is lost by a link, a reload, closing the tab, or an action that goes through `requestLeave`, such as the language switch of the sidebar.
 * A screen that switches tabs or dates without a link passes what it was about to do as `pendingAction` to ask with the same dialog.
 * Staying returns focus to the pressed element, or to what opened the menu or sheet it was in when that has closed.
 */
export const UnsavedChangesGuard: FC<UnsavedChangesGuardProps> = ({
    isDirty,
    labels,
    isHistoryGuarded = false,
    pendingAction = null,
    onPendingActionChange,
}) => {
    const pressedRef = useRef<Element>(null)
    const overlayOpenerRef = useRef<HTMLElement>(null)

    const [leave, setLeave] = useState<LeaveAction | null>(null)
    const [isLeaving, startLeaving] = useTransition()

    const router = useRouter()
    const isGuarding = isDirty && !isLeaving

    const handleConfirm = () => {
        if (pendingAction) {
            pendingAction()
            return
        }

        if (leave) startLeaving(leave)
    }

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen) return

        setLeave(null)
        onPendingActionChange?.(null)
    }

    const handleCloseAutoFocus = (event: Event) => {
        const isPressedRemoved = pressedRef.current?.isConnected === false

        pressedRef.current = null
        if (!isPressedRemoved || !overlayOpenerRef.current?.isConnected) return

        event.preventDefault()
        overlayOpenerRef.current.focus({ preventScroll: true })
    }

    const askToLeave = (pressed: Element | null, action: LeaveAction) => {
        pressedRef.current = pressed
        overlayOpenerRef.current = (pressed && findMenuButton(pressed)) ?? overlayOpenerRef.current
        setLeave(() => action)
    }

    const handleLinkClick = useEffectEvent((event: MouseEvent) => {
        const leaving = findLeavingLink(event)
        if (!leaving) return

        event.preventDefault()
        askToLeave(leaving.link, () => router.push(leaving.href))
    })

    const handleLeaveRequest = useEffectEvent((event: CustomEvent<LeaveAction>) => {
        event.preventDefault()
        askToLeave(document.activeElement, event.detail)
    })

    useUnsavedChangesWarning(isGuarding)
    useHistoryGuard({
        isEnabled: isHistoryGuarded && isDirty,
        onBlock: (proceed) => askToLeave(document.activeElement, proceed),
    })

    useEffect(() => {
        if (!isGuarding) return

        const handleFocusIn = ({ target }: FocusEvent) => {
            if (target instanceof HTMLElement && !target.closest(OVERLAY_SELECTOR)) overlayOpenerRef.current = target
        }

        const askOnClick = (event: MouseEvent) => handleLinkClick(event)
        const askOnRequest = (event: CustomEvent<LeaveAction>) => handleLeaveRequest(event)

        window.addEventListener('focusin', handleFocusIn)
        window.addEventListener('click', askOnClick, true)
        window.addEventListener(LEAVE_REQUEST_EVENT, askOnRequest)
        return () => {
            window.removeEventListener('focusin', handleFocusIn)
            window.removeEventListener('click', askOnClick, true)
            window.removeEventListener(LEAVE_REQUEST_EVENT, askOnRequest)
        }
    }, [isGuarding])

    return (
        <ConfirmDialog
            open={leave !== null || pendingAction !== null}
            onOpenChange={handleOpenChange}
            title={labels.title}
            description={labels.description}
            confirmLabel={labels.confirm}
            cancelLabel={labels.cancel}
            onConfirm={handleConfirm}
            onCloseAutoFocus={handleCloseAutoFocus}
        />
    )
}
