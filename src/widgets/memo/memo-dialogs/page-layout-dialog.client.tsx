'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { MAX_PINNED, type MemoSource, PROPERTY_PLACES, type SourcePageLayout } from '@entities/memo/database/database.schema'
import { getPageLayout, listPageProperties, listPinnedProperties } from '@entities/memo/database/page-layout'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type PageLayoutDialogProps = { source: MemoSource; onOpenChange: (isOpen: boolean) => void }

type PageLayoutFormProps = {
    source: MemoSource
    firstRef: RefObject<HTMLSelectElement | null>
    isPending: boolean
    onSubmit: (layout: SourcePageLayout) => void
}

const PageLayoutForm: FC<PageLayoutFormProps> = ({ source, firstRef, isPending, onSubmit }) => {
    const id = useId()
    const [pinned, setPinned] = useState<readonly string[]>(() => listPinnedProperties(source).map((property) => property.id))
    const [place, setPlace] = useState(getPageLayout(source).place)

    const t = useTranslations('memo')

    const handleCheck = (propertyId: string, isPinned: boolean) =>
        setPinned(isPinned ? [...pinned, propertyId] : pinned.filter((pinnedId) => pinnedId !== propertyId))

    return (
        <DialogForm
            submitLabel={t('webhookSave')}
            cancelLabel={t('cancel')}
            canSubmit
            isPending={isPending}
            onSubmit={() => onSubmit({ pinned, place })}>
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
                <FormField label={t('database.place')} htmlFor={`${id}-place`} hint={t('database.placeHint')}>
                    <OptionSelect
                        ref={firstRef}
                        id={`${id}-place`}
                        aria-describedby={`${id}-place-hint`}
                        options={PROPERTY_PLACES.map((value) => ({ value, label: t(`database.placeOption.${value}`) }))}
                        value={place}
                        onValueChange={setPlace}
                    />
                </FormField>
                <fieldset className='flex flex-col gap-3'>
                    <legend className='mb-1 text-xs leading-4 font-medium'>{t('database.pinned')}</legend>
                    <p className='text-2xs leading-normal text-muted-foreground'>{t('database.pinnedHint', { count: MAX_PINNED })}</p>
                    {listPageProperties(source).map((property) => (
                        <CheckboxField
                            key={property.id}
                            label={
                                <>
                                    <PropertyIcon type={property.type} />
                                    {property.name}
                                </>
                            }
                            checked={pinned.includes(property.id)}
                            disabled={pinned.length >= MAX_PINNED && !pinned.includes(property.id)}
                            onCheckedChange={(isPinned) => handleCheck(property.id, isPinned)}
                        />
                    ))}
                </fieldset>
            </ScrollFrame>
        </DialogForm>
    )
}

/** How the rows of a source look when they are open as pages. */
export const PageLayoutDialog: FC<PageLayoutDialogProps> = ({ source, onOpenChange }) => {
    const firstRef = useRef<HTMLSelectElement>(null)
    const t = useTranslations('memo')
    const { changeSettings } = useStructureCommands()

    return (
        <SubmitDialog slot='page-layout-dialog' open title={t('database.pageLayoutTitle')} initialFocusRef={firstRef} onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <PageLayoutForm
                    source={source}
                    firstRef={firstRef}
                    isPending={isPending}
                    onSubmit={(page) => submit(changeSettings(source, { page }).then((changed) => changed !== null))}
                />
            )}
        </SubmitDialog>
    )
}
