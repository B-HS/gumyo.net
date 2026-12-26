import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'

type LinkStubProps = ComponentProps<'a'> & { prefetch?: boolean }

const LinkStub: FC<LinkStubProps> = ({ prefetch, ...props }) => <a {...props} data-prefetch={String(prefetch)} />

mock.module('next/link', () => ({ default: LinkStub, useLinkStatus: () => ({ pending: true }) }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { RowLink } = await import('@features/rbms/row-link/row-link')

test('줄마다 미리 요청하지 않고, 누른 뒤 답을 기다리는 것을 바깥에 알린다', () => {
    render(<RowLink href='/charts/a'>제목</RowLink>)
    const link = screen.getByRole('link', { name: '제목' })

    expect(link.dataset.prefetch).toBe('false')
    expect(link.querySelector('[data-nav-pending]')).not.toBeNull()
})
