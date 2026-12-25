import { expect, mock, test } from 'bun:test'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { TIMESTAMP } from '@tests/support/fake-hub'

mock.module('@shared/blog/lib/images/profile.jpeg', () => ({ default: { src: '/profile.jpeg', width: 100, height: 100 } }))
mock.module('@shared/blog/lib/images/seyanaprofile.png', () => ({ default: { src: '/log.png', width: 100, height: 100 } }))

const { toLogEntry } = await import('@features/blog/log/to-log-entry')

const IMAGE = { id: 'image-1', url: 'https://example.com/a.png', mimeType: 'image/png', width: 640, height: 480 }
const EDITOR = { id: 'editor', name: '편집자', image: 'https://example.com/editor.png' }

const createEntry = (user: { id: string; name: string; image: string | null }) =>
    toLogEntry({
        id: 'log-id',
        userId: user.id,
        body: '본문',
        replyToId: null,
        retweetOfId: null,
        createdAt: TIMESTAMP,
        updatedAt: TIMESTAMP,
        deletedAt: null,
        images: [IMAGE, { ...IMAGE, id: 'image-2' }],
        user,
    })

test('주인의 로그에는 로그용 그림을, 다른 계정의 로그에는 그 계정의 그림을 쓴다', () => {
    const owner = createEntry({ id: OWNER_USER_ID, name: '주인', image: 'https://example.com/owner.png' })

    expect(owner.authorName).toBe('주인')
    expect(decodeURIComponent(owner.avatarUrl ?? '')).toContain('/log.png')
    expect(createEntry(EDITOR)).toMatchObject({ authorName: '편집자', avatarUrl: EDITOR.image })
    expect(createEntry({ ...EDITOR, image: null }).avatarUrl).toBeNull()
})

test('그림에 순서대로 이름을 붙이고 최적화할 수 없는 주소는 원본을 쓴다', () => {
    expect(createEntry(EDITOR).images).toMatchObject([
        { id: 'image-1', name: '첨부 이미지 1', url: IMAGE.url, thumbnail: { src: IMAGE.url } },
        { id: 'image-2', name: '첨부 이미지 2', url: IMAGE.url },
    ])
})
