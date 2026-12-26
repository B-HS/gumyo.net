import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { type CourseCatalogSource, readConstraintSources } from '@entities/rbms/course/course.schema'
import { formatKstDateTime } from '@shared/lib/date'
import { formatDateOnly } from '@shared/lib/date-only'
import { ExternalAnchor } from '@shared/ui/external-anchor'

export type CourseSourceNoticeProps = { source: CourseCatalogSource; keys: number }

const HASH_PREFIX_LENGTH = 12
const DOUBLE_PLAY_KEYS = 14
const ISO_DATE_LENGTH = 'YYYY-MM-DD'.length
const LINK_PROTOCOLS = ['https:', 'http:']
const MISSING = '—'

const parseLinkUrl = (value: string) => {
    const url = URL.parse(value)
    return url !== null && LINK_PROTOCOLS.includes(url.protocol) ? url : null
}

const toIsoTime = (epochMs: number) => {
    const date = new Date(epochMs)
    return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/**
 * Says where a group of courses comes from: its maker, the file or table that was read, when it was received and the start of the SHA-256
 * of what was received, so that a visitor can tell the copy from the original.
 */
export const CourseSourceNotice: FC<CourseSourceNoticeProps> = ({ source, keys }) => {
    const t = useTranslations('pages')

    const renderLink = (href: string, label: ReactNode) =>
        parseLinkUrl(href) === null ? (
            label
        ) : (
            <ExternalAnchor
                href={href}
                newTabHint={`(${t('table.externalLink')})`}
                className='text-foreground underline underline-offset-2 hover:no-underline [&_svg]:ms-0.5 [&_svg]:inline-block [&_svg]:size-3 [&_svg]:align-[-0.125em]'>
                {label}
            </ExternalAnchor>
        )

    const receivedAt = toIsoTime(source.retrieved_at)
    const hashPrefix = <span className='font-mono'>{source.file_sha256.slice(0, HASH_PREFIX_LENGTH)}</span>
    const constraintSources = readConstraintSources(source)

    return (
        <div data-slot='course-source-notice' className='flex flex-col gap-0.5 text-2xs leading-4 wrap-anywhere break-keep text-muted-foreground'>
            {source.kind === 'table' ? (
                <p>
                    {t('course.source.label')} {source.name}({source.maker}) · {renderLink(source.page_url, t('course.source.originalTable'))} ·{' '}
                    {t('course.source.receivedOn', { date: receivedAt === null ? MISSING : formatKstDateTime(receivedAt) })} · SHA-256 {hashPrefix}
                </p>
            ) : (
                <>
                    <p>
                        {t('course.source.label')} {source.name} ·{' '}
                        {t('course.source.officialFile', {
                            maker: source.maker,
                            file: parseLinkUrl(source.file_url)?.pathname.split('/').at(-1) ?? '',
                        })}{' '}
                        ·{' '}
                        {t('course.source.received', {
                            date: receivedAt === null ? MISSING : formatDateOnly(receivedAt.slice(0, ISO_DATE_LENGTH)),
                        })}{' '}
                        · SHA-256 {hashPrefix} · {renderLink(source.page_url, t('course.source.officialPage'))}
                    </p>
                    {constraintSources.length > 0 ? (
                        <p>
                            {t('course.source.constraints')}{' '}
                            {constraintSources.map(({ url, retrieved_on }, index) => (
                                <span key={url}>
                                    {index > 0 ? ', ' : null}
                                    {renderLink(url, parseLinkUrl(url)?.host ?? url)}{' '}
                                    {t('course.source.constraintReceived', { date: formatDateOnly(retrieved_on) })}
                                </span>
                            ))}
                        </p>
                    ) : null}
                    {keys >= DOUBLE_PLAY_KEYS ? <p>{t('course.source.dpNote')}</p> : null}
                </>
            )}
        </div>
    )
}
