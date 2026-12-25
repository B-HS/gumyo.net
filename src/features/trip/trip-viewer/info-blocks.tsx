import type { FC } from 'react'
import type { TripInfoBlock } from '@entities/trip/trip/trip.type'
import { DaySummaryTable, type DaySummaryRow } from '@features/trip/trip-viewer/day-summary-table'
import { InfoBlockText } from '@features/trip/trip-viewer/info-block-text'

type InfoBlockGroup = { kind: 'bullet-list'; key: string; blocks: TripInfoBlock[] } | { kind: 'single'; key: string; block: TripInfoBlock }

export type InfoBlocksProps = {
    blocks: readonly TripInfoBlock[]
    days: readonly DaySummaryRow[]
}

const groupInfoBlocks = (blocks: readonly TripInfoBlock[]) =>
    blocks.reduce<InfoBlockGroup[]>((groups, block) => {
        const last = groups.at(-1)
        if (block.kind !== 'bullet') return [...groups, { kind: 'single', key: block.id, block }]
        if (last?.kind === 'bullet-list') return [...groups.slice(0, -1), { ...last, blocks: [...last.blocks, block] }]
        return [...groups, { kind: 'bullet-list', key: block.id, blocks: [block] }]
    }, [])

export const InfoBlocks: FC<InfoBlocksProps> = ({ blocks, days }) =>
    groupInfoBlocks(blocks).map((group) => {
        if (group.kind === 'bullet-list')
            return (
                <ul key={group.key} className='flex list-disc flex-col gap-2 ps-5'>
                    {group.blocks.map((block) => (
                        <li key={block.id}>
                            <InfoBlockText block={block} />
                        </li>
                    ))}
                </ul>
            )
        if (group.block.kind === 'heading')
            return (
                <h4 key={group.key} className='text-sm leading-snug font-semibold'>
                    {group.block.text ?? group.block.emphasis}
                </h4>
            )
        if (group.block.kind === 'day_table')
            return (
                <div key={group.key} className='-mx-3.5 border-y border-border'>
                    <DaySummaryTable days={days} />
                </div>
            )
        return (
            <p key={group.key}>
                <InfoBlockText block={group.block} />
            </p>
        )
    })
