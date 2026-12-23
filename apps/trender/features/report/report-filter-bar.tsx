import type { FC } from 'react'
import { BarLink } from '@features/common/bar-link'
import { LANG_OPTIONS, REPORT_KIND_OPTIONS } from '@lib/constants'

type ReportFilterBarProps = { kind: string; lang: string }

export const ReportFilterBar: FC<ReportFilterBarProps> = ({ kind, lang }) => (
    <>
        <nav aria-label='주기' className='flex shrink-0'>
            {REPORT_KIND_OPTIONS.map(({ value, label }) => (
                <BarLink key={value} href={`/report?kind=${value}&lang=${lang}`} scroll={false} isActive={kind === value}>
                    {label}
                </BarLink>
            ))}
        </nav>
        <nav aria-label='언어' className='flex shrink-0'>
            {LANG_OPTIONS.map(({ value, label }) => (
                <BarLink key={value} href={`/report?kind=${kind}&lang=${value}`} scroll={false} isActive={lang === value}>
                    {label}
                </BarLink>
            ))}
        </nav>
    </>
)
