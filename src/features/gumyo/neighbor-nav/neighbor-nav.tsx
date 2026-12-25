'use client'

import { ChevronDown, ChevronUp } from 'lucide-react'
import { useEffect, useRef, type FC, type MouseEvent } from 'react'
import { isPlainLeftClick } from '@shared/lib/is-plain-left-click'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { formatCount } from '@shared/ui/format-count'

export type RecordPosition = {
    /** Place in the whole list, from 1. */
    index: number
    total: number
}

export type NeighborNavProps = {
    /** Address of the record before this one, `null` if there is none. */
    previous: string | null
    next: string | null
    /** `null` when the list of this record is not known, which blocks both cells. */
    position: RecordPosition | null
    isPending?: boolean
}

type Direction = 'previous' | 'next'

const HINT = {
    PENDING: '목록을 불러오는 중입니다.',
    UNKNOWN: '목록에서 열면 이전과 다음으로 옮길 수 있습니다.',
    FIRST: '목록의 첫 항목입니다.',
    LAST: '목록의 마지막 항목입니다.',
    FAILED: '목록을 불러오지 못했습니다.',
} as const

let lastMove: { direction: Direction; href: string } | null = null

const isMoveTarget = (href: string) => href === `${window.location.pathname}${window.location.search}`

const getHint = ({ previous, next, position, isPending }: NeighborNavProps, direction: Direction) => {
    if ((direction === 'previous' ? previous : next) !== null) return undefined
    if (isPending) return HINT.PENDING
    if (position === null) return HINT.UNKNOWN
    if (direction === 'previous') return position.index <= 1 ? HINT.FIRST : HINT.FAILED
    return position.index >= position.total ? HINT.LAST : HINT.FAILED
}

/** Cells of a detail title bar that open the records around this one. The pressed cell keeps the focus on the next screen. */
export const NeighborNav: FC<NeighborNavProps> = (props) => {
    const previousRef = useRef<HTMLButtonElement>(null)
    const nextRef = useRef<HTMLButtonElement>(null)

    const { previous, next, position, isPending = false } = props

    const createMoveHandler = (direction: Direction, href: string | null) => (event: MouseEvent<HTMLAnchorElement & HTMLButtonElement>) => {
        if (href !== null && isPlainLeftClick(event)) lastMove = { direction, href }
    }

    useEffect(() => {
        if (isPending || lastMove === null) return

        const { direction, href } = lastMove
        if (!isMoveTarget(href)) return

        lastMove = null
        if (document.activeElement !== document.body) return

        const cell = direction === 'previous' ? previousRef.current : nextRef.current
        cell?.focus({ preventScroll: true })
    }, [previous, next, isPending])

    return (
        <nav data-slot='neighbor-nav' aria-label='이전과 다음 항목' className='flex items-stretch'>
            {position ? (
                <span className='flex items-center px-3.5 font-mono text-2xs whitespace-nowrap text-muted-foreground tabular-nums max-md:hidden'>
                    {formatCount(position.index)} / {formatCount(position.total)}
                </span>
            ) : null}
            <BarIconButton
                ref={previousRef}
                label='이전 항목'
                rel='prev'
                href={previous ?? undefined}
                hint={getHint(props, 'previous')}
                onClick={createMoveHandler('previous', previous)}>
                <ChevronUp aria-hidden='true' />
            </BarIconButton>
            <BarIconButton
                ref={nextRef}
                label='다음 항목'
                rel='next'
                href={next ?? undefined}
                hint={getHint(props, 'next')}
                onClick={createMoveHandler('next', next)}>
                <ChevronDown aria-hidden='true' />
            </BarIconButton>
        </nav>
    )
}
