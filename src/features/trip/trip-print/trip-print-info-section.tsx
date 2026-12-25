import type { FC } from 'react'
import type { TripDayDetail, TripInfoBlock, TripInfoSectionDetail } from '@entities/trip/trip/trip.type'
import { TripPrintInfoBlock } from '@features/trip/trip-print/trip-print-info-block'

export type TripPrintInfoSectionProps = { section: TripInfoSectionDetail; days: readonly TripDayDetail[] }

const groupBullets = (blocks: readonly TripInfoBlock[]) =>
    blocks.reduce<TripInfoBlock[][]>((groups, block) => {
        const previous = groups.at(-1)
        const isNextBullet = block.kind === 'bullet' && previous?.[0]?.kind === 'bullet'
        return previous && isNextBullet ? [...groups.slice(0, -1), [...previous, block]] : [...groups, [block]]
    }, [])

export const TripPrintInfoSection: FC<TripPrintInfoSectionProps> = ({ section, days }) => (
    <section className='trip-print-card flex flex-col gap-2'>
        <h3 className='text-xs font-medium break-keep'>{section.title}</h3>
        {groupBullets(section.blocks).map((blocks) => {
            const content = blocks.map((block) => <TripPrintInfoBlock key={block.id} block={block} days={days} />)

            return blocks[0]?.kind === 'bullet' ? (
                <ul key={blocks[0].id} className='flex list-disc flex-col gap-1 pl-5 text-[10px] leading-relaxed'>
                    {content}
                </ul>
            ) : (
                <div key={blocks[0]?.id}>{content}</div>
            )
        })}
    </section>
)
