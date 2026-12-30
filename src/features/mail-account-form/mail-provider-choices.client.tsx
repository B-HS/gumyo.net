'use client'

import { type FC, type RefObject, useId } from 'react'
import { Field, FieldDescription, FieldLabel } from '@sharpening/core/components/field'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import type { MailboxProviderOption } from '@entities/mailbox/mailbox-connection.schema'
import type { MailboxProvider } from '@entities/mailbox/mailbox.schema'
import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'

type MailProviderChoicesProps = {
    providers: readonly MailboxProviderOption[]
    value: MailboxProvider | null
    labels: Pick<MailAccountFormLabels, 'service' | 'provider' | 'unavailable'>
    firstRef: RefObject<HTMLButtonElement | null>
    isLocked: boolean
    onChoose: (provider: MailboxProviderOption) => void
}

const CHOICE_CLASS_NAME =
    'flex h-9 items-center gap-2 border border-border px-2.5 text-xs whitespace-nowrap transition-colors hover:bg-muted/60 has-disabled:pointer-events-none has-disabled:opacity-40 has-data-[state=checked]:bg-muted/60'

/** Mail services to choose from. A service that the hub cannot connect is blocked, and the line below says so. */
export const MailProviderChoices: FC<MailProviderChoicesProps> = ({ providers, value, labels, firstRef, isLocked, onChoose }) => {
    const id = useId()

    const labelId = `${id}-label`
    const hintId = `${id}-hint`
    const first = providers.find(({ isAvailable }) => isAvailable)
    const blockedNames = providers.filter(({ isAvailable }) => !isAvailable).map((provider) => labels.provider[provider.id])

    const handleChange = (nextId: string) => {
        const provider = providers.find((option) => option.id === nextId)
        if (provider) onChoose(provider)
    }

    return (
        <Field>
            <FieldLabel id={labelId} asChild>
                <span>{labels.service}</span>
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
                        {labels.provider[provider.id]}
                    </label>
                ))}
            </RadioGroup>
            {blockedNames.length > 0 ? <FieldDescription id={hintId}>{labels.unavailable(blockedNames.join(', '))}</FieldDescription> : null}
        </Field>
    )
}
