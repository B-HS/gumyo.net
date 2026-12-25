'use client'

import type { FC } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { DocumentFormValues } from '@entities/rirekisyo/document/document-form.schema'
import { BirthdayField } from '@features/rirekisyo/document-form/birthday-field'
import { ContactCard } from '@features/rirekisyo/document-form/contact-card'
import { DocumentSelectField } from '@features/rirekisyo/document-form/document-select-field'
import { DocumentTextField } from '@features/rirekisyo/document-form/document-text-field'
import { FormCard } from '@features/rirekisyo/document-form/form-card'
import { HistoryCard } from '@features/rirekisyo/document-form/history-card'
import { PhotoField } from '@features/rirekisyo/document-form/photo-field'
import { TitleCard } from '@features/rirekisyo/document-form/title-card'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

const { sections, resume, creation, unselected } = RIREKISYO_MESSAGES.form
const UNSELECTED_OPTION = { value: '', label: unselected } as const
const GENDER_OPTIONS = [UNSELECTED_OPTION, { value: '男', label: '男' }, { value: '女', label: '女' }] as const
const PRESENCE_OPTIONS = [UNSELECTED_OPTION, { value: '有', label: '有' }, { value: '無', label: '無' }] as const

export const ResumeFields: FC = () => {
    const { control } = useFormContext<DocumentFormValues>()

    return (
        <>
            <TitleCard placeholder={resume.titlePlaceholder} />
            <FormCard title={sections.basic}>
                <PhotoField />
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                    <DocumentTextField name='resume.name_furigana' label={resume.furigana} placeholder='ねこ　たろう' />
                    <DocumentTextField name='resume.name' label={resume.name} placeholder='猫　太郎' />
                </div>
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                    <Controller
                        control={control}
                        name='resume.gender'
                        render={({ field: { ref, value, onChange } }) => (
                            <DocumentSelectField label={resume.gender} options={GENDER_OPTIONS} triggerRef={ref} value={value} onChange={onChange} />
                        )}
                    />
                    <BirthdayField />
                </div>
            </FormCard>
            <ContactCard name='resume.contact' title={sections.contact} />
            <ContactCard name='resume.emergency' title={sections.emergency} />
            <HistoryCard name='resume.history' title={sections.history} />
            <HistoryCard name='resume.qualifications' title={sections.qualifications} />
            <FormCard title={sections.others}>
                <DocumentTextField name='resume.self_promotion' label={resume.selfPromotion} rows={3} />
                <div className='grid grid-cols-2 items-end gap-3 sm:grid-cols-3'>
                    <DocumentTextField name='resume.commuting_hours' label={resume.commutingHours} type='number' min={0} placeholder='1' />
                    <DocumentTextField name='resume.commuting_minutes' label={resume.commutingMinutes} type='number' min={0} placeholder='30' />
                    <DocumentTextField name='resume.dependents' label={resume.dependents} type='number' min={0} placeholder='0' />
                </div>
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                    <Controller
                        control={control}
                        name='resume.marital_status'
                        render={({ field: { ref, value, onChange } }) => (
                            <DocumentSelectField
                                label={resume.spouse}
                                options={PRESENCE_OPTIONS}
                                triggerRef={ref}
                                value={value}
                                onChange={onChange}
                            />
                        )}
                    />
                    <Controller
                        control={control}
                        name='resume.spouse_obligation'
                        render={({ field: { ref, value, onChange } }) => (
                            <DocumentSelectField
                                label={resume.spouseObligation}
                                options={PRESENCE_OPTIONS}
                                triggerRef={ref}
                                value={value}
                                onChange={onChange}
                            />
                        )}
                    />
                </div>
                <DocumentTextField name='resume.objective' label={resume.objective} rows={3} />
            </FormCard>
            <FormCard title={sections.creation}>
                <div className='grid grid-cols-3 gap-3'>
                    <DocumentTextField name='resume.creation_year' label={creation.year} placeholder='令和8' />
                    <DocumentTextField name='resume.creation_month' label={creation.month} placeholder='3' />
                    <DocumentTextField name='resume.creation_day' label={creation.day} placeholder='11' />
                </div>
            </FormCard>
        </>
    )
}
