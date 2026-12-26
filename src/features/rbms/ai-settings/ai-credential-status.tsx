import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiCredential } from '@entities/rbms/ai/ai.schema'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'

export type AiCredentialStatusProps = { credential: AiCredential }

const KEY_MASK = '••••'
const LABEL_CLASS = 'text-muted-foreground'

/** The end of a stored key, when it was registered and what its last check found. A `forbidden` key still works for some requests. */
export const AiCredentialStatus: FC<AiCredentialStatusProps> = ({ credential }) => {
    const t = useTranslations('pages.ai')

    const { key_hint: keyHint, created_at: createdAt, last_validated_at: lastValidatedAt, last_error_kind: errorKind } = credential
    const isWarning = errorKind === 'forbidden'

    return (
        <dl className='grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 text-xs leading-4'>
            <dt className={LABEL_CLASS}>{t('credential.key')}</dt>
            <dd className='font-mono'>
                {KEY_MASK}
                {keyHint}
            </dd>
            <dt className={LABEL_CLASS}>{t('credential.registered')}</dt>
            <dd>
                <EpochTime value={createdAt} />
            </dd>
            <dt className={LABEL_CLASS}>{t('credential.lastValidated')}</dt>
            <dd className='flex flex-wrap items-center gap-2'>
                {errorKind && <Badge variant={isWarning ? 'outline' : 'destructive'}>{t(`failureKind.${errorKind}`)}</Badge>}
                {(errorKind === null || isWarning) && lastValidatedAt !== null && <EpochTime value={lastValidatedAt} />}
                {errorKind === null && lastValidatedAt === null && t('credential.notValidated')}
            </dd>
        </dl>
    )
}
