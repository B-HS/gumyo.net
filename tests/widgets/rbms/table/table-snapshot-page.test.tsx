import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { type ComponentProps, type FC, use } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { createTableEntry, createTableSnapshot } from '@tests/support/rbms/table-fixture'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />
const NEVER = new Promise<never>(() => undefined)
const SlowSession: FC = () => use(NEVER)

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))
mock.module('@widgets/rbms/table/table-snapshot-session', () => ({ TableSnapshotSession: SlowSession }))

const { TableSnapshotPage } = await import('@widgets/rbms/table/table-snapshot-page')

test('내 기록을 읽는 동안에도 표의 제목과 레벨을 먼저 보인다', () => {
    const detail = createTableSnapshot([
        { level: '1', entries: [createTableEntry('a1', '1', 'Zeta')] },
        { level: '2', entries: [createTableEntry('b1', '2', 'Beta')] },
    ])
    render(
        <TooltipProvider>
            <TableSnapshotPage detail={detail} origin='https://bms.example' />
        </TooltipProvider>,
    )

    expect(screen.getByRole('heading', { name: detail.table.name })).toBeTruthy()
    const skeleton = screen.getByRole('status', { name: ko.pages.table.loading })
    expect(skeleton.textContent).toContain('★1')
    expect(skeleton.textContent).toContain('★2')
})
