import type { FC } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { PageBarTrail } from '@shared/ui/page-bar-trail'

export type RecordMissingFrameProps = {
    title: string
    /** Name of the menu entry in the trail. */
    sectionLabel: string
    /** Last item of the trail, in place of the name of the record. */
    missingLabel: string
    listHref: string
    listLabel: string
}

/** Whole screen for a record that does not exist. */
export const RecordMissingFrame: FC<RecordMissingFrameProps> = ({ title, sectionLabel, missingLabel, listHref, listLabel }) => (
    <PageFrame
        back={{ href: listHref, label: listLabel }}
        trail={<PageBarTrail label='현재 위치' items={[{ label: sectionLabel, href: listHref }, { label: missingLabel }]} />}>
        <RecordMissing title={title} listHref={listHref} listLabel='목록으로' />
    </PageFrame>
)
