import { expect, mock, test } from 'bun:test'
import { SITE_LINK_ICONS } from '@entities/site-settings/site-link.schema'

const GithubIcon = mock()

mock.module('@shared/ui/github-icon', () => ({ GithubIcon }))

const { SITE_LINK_ICON_COMPONENT } = await import('@entities/site-settings/site-link-icon.constant')

test('고를 수 있는 아이콘마다 그림이 있다', () => {
    expect(Object.keys(SITE_LINK_ICON_COMPONENT).toSorted()).toEqual([...SITE_LINK_ICONS].toSorted())
    expect(Object.values(SITE_LINK_ICON_COMPONENT)).not.toContain(undefined)
    expect(new Set(Object.values(SITE_LINK_ICON_COMPONENT)).size).toBe(SITE_LINK_ICONS.length)
})
