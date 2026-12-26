import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { createTableEntry, createTableRecord } from '@tests/support/rbms/table-fixture'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { TableChartCard } = await import('@features/rbms/table/table-chart-card')
const { TableChartGrid } = await import('@features/rbms/table/table-chart-grid')
const { TableChartRecord } = await import('@features/rbms/table/table-chart-record')
const { TableDeferredGrid } = await import('@features/rbms/table/table-deferred-grid')
const { TableLevelJump } = await import('@features/rbms/table/table-level-jump')
const { TableSourceAttribution } = await import('@features/rbms/table/table-source-attribution')

const ENTRY = createTableEntry('a1', '1', 'Zeta')
const CARD = { symbol: '★', isRecordPending: false, onOpen: () => undefined }

test('카드는 기록이 없으면 NO PLAY 로, 있으면 램프와 점수와 등급까지 읽힌다', () => {
    const { rerender } = render(<TableChartCard {...CARD} entry={ENTRY} record={undefined} />)
    expect(screen.getByRole('button').getAttribute('aria-label')).toBe('Zeta · artist · ★1 · NO PLAY')

    rerender(<TableChartCard {...CARD} entry={ENTRY} record={createTableRecord('Hard', 1800, { scratch_auto: true })} />)
    const card = screen.getByRole('button')
    expect(card.getAttribute('aria-label')).toBe(`Zeta · artist · ★1 · HARD · AAA- · ${ko.pages.scratchAuto.badgeTitle}`)
    expect(card.textContent).toContain('1,800')
    expect(card.innerHTML).toContain('--rbms-lamp-hard')
})

test('제목이 없는 곡에도 이름이 있다', () => {
    render(<TableChartCard {...CARD} entry={createTableEntry('a1', '1', '', { artist: '' })} record={undefined} />)

    expect(screen.getByRole('button').getAttribute('aria-label')).toBe(`${ko.pages.table.chartCard.untitled} · ★1 · NO PLAY`)
})

test('격자는 열의 수마다 마지막 줄을 빈 칸으로 채운다', () => {
    const entries = ['a1', 'a2', 'a3'].map((md5) => createTableEntry(md5, '1', md5))
    const { container } = render(<TableChartGrid {...CARD} label='★1 곡' entries={entries} records={null} />)

    expect(container.querySelectorAll('[data-slot=table-empty-cell]')).toHaveLength(1 + 0 + 1 + 2 + 3)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
})

test('아직 그리지 않은 격자는 폭마다 카드와 같은 높이를 지킨다', () => {
    const entries = Array.from({ length: 7 }, (_, index) => createTableEntry(`a${index}`, '1', 'a'))
    const { container } = render(<TableDeferredGrid {...CARD} label='★1 곡' entries={entries} records={null} />)
    const { style } = container.querySelector<HTMLElement>('[data-slot=deferred-mount]') ?? document.body

    expect([2, 3, 6].map((columns) => style.getPropertyValue(`--grid-height-${columns}`))).toEqual(['227px', '170px', '113px'])
})

test('거르기에 걸린 레벨은 누를 수 없다', () => {
    const items = [
        { anchorId: 'lv-1', label: '★1', isAvailable: true },
        { anchorId: 'lv-2', label: '★2', isAvailable: false },
    ]
    render(<TableLevelJump items={items} onJump={() => undefined} />)

    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['★1', '#lv-1']])
    expect(screen.getByText('★2')).toBeTruthy()
})

test('기록을 읽지 못한 것과 기록이 없는 것을 다르게 말한다', () => {
    const { rerender } = render(<TableChartRecord record={undefined} isPending={false} hasError />)
    expect(screen.getByText(ko.pages.table.snapshotCard.recordsFailed)).toBeTruthy()
    expect(screen.queryByText('NO PLAY') === null).toBe(true)

    rerender(<TableChartRecord record={undefined} isPending={false} hasError={false} />)
    expect(screen.getByText(ko.pages.table.chartRecord.noRecord)).toBeTruthy()
})

test('출처에 이름, 원본의 링크, 한국 시각, 해시의 앞 열두 자를 적는다', () => {
    const hash = '0123456789abcdef'.repeat(4)
    const source = {
        name: 'Stella',
        maker: 'stellabms.xyz',
        page_url: 'https://stellabms.xyz/st/table.html',
        fetched_at: Date.UTC(2026, 9, 22, 15, 0),
        checked_at: Date.UTC(2026, 9, 23, 15, 30),
        data_sha256: hash,
    }
    render(<TableSourceAttribution source={source} />)
    const text = screen.getByRole('region', { name: ko.pages.table.source.ariaLabel }).textContent

    expect(text).toContain('출처 Stella(stellabms.xyz)')
    expect(text).toContain('내용 받은 날 2026.10.23 00:00')
    expect(text).toContain('마지막 확인 2026.10.24 00:30')
    expect(text).toContain(`SHA-256 ${hash.slice(0, 12)}`)
    expect(text).not.toContain(hash.slice(0, 13))
    expect(screen.getByRole('link').getAttribute('href')).toBe(source.page_url)
})
