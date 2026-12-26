import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { ChartMeta } from '@entities/rbms/chart/chart.schema'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { ChartOverview } = await import('@widgets/rbms/charts/chart-overview')

const CHART: ChartMeta = {
    md5: 'a'.repeat(32),
    sha256: 'b'.repeat(64),
    title: '',
    subtitle: '',
    genre: '',
    artist: '',
    subartist: '',
    level: null,
    total: null,
    mode: 'BEAT_7K',
    lntype: 2,
    judge: 75,
    minbpm: 150,
    maxbpm: 300,
    notes: 1234,
    has_ln: false,
    has_cn: false,
    has_hcn: true,
    has_mine: false,
    has_random: false,
    has_stop: false,
    url: null,
    appendurl: null,
    extra: {},
}

test('실린 난이도표의 그 레벨로 잇는다. 주소에 쓸 수 없는 레벨은 자리로 가리킨다', () => {
    const table = { table_id: 'insane1', name: '표', symbol: '★' }
    render(
        <ChartOverview
            chart={CHART}
            tables={[
                { ...table, level: '12', level_index: 11 },
                { ...table, level: '???', level_index: 25 },
            ]}
        />,
    )

    expect(screen.getAllByRole('link').map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')])).toEqual([
        ['표 ★12 레벨로 이동', '/tables/insane1#lv-12'],
        ['표 ★??? 레벨로 이동', '/tables/insane1#lv-other-25'],
    ])
})

test('제목이 없으면 해시로 부르고 모르는 값은 줄로 적는다', () => {
    const { container } = render(<ChartOverview chart={CHART} tables={[]} />)

    expect(screen.getByText('제목 미등록 bbbbbbbb…')).toBeTruthy()
    expect(screen.queryByRole('list')).toBeNull()
    expect([...container.querySelectorAll('dd')].slice(0, 6).map(({ textContent }) => textContent)).toEqual([
        'BEAT_7K',
        '—',
        '1,234',
        '150–300',
        '—',
        'HCN',
    ])
})
