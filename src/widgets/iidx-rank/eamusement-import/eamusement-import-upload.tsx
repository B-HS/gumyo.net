'use client'

import { TriangleAlert, Upload } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useRef, useState } from 'react'
import { Attachment } from '@sharpening/core/components/attachment'
import { Button } from '@sharpening/core/components/button'
import { Card, CardContent, CardHeader } from '@sharpening/core/components/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { Typography } from '@sharpening/core/components/typography'
import { getImportErrorKey, getImportFileErrorKey } from '@entities/iidx-rank/eamusement/eamusement-error'
import { parseImportFile } from '@entities/iidx-rank/eamusement/eamusement-file'
import type { ImportInput } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { useImportRecords } from '@entities/iidx-rank/eamusement/eamusement.query'
import { EamusementImportCounts } from '@features/iidx-rank/eamusement-import-counts/eamusement-import-counts'
import { EamusementUnmatchedList } from '@features/iidx-rank/eamusement-unmatched-list/eamusement-unmatched-list'
import { IMPORT_MESSAGE_VALUES } from '@shared/iidx-rank/constants/eamusement-display'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { formatFileSize } from '@shared/lib/format-file-size'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { joinIds } from '@shared/ui/join-ids'

const IMPORT_FILE_ACCEPT = 'application/json,.json'

type SelectedFile = {
    name: string
    size: number
    input: ImportInput | null
    errorKey: ReturnType<typeof getImportFileErrorKey> | null
}

export type EamusementImportUploadProps = {
    viewerId: string
}

export const EamusementImportUpload: FC<EamusementImportUploadProps> = ({ viewerId }) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const lastSelectionRef = useRef(0)
    const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null)
    const t = useTranslations()
    const fieldId = useId()
    const importRecords = useImportRecords({ viewerId })

    const inputId = `${fieldId}-input`
    const labelId = `${fieldId}-label`
    const hintId = `${fieldId}-hint`
    const selectId = `${fieldId}-select`
    const errorId = `${fieldId}-error`
    const pendingInput = selectedFile?.input ?? null
    const fileErrorKey = selectedFile?.errorKey ?? null

    const handleSelect = async (file: File) => {
        const selection = lastSelectionRef.current + 1
        const { name, size } = file

        lastSelectionRef.current = selection
        importRecords.reset()
        setSelectedFile({ name, size, input: null, errorKey: null })

        const parsed = await parseImportFile(file)

        if (selection !== lastSelectionRef.current) return

        setSelectedFile(
            parsed.status === 'VALID'
                ? { name, size, input: parsed.input, errorKey: null }
                : { name, size, input: null, errorKey: getImportFileErrorKey(parsed.status) },
        )
    }

    const handleImport = () => {
        if (!pendingInput) return

        importRecords.mutate(pendingInput, { onSuccess: () => setSelectedFile(null) })
    }

    return (
        <section className='grid max-w-xl min-w-0 gap-3' aria-busy={importRecords.isPending}>
            <Typography asChild variant='micro'>
                <h3>{t('settings.eamusementUploadTitle')}</h3>
            </Typography>
            <Field>
                <FieldLabel id={labelId} htmlFor={inputId} data-invalid={fileErrorKey !== null}>
                    {t('settings.eamusementFileLabel')}
                </FieldLabel>
                <FilePickerInput
                    ref={fileInputRef}
                    id={inputId}
                    accept={IMPORT_FILE_ACCEPT}
                    disabled={importRecords.isPending}
                    onSelect={([file]) => void handleSelect(file)}
                />
                <div className='flex min-w-0 flex-wrap items-center gap-2'>
                    <Button
                        id={selectId}
                        type='button'
                        variant='outline'
                        size='sm'
                        disabled={importRecords.isPending}
                        aria-labelledby={`${labelId} ${selectId}`}
                        aria-describedby={joinIds(hintId, fileErrorKey && errorId)}
                        onClick={() => fileInputRef.current?.click()}>
                        <Upload aria-hidden='true' />
                        {t('settings.eamusementFileSelect')}
                    </Button>
                    {selectedFile ? (
                        <Attachment name={selectedFile.name} sizeLabel={formatFileSize(selectedFile.size)} className='min-w-0' />
                    ) : (
                        <Typography variant='muted'>{t('settings.eamusementFileNone')}</Typography>
                    )}
                    <BusyButton
                        type='button'
                        isBusy={importRecords.isPending}
                        busyLabel={t('settings.eamusementImporting')}
                        disabled={!pendingInput}
                        className='ms-auto'
                        onClick={handleImport}>
                        {t('settings.eamusementImportSubmit')}
                    </BusyButton>
                </div>
                <FieldDescription id={hintId}>{t('settings.eamusementUploadDescription', IMPORT_MESSAGE_VALUES)}</FieldDescription>
                <FieldError id={errorId}>{fileErrorKey && t(fileErrorKey, IMPORT_MESSAGE_VALUES)}</FieldError>
            </Field>
            {importRecords.isError ? (
                <ActionAlert
                    variant='destructive'
                    icon={<TriangleAlert />}
                    description={t(getImportErrorKey(getApiErrorCode(importRecords.error)), IMPORT_MESSAGE_VALUES)}
                />
            ) : null}
            {importRecords.data ? (
                <Card className='min-w-0'>
                    <CardHeader className='px-3.5'>
                        <Typography asChild variant='h3'>
                            <h4>{t('settings.eamusementResultTitle')}</h4>
                        </Typography>
                    </CardHeader>
                    <EamusementImportCounts
                        receivedCount={importRecords.data.receivedCount}
                        matchedCount={importRecords.data.matchedCount}
                        changedCount={importRecords.data.changedCount}
                        className='border-b'
                    />
                    <CardContent className='min-w-0 px-3.5'>
                        <EamusementUnmatchedList unmatched={importRecords.data.unmatched} />
                    </CardContent>
                </Card>
            ) : null}
        </section>
    )
}
