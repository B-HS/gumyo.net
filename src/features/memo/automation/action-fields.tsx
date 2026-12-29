'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { canEdit, canTakePages } from '@entities/memo/access/page-rights'
import {
    type ActionOf,
    type Addressee,
    type AutomationAction,
    type GivenValues,
    INSERT_PLACES,
    type InsertPlace,
} from '@entities/memo/automation/automation.schema'
import { type AutomationKind, hasRow } from '@entities/memo/automation/automation-draft'
import { listProperties, listSources } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { createFolderRows, groupFoldersByParent, isDatabase, isListed, listWayUp } from '@entities/memo/page/page-tree'
import { webhooksQueryOptions } from '@entities/memo/webhook/webhook.query'
import { toBodyLink } from '@features/memo/body-schema/body-link'
import { GivenValuesField } from '@features/memo/automation/given-values-field'
import { useSourceName } from '@features/memo/database/use-source-name'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { usePeople } from '@features/memo/people/people-context'
import { ChoiceChips } from '@features/memo/row-filter/choice-chips'
import { FilterEditor } from '@features/memo/row-filter/filter-editor'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

export type ActionFieldsProps<Action extends AutomationAction = AutomationAction> = {
    action: Action
    kind: AutomationKind
    /** Whose rows it is about, for a button or an automation of a database. */
    rowSource: MemoSource | undefined
    onChange: (action: AutomationAction) => void
}

const TITLE_MAX_LENGTH = 500
const TEXT_MAX_LENGTH = 2000
const ADDRESS_MAX_LENGTH = 2048
const MARKDOWN_MAX_LENGTH = 20_000
const DEFAULT_FOLDER = ''
const PATH_SEPARATOR = ' / '
const USER_PREFIX = 'user:'
const PROPERTY_PREFIX = 'property:'

