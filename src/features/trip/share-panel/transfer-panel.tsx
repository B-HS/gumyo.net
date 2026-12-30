'use client'

import { Download, Upload } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { useExportTrip, useImportTrip } from '@entities/trip/trip/trip.query'
import { FORM_SECTION_CONTENT_CLASS } from '@features/trip/form/form-value'
import { downloadBlob } from '@shared/lib/download-blob'
import { formatJson } from '@shared/lib/format-json'
import { type TripTemplate, tripTemplateSchema } from '@shared/trip/lib/trip-template'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { Section } from '@shared/ui/section'

export type TransferPanelProps = {
    tripId: string
    shareSlug: string | null
}

const JSON_MIME_TYPE = 'application/json'
const IMPORT_ACCEPT = `${JSON_MIME_TYPE},.json`

const readTemplate = async (file: File) => {
    try {
        const data: unknown = JSON.parse(await file.text())
        return tripTemplateSchema.safeParse(data)
    } catch {
        return null
    }
}

/** Downloads a trip as JSON, and replaces the trip with such a file after a question. */
export const TransferPanel: FC<TransferPanelProps> = ({ tripId, shareSlug }) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const importButtonRef = useRef<HTMLButtonElement>(null)

    const t = useTranslations('tripEditor')
    const tUi = useTranslations('ui')
    const exportTrip = useExportTrip(tripId)
    const importTrip = useImportTrip(tripId)
    const [template, setTemplate] = useState<TripTemplate | null>(null)
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)

    const handleExport = () =>
        exportTrip.mutate(undefined, {
            onSuccess: (exported) => {
                const blob = new Blob([formatJson(exported)], { type: JSON_MIME_TYPE })
                downloadBlob(blob, `trip-${shareSlug ?? tripId}.json`)
                toast.success(t('exportSuccess'))
            },
        })

    const handleSelect = async ([file]: File[]) => {
        const parsed = await readTemplate(file)
        if (parsed?.success) {
            setTemplate(parsed.data)
            setIsConfirmOpen(true)
            return
        }

        const path = z.core.toDotPath(parsed?.error.issues.at(0)?.path ?? [])
        toast.error(path ? t('share.invalidJsonAt', { path }) : t('share.invalidJson'))
    }

    const handleImport = async () => {
        if (template) await importTrip.mutateAsync(template)
    }

    const handleCloseAutoFocus = (event: Event) => {
        event.preventDefault()
        importButtonRef.current?.focus({ preventScroll: true })
    }

    return (
        <Section title={t('share.transferTitle')} description={t('share.transferDescription')} contentClassName={FORM_SECTION_CONTENT_CLASS}>
            <div className='flex flex-wrap gap-2'>
                <BusyButton
                    type='button'
                    variant='outline'
                    isBusy={exportTrip.isPending}
                    busyLabel={t('share.exporting')}
                    icon={<Download aria-hidden='true' />}
                    onClick={handleExport}>
                    {t('share.export')}
                </BusyButton>
                <Button ref={importButtonRef} type='button' variant='outline' size='sm' onClick={() => fileInputRef.current?.click()}>
                    <Upload aria-hidden='true' />
                    {t('share.import')}
                </Button>
                <FilePickerInput
                    ref={fileInputRef}
                    aria-label={t('share.import')}
                    accept={IMPORT_ACCEPT}
                    onSelect={(files) => void handleSelect(files)}
                />
            </div>
            <ConfirmDialog
                open={isConfirmOpen}
                title={t('share.confirmTitle')}
                description={
                    <>
                        {template
                            ? t('share.importSummary', {
                                  title: template.title,
                                  days: template.days.length,
                                  bookings: template.bookings.length,
                              })
                            : null}
                        <span className='mt-1 block'>{t('share.replaceWarning')}</span>
                    </>
                }
                cancelLabel={tUi('cancel')}
                confirmLabel={t('share.confirmImport')}
                pendingLabel={t('share.importing')}
                isDestructive={false}
                onOpenChange={setIsConfirmOpen}
                onConfirm={handleImport}
                onCloseAutoFocus={handleCloseAutoFocus}
            />
        </Section>
    )
}
