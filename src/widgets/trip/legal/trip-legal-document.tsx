import { useFormatter, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { LegalDocument } from '@features/legal-document/legal-document'
import { type LegalDocument as LegalDocumentKind, PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'

export type TripLegalDocumentProps = { kind: LegalDocumentKind }

const TERMS_KEYS = ['service', 'account', 'content', 'moderation', 'changes', 'contact'] as const
const PRIVACY_KEYS = ['collected', 'purpose', 'retention', 'sharing', 'rights', 'contact'] as const

export const TripLegalDocument: FC<TripLegalDocumentProps> = ({ kind }) => {
    const t = useTranslations('legal')
    const format = useFormatter()
    const version = kind === 'terms' ? TERMS_VERSION : PRIVACY_VERSION
    const paragraphs =
        kind === 'terms'
            ? TERMS_KEYS.map((key) => ({ key, text: t(`terms.${key}`) }))
            : PRIVACY_KEYS.map((key) => ({ key, text: t(`privacy.${key}`) }))

    return (
        <LegalDocument
            title={t(`${kind}.title`)}
            titleId={`${kind}-title`}
            description={t(`${kind}.intro`)}
            dateLabel={t('effectiveDate', { date: '' }).trim()}
            date={format.dateTime(new Date(version), { dateStyle: 'long', timeZone: 'UTC' })}
            dateTime={version}
            className='wrap-break-word'>
            <div className='flex flex-col gap-5 [&>p]:m-0'>
                {paragraphs.map(({ key, text }) => (
                    <p key={key}>{text}</p>
                ))}
            </div>
        </LegalDocument>
    )
}
