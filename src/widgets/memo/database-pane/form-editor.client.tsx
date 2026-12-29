'use client'

import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { FORM_AUDIENCES, type MemoSource, RESPONDENT_ROLES } from '@entities/memo/database/database.schema'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { useDragLabels } from '@features/memo/database/use-drag-labels'
import { QuestionFields } from '@features/memo/form/question-fields'
import { SavedField } from '@features/memo/form/saved-field'
import type { FormCommands } from '@features/memo/form/use-form-commands'
import { SortableRows } from '@features/sortable-rows/sortable-rows'
import { formatLocalDateTime } from '@shared/lib/date'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'
import { ActionMenu } from '@shared/ui/action-menu'
import { DateInput } from '@shared/ui/date-input'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SwitchField } from '@shared/ui/switch-field'
import { TimeSelect } from '@shared/ui/time-select'
import { FormQuestionRow } from '@widgets/memo/database-pane/form-question-row.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type FormEditorProps = { source: MemoSource; commands: FormCommands; onDialogOpen: (dialog: MemoDialog) => void }

const TITLE_MAX_LENGTH = 300
const TEXT_MAX_LENGTH = 5000
const LABEL_MAX_LENGTH = 50
const NOBODY = 'none'
const DAYS_TO_ANSWER = 7
const LAST_TIME = '23:55'
const MINUTE_STEP = 5

const createMoment = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString()

const Part: FC<PropsWithChildren<{ title: string }>> = ({ title, children }) => (
    <section aria-label={title} className='border-b border-border'>
        <h2 className='flex h-9 items-center border-b border-border bg-muted/30 px-3 text-2xs leading-none font-medium text-muted-foreground'>
            {title}
        </h2>
        {children}
    </section>
)

const ReceivingFields: FC<Pick<FormEditorProps, 'commands'>> = ({ commands: { form, change } }) => {
    const id = useId()
    const t = useTranslations('memo')

    const end = form.closesAt ? new Date(form.closesAt) : null
    const day = end === null ? null : toDateOnly(end)
    const time = end === null ? LAST_TIME : formatLocalDateTime(end.toISOString()).slice(-LAST_TIME.length)

    return (
        <div className='flex flex-col gap-4 p-3'>
            <FormField label={t('form.audience')} htmlFor={`${id}-audience`}>
                <OptionSelect
                    id={`${id}-audience`}
                    options={FORM_AUDIENCES.map((audience) => ({ value: audience, label: t(`form.audienceOption.${audience}`) }))}
                    value={form.audience}
                    onValueChange={(audience) => change({ audience })}
                />
            </FormField>
            <SwitchField
                id={`${id}-end`}
                label={t('form.hasEnd')}
                checked={end !== null}
                onCheckedChange={(isOn) =>
                    change({ closesAt: isOn ? createMoment(addDaysToDateOnly(toDateOnly(new Date()), DAYS_TO_ANSWER), LAST_TIME) : null })
                }
            />
            {day === null ? null : (
                <div className='flex flex-wrap items-center gap-2'>
                    <DateInput
                        ariaLabel={t('form.endDay')}
                        value={day}
                        onChange={(next) => change({ closesAt: createMoment(next, time) })}
                        className='min-w-40 flex-1'
                    />
                    <TimeSelect
                        value={time}
                        labels={{ hour: t('database.hour'), minute: t('database.minute') }}
                        minuteStep={MINUTE_STEP}
                        onChange={(next) => change({ closesAt: createMoment(day, next) })}
                    />
                </div>
            )}
            <SwitchField
                id={`${id}-anonymous`}
                label={t('form.isAnonymous')}
                checked={form.isAnonymous}
                onCheckedChange={(isAnonymous) => change({ isAnonymous })}
            />
            {form.isAnonymous ? null : (
                <FormField label={t('form.role')} htmlFor={`${id}-role`} hint={t('form.roleHint')}>
                    <OptionSelect
                        id={`${id}-role`}
                        aria-describedby={`${id}-role-hint`}
                        options={([NOBODY, ...RESPONDENT_ROLES] as const).map((role) => ({ value: role, label: t(`form.roleOption.${role}`) }))}
                        value={form.respondentRole ?? NOBODY}
                        onValueChange={(role) => change({ respondentRole: role === NOBODY ? null : role })}
                    />
                </FormField>
            )}
        </div>
    )
}

