'use client'

import { type FC, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Field, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { SITE_LINK_SECTIONS, siteLinkIconSchema, type SiteLinkSection } from '@entities/site-settings/site-link.schema'
import { EditorSection } from '@features/gumyo/editor-detail/editor-section'
import { SiteLinkIconSelect } from '@features/site-settings-form/site-link-icon-select.client'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SwitchField } from '@shared/ui/switch-field'
import type { SiteLinkFormInput, SiteLinkFormOutput } from '@widgets/gumyo/site-link-detail/site-link-form.schema'

type SiteLinkFieldsProps = {
    control: Control<SiteLinkFormInput, unknown, SiteLinkFormOutput>
    /** While a request runs. The text stays readable and keeps the focus. */
    isLocked: boolean
    isReadOnly: boolean
    /** The rules for the address depend on the section. */
    onSectionChange: () => void
}

const SECTION_LABEL = { about: '소개', tools: '도구' } as const satisfies Record<SiteLinkSection, string>
const SECTION_OPTIONS = SITE_LINK_SECTIONS.map((section) => ({ value: section, label: SECTION_LABEL[section] }))

export const SiteLinkFields: FC<SiteLinkFieldsProps> = ({ control, isLocked, isReadOnly, onSectionChange }) => {
    const id = useId()
    const {
        field: { ref: sectionRef, ...sectionField },
        fieldState: sectionState,
    } = useController({ control, name: 'section' })
    const label = useController({ control, name: 'label' })
    const href = useController({ control, name: 'href' })
    const {
        field: { ref: iconRef, ...iconField },
        fieldState: iconState,
    } = useController({ control, name: 'icon' })
    const isHide = useController({ control, name: 'isHide' })

    const isBlocked = isLocked || isReadOnly
    const getErrorProps = (name: string, error: string | undefined) => ({
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? `${id}-${name}-error` : undefined,
    })

    const handleSectionChange = (nextSection: string) => {
        sectionField.onChange(nextSection)
        onSectionChange()
    }

    const sectionError = sectionState.error?.message
    const labelError = label.fieldState.error?.message
    const hrefError = href.fieldState.error?.message
    const iconError = iconState.error?.message

    return (
        <>
            <EditorSection title='링크'>
                <FormField label='이름' htmlFor={`${id}-label`} error={labelError}>
                    <Input
                        {...label.field}
                        {...getErrorProps('label', labelError)}
                        id={`${id}-label`}
                        readOnly={isLocked}
                        disabled={isReadOnly}
                        autoComplete='off'
                    />
                </FormField>
                <FormField label='주소' htmlFor={`${id}-href`} error={hrefError}>
                    <Input
                        {...href.field}
                        {...getErrorProps('href', hrefError)}
                        id={`${id}-href`}
                        type='url'
                        inputMode='url'
                        spellCheck={false}
                        readOnly={isLocked}
                        disabled={isReadOnly}
                        autoComplete='off'
                        placeholder='https://'
                        className='font-mono'
                    />
                </FormField>
                <Field className='min-w-0'>
                    <FieldLabel asChild data-invalid={Boolean(iconError)}>
                        <span>아이콘</span>
                    </FieldLabel>
                    <div className='flex min-w-0'>
                        <SiteLinkIconSelect
                            {...getErrorProps('icon', iconError)}
                            ref={iconRef}
                            value={siteLinkIconSchema.safeParse(iconField.value).data ?? null}
                            label='아이콘'
                            placeholder='아이콘 고르기'
                            isDisabled={isBlocked}
                            onChange={iconField.onChange}
                        />
                    </div>
                    <FieldError id={`${id}-icon-error`} className='leading-4'>
                        {iconError}
                    </FieldError>
                </Field>
            </EditorSection>
            <EditorSection title='표시'>
                <FormField label='구역' htmlFor={`${id}-section`} hint='구역을 바꾸면 새 구역의 맨 뒤로 갑니다.' error={sectionError}>
                    <OptionSelect
                        ref={sectionRef}
                        id={`${id}-section`}
                        name={sectionField.name}
                        options={SECTION_OPTIONS}
                        value={sectionField.value}
                        placeholder='구역 고르기'
                        disabled={isBlocked}
                        aria-invalid={sectionError ? true : undefined}
                        aria-describedby={sectionError ? `${id}-section-hint ${id}-section-error` : `${id}-section-hint`}
                        onBlur={sectionField.onBlur}
                        onValueChange={handleSectionChange}
                    />
                </FormField>
                <SwitchField
                    id={`${id}-hide`}
                    label='숨김'
                    description='켜면 블로그에 보이지 않습니다.'
                    checked={isHide.field.value}
                    disabled={isBlocked}
                    onCheckedChange={isHide.field.onChange}
                />
            </EditorSection>
        </>
    )
}
