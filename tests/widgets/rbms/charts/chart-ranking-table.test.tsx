import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { ScoreRecord } from '@entities/rbms/score/score.schema'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

type LinkStubProps = ComponentProps<'a'> & { prefetch?: boolean }

const LinkStub: FC<LinkStubProps> = ({ prefetch, ...props }) => <a {...props} data-prefetch={String(prefetch)} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { ChartRankingTable } = await import('@widgets/rbms/charts/chart-ranking-table')

const SCORE: ScoreRecord = {
    player: { id: 'player_1' },
    player_name: '플레이어 1',
    clear: 'Hard',
    assist_grade: 0,
    ex_score: 2000,
    max_combo: 900,
    minbp: 10,
    rank: 1,
    played_at: 1_700_000_000_000,
    lntype: 0,
    option: 0,
    total_notes: 1200,
    judge: null,
    extra: { scratch_auto: true, replay_id: 'rp_1' },
}

test('SCRATCH AUTO 의 표지는 자리가 모자라면 이름을 줄이지 않고 아랫줄로 내려간다', () => {
    render(<ChartRankingTable ranking={[SCORE]} />)
    const cell = screen.getByRole('link', { name: SCORE.player_name }).parentElement

    expect(cell?.className).toContain('flex-wrap')
    expect(cell?.textContent).toContain('A-SCR')
    expect(screen.getByRole('table').className).not.toContain('--row-table-height')
})

test('플레이어와 리플레이를 줄마다 미리 요청하지 않는다', () => {
    render(<ChartRankingTable ranking={[SCORE]} />)

    expect(screen.getAllByRole('link').map((link) => [link.getAttribute('href'), link.dataset.prefetch])).toEqual([
        ['/players/player_1', 'false'],
        ['/replays/rp_1', 'false'],
    ])
})