const SetValuesFields: FC<ActionFieldsProps<ActionOf<'set_values'>>> = ({ action, kind, rowSource, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')

    return (
        <>
            <FormField label={t('rowTitle')} htmlFor={id} hint={t('rowTitleKept')}>
                <Input
                    id={id}
                    autoComplete='off'
                    maxLength={TITLE_MAX_LENGTH}
                    value={action.title ?? ''}
                    onChange={({ target }) => onChange({ ...action, title: target.value === '' ? null : target.value })}
                />
            </FormField>
            {rowSource === undefined ? null : (
                <GivenValuesField
                    source={rowSource}
                    values={action.values}
                    kind={kind}
                    rowSource={rowSource}
                    onChange={(values) => onChange({ ...action, values })}
                />
            )}
        </>
    )
}

/** Which rows an action makes or changes. Another source has other properties, so what the first one got is gone. */
const SourceField: FC<{ sourceId: string; onChange: (sourceId: string) => void }> = ({ sourceId, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')
    const { pages, sources } = useMemoState()
    const getSourceName = useSourceName()

    const choices = [...pages.values()]
        .filter((page) => isDatabase(page) && isListed(page) && canTakePages(page))
        .flatMap((database) => listSources(sources, database.id))

    return (
        <FormField label={t('source')} htmlFor={id} error={choices.length === 0 ? t('sourceNone') : undefined}>
            <OptionSelect
                id={id}
                placeholder={t('sourceChoose')}
                options={choices.map((source) => ({ value: source.id, label: getSourceName(source) }))}
                value={sourceId}
                onValueChange={onChange}
            />
        </FormField>
    )
}

const GivenTo: FC<
    Pick<ActionFieldsProps, 'kind' | 'rowSource'> & { sourceId: string; values: GivenValues; onChange: (values: GivenValues) => void }
> = ({ sourceId, ...props }) => {
    const { sources } = useMemoState()
    const source = sources.get(sourceId)
    return source === undefined ? null : <GivenValuesField source={source} {...props} />
}

const AddRowFields: FC<ActionFieldsProps<ActionOf<'add_row'>>> = ({ action, kind, rowSource, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')

    return (
        <>
            <SourceField sourceId={action.sourceId} onChange={(sourceId) => onChange({ ...action, sourceId, values: {} })} />
            <FormField label={t('rowTitle')} htmlFor={id} hint={t(kind.trigger === 'time' ? 'textHintTime' : 'textHint')}>
                <Input
                    id={id}
                    autoComplete='off'
                    maxLength={TITLE_MAX_LENGTH}
                    value={action.title}
                    onChange={({ target }) => onChange({ ...action, title: target.value })}
                />
            </FormField>
            <GivenTo
                sourceId={action.sourceId}
                kind={kind}
                rowSource={rowSource}
                values={action.values}
                onChange={(values) => onChange({ ...action, values })}
            />
        </>
    )
}

const EditRowsFields: FC<ActionFieldsProps<ActionOf<'edit_rows'>>> = ({ action, kind, rowSource, onChange }) => {
    const t = useTranslations('memo.automation')
    const { sources } = useMemoState()
    const source = sources.get(action.sourceId)

    return (
        <>
            <SourceField
                sourceId={action.sourceId}
                onChange={(sourceId) => onChange({ ...action, sourceId, filter: { match: 'all', conditions: [] }, values: {} })}
            />
            {source === undefined ? null : (
                <div className='flex flex-col gap-1.5'>
                    <p className='text-xs leading-4 font-medium'>{t('whichRows')}</p>
                    <div className='border border-border'>
                        <FilterEditor
                            label={t('whichRows')}
                            filter={action.filter}
                            properties={listProperties(source)}
                            onChange={(filter) => onChange({ ...action, filter })}
                        />
                    </div>
                    <p className='text-2xs leading-4 text-muted-foreground'>{t('whichRowsHint')}</p>
                </div>
            )}
            <GivenTo
                sourceId={action.sourceId}
                kind={kind}
                rowSource={rowSource}
                values={action.values}
                onChange={(values) => onChange({ ...action, values })}
            />
        </>
    )
}

const AddPageFields: FC<ActionFieldsProps<ActionOf<'add_page'>>> = ({ action, kind, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')
    const { pages } = useMemoState()
    const getName = usePageName()

    const folders = createFolderRows(groupFoldersByParent(pages), () => true).filter(({ folder }) => canEdit(folder))

    return (
        <>
            <FormField label={t('folder')} htmlFor={`${id}-folder`}>
                <OptionSelect
                    id={`${id}-folder`}
                    options={[
                        { value: DEFAULT_FOLDER, label: t('folderDefault') },
                        ...folders.map(({ folder }) => ({
                            value: folder.id,
                            label: listWayUp(pages, folder.id).toReversed().map(getName).join(PATH_SEPARATOR),
                        })),
                    ]}
                    value={action.parentId ?? DEFAULT_FOLDER}
                    onValueChange={(folderId) => onChange({ ...action, parentId: folderId === DEFAULT_FOLDER ? null : folderId })}
                />
            </FormField>
            <FormField label={t('pageTitle')} htmlFor={`${id}-title`} hint={t(kind.trigger === 'time' ? 'textHintTime' : 'textHint')}>
                <Input
                    id={`${id}-title`}
                    autoComplete='off'
                    maxLength={TITLE_MAX_LENGTH}
                    value={action.title}
                    onChange={({ target }) => onChange({ ...action, title: target.value })}
                />
            </FormField>
            <FormField label={t('pageText')} htmlFor={`${id}-text`} hint={t('markdownHint')}>
                <Textarea
                    id={`${id}-text`}
                    rows={3}
                    maxLength={MARKDOWN_MAX_LENGTH}
                    value={action.markdown}
                    onChange={({ target }) => onChange({ ...action, markdown: target.value })}
                />
            </FormField>
        </>
    )
}

const writeAddressee = (one: Addressee) => {
    if (typeof one === 'string') return one
    return 'user' in one ? `${USER_PREFIX}${one.user}` : `${PROPERTY_PREFIX}${one.property}`
}

const readAddressee = (id: string): Addressee => {
    if (id.startsWith(USER_PREFIX)) return { user: id.slice(USER_PREFIX.length) }
    if (id.startsWith(PROPERTY_PREFIX)) return { property: id.slice(PROPERTY_PREFIX.length) }
    return id === 'actor' ? 'actor' : 'owner'
}

const NotifyFields: FC<ActionFieldsProps<ActionOf<'notify'>>> = ({ action, kind, rowSource, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')
    const people = usePeople()

    const isTimed = kind.trigger === 'time'
    const askable =
        rowSource === undefined || !hasRow(kind) ? [] : listProperties(rowSource).filter(({ type }) => type === 'person' || type === 'created_by')
    const choices = [
        { id: 'owner', name: t('toOwner') },
        ...(isTimed ? [] : [{ id: 'actor', name: t(kind.trigger === 'button' ? 'toPresser' : 'toEditor') }]),
        ...askable.map(({ id: propertyId, name }) => ({ id: `${PROPERTY_PREFIX}${propertyId}`, name: t('toProperty', { name }) })),
        ...people.map(({ id: userId, name }) => ({ id: `${USER_PREFIX}${userId}`, name })),
    ]

    return (
        <>
            <div className='flex flex-col gap-1.5'>
                <p className='text-xs leading-4 font-medium'>{t('to')}</p>
                <ChoiceChips
                    label={t('to')}
                    choices={choices}
                    chosen={action.to.map(writeAddressee)}
                    onChange={(ids) => onChange({ ...action, to: ids.map(readAddressee) })}
                />
            </div>
            <FormField label={t('notifyText')} htmlFor={id} hint={t(isTimed ? 'textHintTime' : 'textHint')}>
                <Input
                    id={id}
                    autoComplete='off'
                    maxLength={TEXT_MAX_LENGTH}
                    value={action.text}
                    onChange={({ target }) => onChange({ ...action, text: target.value })}
                />
            </FormField>
        </>
    )
}

const WebhookFields: FC<ActionFieldsProps<ActionOf<'webhook'>>> = ({ action, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')
    const { data: webhooks } = useQuery(webhooksQueryOptions())

    return (
        <FormField label={t('webhook')} htmlFor={id} hint={webhooks?.length === 0 ? t('webhookNone') : undefined}>
            <OptionSelect
                id={id}
                placeholder={t('webhookChoose')}
                disabled={webhooks === undefined || webhooks.length === 0}
                options={(webhooks ?? []).map((webhook) => ({ value: webhook.id, label: webhook.name }))}
                value={action.webhookId}
                onValueChange={(webhookId) => onChange({ ...action, webhookId })}
            />
        </FormField>
    )
}

const ConfirmFields: FC<ActionFieldsProps<ActionOf<'confirm'>>> = ({ action, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')

    return (
        <FormField label={t('question')} htmlFor={id} hint={t('questionHint')}>
            <Input
                id={id}
                autoComplete='off'
                maxLength={TEXT_MAX_LENGTH}
                value={action.text}
                onChange={({ target }) => onChange({ ...action, text: target.value })}
            />
        </FormField>
    )
}

const OpenFields: FC<ActionFieldsProps<ActionOf<'open'>>> = ({ action, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')
    const address = action.address.trim()
    const isWrong = address !== '' && toBodyLink(address, window.location.origin) === null

    return (
        <FormField label={t('address')} htmlFor={id} hint={t('addressHint')} error={isWrong ? t('addressWrong') : undefined}>
            <Input
                id={id}
                inputMode='url'
                autoComplete='off'
                autoCapitalize='none'
                spellCheck={false}
                placeholder='https://'
                maxLength={ADDRESS_MAX_LENGTH}
                value={action.address}
                onChange={({ target }) => onChange({ ...action, address: target.value })}
                className='font-mono text-xs max-md:text-base'
            />
        </FormField>
    )
}

const InsertFields: FC<ActionFieldsProps<ActionOf<'insert'>>> = ({ action, onChange }) => {
    const id = useId()
    const t = useTranslations('memo.automation')

    return (
        <>
            <FormField label={t('insertText')} htmlFor={`${id}-text`} hint={t('markdownHint')}>
                <Textarea
                    id={`${id}-text`}
                    rows={3}
                    maxLength={MARKDOWN_MAX_LENGTH}
                    value={action.markdown}
                    onChange={({ target }) => onChange({ ...action, markdown: target.value })}
                />
            </FormField>
            <FormField label={t('insertPlace')} htmlFor={`${id}-place`}>
                <OptionSelect
                    id={`${id}-place`}
                    options={INSERT_PLACES.map((value: InsertPlace) => ({ value, label: t(`place.${value}`) }))}
                    value={action.place}
                    onValueChange={(place) => onChange({ ...action, place })}
                />
            </FormField>
        </>
    )
}

/** What an action needs to know. */
export const ActionFields: FC<ActionFieldsProps> = ({ action, ...props }) => {
    const t = useTranslations('memo.automation')

    switch (action.type) {
        case 'set_values':
            return <SetValuesFields action={action} {...props} />
        case 'add_row':
            return <AddRowFields action={action} {...props} />
        case 'edit_rows':
            return <EditRowsFields action={action} {...props} />
        case 'add_page':
            return <AddPageFields action={action} {...props} />
        case 'notify':
            return <NotifyFields action={action} {...props} />
        case 'webhook':
            return <WebhookFields action={action} {...props} />
        case 'confirm':
            return <ConfirmFields action={action} {...props} />
        case 'open':
            return <OpenFields action={action} {...props} />
        case 'insert':
            return <InsertFields action={action} {...props} />
        case 'archive':
            return <p className='text-2xs leading-4 text-muted-foreground'>{t('archiveHint')}</p>
    }
}
