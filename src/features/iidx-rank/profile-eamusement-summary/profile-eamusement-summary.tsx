import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import type { ProfileEamusement } from '@entities/iidx-rank/profile/profile.dto'
import { NotesRadarList } from '@features/iidx-rank/notes-radar-list/notes-radar-list'
import { EMPTY_VALUE_PLACEHOLDER } from '@shared/iidx-rank/constants/eamusement-display'
import { FactList } from '@shared/ui/fact-list'
import { SectionBar } from '@shared/ui/section-bar'
import { Timestamp } from '@shared/ui/timestamp'

export type ProfileEamusementSummaryProps = { eamusement: ProfileEamusement }

export const ProfileEamusementSummary: FC<ProfileEamusementSummaryProps> = ({ eamusement }) => {
    const titleId = useId()
    const radarTitleId = useId()
    const t = useTranslations('profile')
    const items = [
        { id: 'djName', label: t('eamusementDjName'), value: eamusement.djName ?? EMPTY_VALUE_PLACEHOLDER },
        { id: 'danRank', label: t('eamusementDanRank'), value: eamusement.danRank ?? EMPTY_VALUE_PLACEHOLDER },
        { id: 'syncedAt', label: t('eamusementSyncedAt'), value: <Timestamp value={eamusement.syncedAt} />, className: 'col-span-full' },
    ]

    return (
        <>
            <section aria-labelledby={titleId} className='min-w-0 border-b border-border'>
                <SectionBar headingTag='h3' titleId={titleId} title={t('eamusementTitle')} />
                <FactList items={items} className='sm:grid-cols-2' />
            </section>
            {eamusement.notesRadar ? (
                <section aria-labelledby={radarTitleId} className='min-w-0 border-b border-border'>
                    <SectionBar headingTag='h3' titleId={radarTitleId} title={t('eamusementNotesRadar')} />
                    <NotesRadarList notesRadar={eamusement.notesRadar} />
                </section>
            ) : null}
        </>
    )
}
