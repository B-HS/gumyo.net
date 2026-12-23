'use client'

import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Field, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { Spinner } from '@sharpening/core/components/spinner'
import { useT } from '@shared/provider/i18n-provider'
import { CloseBarButton } from '@shared/ui/close-bar-button'

type CreateFolderDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    onConfirm: (name: string) => void
    isPending?: boolean
}

const CreateFolderDialog: FC<CreateFolderDialogProps> = ({ open, onOpenChange, onConfirm, isPending }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [name, setName] = useState('')
    const { t } = useT()

    const handleSubmit = () => {
        if (!name.trim()) return
        onConfirm(name.trim())
        setName('')
        onOpenChange(false)
    }

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) setName('')
        onOpenChange(isOpen)
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent
                hasCloseButton={false}
                onOpenAutoFocus={(event) => {
                    event.preventDefault()
                    inputRef.current?.focus()
                }}>
                <DialogHeader className='h-sub-bar flex-row items-center justify-between gap-2 py-0 ps-4 pe-0'>
                    <DialogTitle className='min-w-0 truncate'>{t.newFolderTitle}</DialogTitle>
                    <DialogDescription className='sr-only'>{t.folderName}</DialogDescription>
                    <DialogClose asChild>
                        <CloseBarButton label={t.close} />
                    </DialogClose>
                </DialogHeader>
                <div className='p-4'>
                    <Field>
                        <FieldLabel htmlFor='folder-name-input'>{t.folderName}</FieldLabel>
                        <Input
                            ref={inputRef}
                            id='folder-name-input'
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                            placeholder={t.newFolder}
                        />
                    </Field>
                </div>
                <DialogFooter>
                    <Button variant='ghost' onClick={() => handleOpenChange(false)}>
                        {t.cancel}
                    </Button>
                    <Button onClick={handleSubmit} disabled={!name.trim() || isPending}>
                        {isPending && <Spinner label={t.loading} className='size-3.5 text-current' />}
                        {t.save}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export { CreateFolderDialog }
