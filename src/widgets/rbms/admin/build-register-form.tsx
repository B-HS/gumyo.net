'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import type { ClientBuildInput } from '@entities/rbms/client-build/client-build.schema'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SwitchField } from '@shared/ui/switch-field'

type BuildRegisterFormProps = {
    inputRef: RefObject<HTMLInputElement | null>
    isPending: boolean
    onSubmit: (input: ClientBuildInput) => void
}

const SHA256_LENGTH = 64
const NOTE_MAX_LENGTH = 255
const EMPTY_BUILD = { sha256: '', version: '', platform: '', channel: 'stable', trusted: true, note: '' }

export const BuildRegisterForm: FC<BuildRegisterFormProps> = ({ inputRef, isPending, onSubmit }) => {
    const [draft, setDraft] = useState(EMPTY_BUILD)

    const t = useTranslations('browse.admin.builds')
    const tUi = useTranslations('ui')
    const id = useId()

    const canSubmit = draft.sha256.length === SHA256_LENGTH && draft.version !== '' && draft.platform !== ''

    return (
        <DialogForm
            submitLabel={t('submit')}
            cancelLabel={tUi('cancel')}
            canSubmit={canSubmit}
            isPending={isPending}
            onSubmit={() => onSubmit({ ...draft, released_at: Date.now() })}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <FormField label='sha256' htmlFor={`${id}-sha256`} hint={t('sha256Hint')}>
                    <Input
                        ref={inputRef}
                        id={`${id}-sha256`}
                        autoComplete='off'
                        spellCheck={false}
                        className='font-mono'
                        maxLength={SHA256_LENGTH}
                        value={draft.sha256}
                        aria-describedby={`${id}-sha256-hint`}
                        onChange={({ target }) => setDraft({ ...draft, sha256: target.value.trim() })}
                    />
                </FormField>
                {(['version', 'platform', 'channel'] as const).map((name) => (
                    <FormField key={name} label={t(name)} htmlFor={`${id}-${name}`}>
                        <Input
                            id={`${id}-${name}`}
                            autoComplete='off'
                            value={draft[name]}
                            onChange={({ target }) => setDraft({ ...draft, [name]: target.value })}
                        />
                    </FormField>
                ))}
                <FormField label={t('note')} htmlFor={`${id}-note`}>
                    <Input
                        id={`${id}-note`}
                        autoComplete='off'
                        maxLength={NOTE_MAX_LENGTH}
                        value={draft.note}
                        onChange={({ target }) => setDraft({ ...draft, note: target.value })}
                    />
                </FormField>
                <SwitchField
                    id={`${id}-trusted`}
                    label='trusted'
                    description={t('trustedHint')}
                    checked={draft.trusted}
                    onCheckedChange={(trusted) => setDraft({ ...draft, trusted })}
                />
            </ScrollFrame>
        </DialogForm>
    )
}
