'use client'

import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { InvalidSiteLink } from '@entities/site-settings/site-link.schema'
import { saveSiteSettingsAction } from '@entities/site-settings/site-settings.action'
import { fetchAdminSiteSettings } from '@entities/site-settings/site-settings.client'
import { type AdminSiteSettings, SITE_SETTINGS_ERROR_CODE, type SiteSettingsSaveRequest } from '@entities/site-settings/site-settings.schema'
import { AppSidebarTrigger } from '@features/app-shell/app-sidebar-trigger'
import { ConsoleTabs } from '@features/gumyo/console-tabs/console-tabs'
import { SiteSettingsForm } from '@features/site-settings-form/site-settings-form.client'
import { toSiteSettingsFormValues, toSiteSettingsSaveRequest } from '@features/site-settings-form/site-settings-form.schema'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { isApiError } from '@shared/api/api-error'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { leaveForLogin } from '@widgets/gumyo/session-end/leave-for-login'
import { InvalidLinkList } from '@widgets/gumyo/site-settings/invalid-link-list.client'
import { SITE_SETTINGS_LABELS } from '@widgets/gumyo/site-settings/site-settings-label.constant'

export type SiteSettingsEditorProps = { initial: AdminSiteSettings; canDelete: boolean }

const LINK_LIST_PATH = '/admin/blog/links'
const SIGNED_OUT_CODE = 'UNAUTHORIZED'
const AFTER_DELETE_FOCUS_SELECTORS = ['[data-slot=invalid-link-list] button', '[data-slot=site-profile-section-editor]']

const toErrorMessage = (error: Error) =>
    getConsoleErrorMessage(error, '링크를 삭제하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', {
        [SITE_SETTINGS_ERROR_CODE.CONFLICT]: '다른 곳에서 먼저 바뀌어 삭제하지 않았습니다. 최신 내용을 확인한 뒤 다시 삭제해 주세요.',
    })

const loadLatest = async () => {
    try {
        return await fetchAdminSiteSettings()
    } catch (error) {
        if (isApiError(error) && error.code === SIGNED_OUT_CODE) void leaveForLogin('admin')
        throw error
    }
}

/**
 * Profile and links of the blog, with the links that break the rules above the form.
 * Such a link is deleted by saving the settings as they are stored, so it waits until the form has no unsaved changes, and the form starts over afterwards.
 */
export const SiteSettingsEditor: FC<SiteSettingsEditorProps> = ({ initial, canDelete }) => {
    const rootRef = useRef<HTMLDivElement>(null)
    const pressedRef = useRef<Element>(null)

    const [settings, setSettings] = useState(initial)
    const [formRevision, setFormRevision] = useState(0)
    const [isDirty, setIsDirty] = useState(false)
    const [isListOpen, setIsListOpen] = useState(false)
    const [deleting, setDeleting] = useState<InvalidSiteLink | null>(null)

    const { mutateAsync: deleteInvalidLink } = useToastMutation({
        mutationFn: async (linkId: number) => {
            const request = toSiteSettingsSaveRequest(toSiteSettingsFormValues(settings), settings.version)
            return unwrapActionResult(await runServerAction(() => saveSiteSettingsAction({ ...request, removeInvalidIds: [linkId] })))
        },
        successMessage: '링크를 삭제했습니다.',
        toErrorMessage,
    })

    const invalidLinks = settings.invalid ?? []

    const restartForm = (latest: AdminSiteSettings) => {
        setSettings(latest)
        setFormRevision((revision) => revision + 1)
    }

    const handleSave = async (request: SiteSettingsSaveRequest) => {
        const result = await saveSiteSettingsAction(request)

        if (result.success) setSettings(({ invalid }) => ({ ...result.data, invalid }))
        else if (result.error.code === SIGNED_OUT_CODE) void leaveForLogin('admin')

        return result
    }

    const handleReload = async () => {
        const latest = await loadLatest()
        setSettings(latest)
        return latest
    }

    const askToDelete = (link: InvalidSiteLink) => {
        pressedRef.current = document.activeElement
        setDeleting(link)
    }

    const handleDelete = async () => {
        if (deleting === null) return

        try {
            const saved = await deleteInvalidLink(deleting.id)
            restartForm({ ...saved, invalid: invalidLinks.filter(({ id }) => id !== deleting.id) })
        } catch (error) {
            if (!isApiError(error) || error.code !== SITE_SETTINGS_ERROR_CODE.CONFLICT) return false

            try {
                restartForm(await loadLatest())
            } catch {
                toast.error(SITE_SETTINGS_LABELS.reloadFailed)
                return false
            }
        }
    }

    const handleCloseAutoFocus = (event: Event) => {
        event.preventDefault()
        if (pressedRef.current instanceof HTMLElement && pressedRef.current.isConnected) {
            pressedRef.current.focus({ preventScroll: true })
            return
        }

        AFTER_DELETE_FOCUS_SELECTORS.map((selector) => rootRef.current?.querySelector<HTMLElement>(selector))
            .find((element) => element)
            ?.focus({ preventScroll: true })
    }

    return (
        <div
            ref={rootRef}
            className='flex min-w-0 flex-1 flex-col md:min-h-0 max-md:**:data-[slot=bottom-bar]:sticky max-md:**:data-[slot=bottom-bar]:bottom-0 max-md:**:data-[slot=bottom-bar]:z-20'>
            <SiteSettingsForm
                key={formRevision}
                initial={settings}
                labels={SITE_SETTINGS_LABELS}
                pageBar={{ lead: <AppSidebarTrigger />, isSticky: true }}
                toolbar={<ConsoleTabs />}
                notice={
                    invalidLinks.length > 0 ? (
                        <InvalidLinkList
                            links={invalidLinks}
                            linkDetailPath={LINK_LIST_PATH}
                            open={isListOpen}
                            isLocked={isDirty}
                            canDelete={canDelete}
                            onOpenChange={setIsListOpen}
                            onDelete={askToDelete}
                        />
                    ) : undefined
                }
                linkDetailPath={LINK_LIST_PATH}
                onDirtyChange={setIsDirty}
                onSave={handleSave}
                onReload={handleReload}
            />
            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
                title='링크를 삭제할까요?'
                description={`'${deleting?.label || deleting?.slug}' 링크가 사라집니다. 되돌릴 수 없습니다.`}
                cancelLabel='취소'
                confirmLabel='삭제'
                onConfirm={handleDelete}
                onCloseAutoFocus={handleCloseAutoFocus}
            />
        </div>
    )
}
