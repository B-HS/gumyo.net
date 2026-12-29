'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Input } from '@sharpening/core/components/input'
import { listSources } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoPropertyConfig, MemoSource } from '@entities/memo/database/database.schema'
import { useSourceName } from '@features/memo/database/use-source-name'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SwitchField } from '@shared/ui/switch-field'

type RelationFieldsProps = {
    source: MemoSource
    /** `null` for a new relation, which alone can still say where it leads. */
    property: MemoProperty | null
    config: MemoPropertyConfig
    /** What the relation is called in the source that it leads to. `null` when nothing shows it there. */
    mirrorName: string | null
    onChange: (config: MemoPropertyConfig) => void
    onMirrorNameChange: (name: string | null) => void
}

const NAME_MAX_LENGTH = 100

/** Where a relation leads, how many rows it takes, and whether the other side shows it. */
export const RelationFields: FC<RelationFieldsProps> = ({ source, property, config, mirrorName, onChange, onMirrorNameChange }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const getSourceName = useSourceName()

    const databases = [...pages.values()].filter((page) => page.kind === 'database' && page.trashedAt === null)
    const targets = databases.flatMap((database) => listSources(sources, database.id))
    const targetId = config.relation?.sourceId ?? ''
    const isMirror = property !== null && property.mirrorOf !== null

    return (
        <>
            <FormField
                label={t('database.relationTarget')}
                htmlFor={`${id}-target`}
                hint={property === null ? undefined : t(isMirror ? 'database.relationIsMirror' : 'database.relationStays')}>
                <OptionSelect
                    id={`${id}-target`}
                    aria-describedby={`${id}-target-hint`}
                    disabled={property !== null}
                    placeholder={t('database.relationChoose')}
                    options={targets.map((target) => ({ value: target.id, label: getSourceName(target) }))}
                    value={targetId}
                    onValueChange={(sourceId) => onChange({ ...config, relation: { sourceId } })}
                />
            </FormField>
            <SwitchField
                id={`${id}-single`}
                label={t('database.relationSingle')}
                checked={config.isSingle === true}
                onCheckedChange={(isSingle) => onChange({ ...config, isSingle: isSingle ? true : undefined })}
            />
            {isMirror || targetId === '' ? null : (
                <SwitchField
                    id={`${id}-mirror`}
                    label={t('database.relationMirror')}
                    description={t('database.relationMirrorHint')}
                    checked={mirrorName !== null}
                    onCheckedChange={(isOn) =>
                        onMirrorNameChange(
                            isOn
                                ? t(targetId === source.id ? 'database.relationBack' : 'database.relationFrom', { name: getSourceName(source) })
                                : null,
                        )
                    }
                />
            )}
            {mirrorName === null ? null : (
                <FormField label={t('database.relationMirrorName')} htmlFor={`${id}-mirror-name`}>
                    <Input
                        id={`${id}-mirror-name`}
                        autoComplete='off'
                        value={mirrorName}
                        maxLength={NAME_MAX_LENGTH}
                        onChange={(event) => onMirrorNameChange(event.target.value)}
                    />
                </FormField>
            )}
        </>
    )
}