/** What a form asks and says, and whom it is for. */
export const FormEditor: FC<FormEditorProps> = ({ source, commands, onDialogOpen }) => {
    const [openedId, setOpenedId] = useState<string | null>(null)

    const id = useId()
    const t = useTranslations('memo')
    const dragLabels = useDragLabels()
    const { form, asked, left, change, addQuestion, changeQuestion, moveQuestion, removeQuestion } = commands

    const items = [
        ...left.map((property) => ({
            key: property.id,
            label: property.name,
            icon: <PropertyIcon type={property.type} />,
            onSelect: () => {
                addQuestion(property)
                setOpenedId(property.id)
            },
        })),
        {
            key: 'new',
            label: t('form.questionNew'),
            icon: <Plus />,
            onSelect: () => onDialogOpen({ type: 'property', source, property: null, view: null }),
        },
    ]

    return (
        <div className='flex min-w-0 flex-col'>
            <Part title={t('form.about')}>
                <div className='flex flex-col gap-4 p-3'>
                    <SavedField
                        id={`${id}-title`}
                        label={t('form.title')}
                        hint={t('form.titleHint')}
                        value={form.title}
                        maxLength={TITLE_MAX_LENGTH}
                        onSave={(title) => change({ title })}
                    />
                    <SavedField
                        id={`${id}-description`}
                        label={t('form.description')}
                        value={form.description}
                        maxLength={TEXT_MAX_LENGTH}
                        isLong
                        onSave={(description) => change({ description })}
                    />
                </div>
            </Part>
            <Part title={t('form.questions')}>
                {asked.length === 0 ? (
                    <p className='border-b border-border p-3 text-xs leading-5 text-muted-foreground'>{t('form.questionsNone')}</p>
                ) : null}
                <SortableRows ids={asked.map(({ property }) => property.id)} labels={dragLabels} onReorder={moveQuestion}>
                    {asked.map((one, index) => (
                        <FormQuestionRow
                            key={one.property.id}
                            asked={one}
                            isOpened={openedId === one.property.id}
                            onToggle={() => setOpenedId(openedId === one.property.id ? null : one.property.id)}>
                            <QuestionFields
                                {...one}
                                earlier={asked.slice(0, index)}
                                onChange={(changes) => changeQuestion(one.property.id, changes)}
                                onRemove={() => removeQuestion(one.property.id)}
                            />
                        </FormQuestionRow>
                    ))}
                </SortableRows>
                <div className='flex'>
                    <ActionMenu
                        align='start'
                        trigger={
                            <Button type='button' variant='ghost' size='bar-sm' className='h-9 flex-1 justify-start px-3'>
                                <Plus aria-hidden='true' />
                                {t('form.questionAdd')}
                            </Button>
                        }
                        items={items}
                    />
                </div>
            </Part>
            <Part title={t('form.receiving')}>
                <ReceivingFields commands={commands} />
            </Part>
            <Part title={t('form.thanks')}>
                <div className='flex flex-col gap-4 p-3'>
                    <SavedField
                        id={`${id}-submit`}
                        label={t('form.submitLabel')}
                        value={form.submitLabel}
                        placeholder={t('form.submit')}
                        maxLength={LABEL_MAX_LENGTH}
                        onSave={(submitLabel) => change({ submitLabel })}
                    />
                    <SavedField
                        id={`${id}-done-title`}
                        label={t('form.doneTitle')}
                        value={form.doneTitle}
                        placeholder={t('form.sent')}
                        maxLength={TITLE_MAX_LENGTH}
                        onSave={(doneTitle) => change({ doneTitle })}
                    />
                    <SavedField
                        id={`${id}-done-text`}
                        label={t('form.doneText')}
                        value={form.doneText}
                        maxLength={TEXT_MAX_LENGTH}
                        isLong
                        onSave={(doneText) => change({ doneText })}
                    />
                </div>
            </Part>
        </div>
    )
}
