'use client'

import { type FC, type RefObject, useId } from 'react'
import { Field, FieldDescription, FieldLabel } from '@sharpening/core/components/field'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import type { MailProvider, MailProviderOption } from '@entities/gumyo/mail-account/mail-account.schema'
import { MAIL_PROVIDER_LABEL } from '@features/gumyo/mail-account/mail-provider.constant'

type MailProviderChoicesProps = {
    providers: readonly MailProviderOption[]
    value: MailProvider | null
    firstRef: RefObject<HTMLButtonElement | null>
    isLocked: boolean
    onChoose: (provider: MailProviderOption) => void
}

const CHOICE_CLASS_NAME =
    'flex h-9 items-center gap-2 border border-border px-2.5 text-xs whitespace-nowrap transition-colors hover:bg-muted/60 has-disabled:pointer-events-none has-disabled:opacity-40 has-data-[state=checked]:bg-muted/60'

/** Mail services to choose from. A service that the hub cannot connect is blocked, and the line below says so. */
export const MailProviderChoices: FC<MailProviderChoicesProps> = ({ providers, value, firstRef, isLocked, onChoose }) => {
    const id = useId()

    const labelId = `${id}-label`
    const hintId = `${id}-hint`
    const first = providers.find(({ isAvailable }) => isAvailable)
    const blockedNames = providers.filter(({ isAvailable }) => !isAvailable).map((provider) => MAIL_PROVIDER_LABEL[provider.id])

    const handleChange = (nextId: string) => {
        const provider = providers.find((option) => option.id === nextId)
        if (provider) onChoose(provider)
    }

    return (
        <Field>
            <FieldLabel id={labelId} asChild>
                <span>메일 서비스</span>
            </FieldLabel>
            <RadioGroup
                value={value}
                disabled={isLocked}
                aria-labelledby={labelId}
                aria-describedby={blockedNames.length > 0 ? hintId : undefined}
                onValueChange={handleChange}
                className='grid-cols-2'>
                {providers.map((provider) => (
                    <label key={provider.id} className={CHOICE_CLASS_NAME}>
                        <RadioGroupItem ref={provider === first ? firstRef : undefined} value={provider.id} disabled={!provider.isAvailable} />
                        {MAIL_PROVIDER_LABEL[provider.id]}
                    </label>
                ))}
            </RadioGroup>
            {blockedNames.length > 0 ? (
                <FieldDescription id={hintId}>{`아직 설정되지 않아 연결할 수 없습니다: ${blockedNames.join(', ')}`}</FieldDescription>
            ) : null}
        </Field>
    )
}
