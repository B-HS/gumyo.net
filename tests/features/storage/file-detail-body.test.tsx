import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { DriveAsset, DriveItem } from '@entities/drive/drive.type'
import { FileDetailBody } from '@features/storage/file-detail-panel/file-detail-body'
import { formatLocalDateTime } from '@shared/lib/date'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'
import { createDriveAsset, createDriveFolder } from '@tests/support/create-drive-item'

const CREATED_AT = '2026-12-24T03:04:00.000Z'
const PUBLIC_URL = 'https://files.test/a%20%231.txt'
const THUMBNAIL = 'data:image/png;base64,iVBORw0KGgo='
const HINT = '링크를 아는 사람은 누구나 볼 수 있습니다.'

const createText = (changes: Partial<DriveAsset> = {}): DriveItem => ({
    kind: 'asset',
    data: createDriveAsset({
        id: 7,
        originalName: 'a #1.txt',
        mimeType: 'text/plain',
        kind: 'document',
        sizeBytes: 1536,
        createdAt: CREATED_AT,
        ...changes,
    }),
})

const renderBody = (item: DriveItem, changes: Partial<ComponentProps<typeof FileDetailBody>> = {}) =>
    render(
        <StorageProviders initialLocale='ko'>
            <FileDetailBody
                item={item}
                originalUrl={null}
                hasOriginalFailed={false}
                isVisibilityPending={false}
                onToggleVisibility={mock()}
                {...changes}
            />
        </StorageProviders>,
    )

const readFacts = () => screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent])

test('파일의 정보를 방문자 시간대로 보인다', () => {
    renderBody(createText())

    expect(readFacts()).toEqual([
        ['종류', 'TXT 파일'],
        ['크기', '1.5 KB'],
        ['MIME', 'text/plain'],
        ['공개 전환', '비공개'],
        ['생성일', formatLocalDateTime(CREATED_AT)],
        ['수정일', formatLocalDateTime('2026-12-01T00:00:00.000Z')],
        ['ID', '7'],
    ])
})

test('폴더는 종류, 날짜, ID 만 보인다', () => {
    renderBody({ kind: 'folder', data: createDriveFolder() })

    expect(readFacts().map(([label]) => label)).toEqual(['종류', '생성일', '수정일', 'ID'])
    expect(screen.queryByRole('switch')).toBeNull()
})

test('점이 없는 이름을 확장자로 읽지 않는다', () => {
    renderBody(createText({ originalName: 'Makefile' }))

    expect(readFacts()[0]).toEqual(['종류', '파일'])
})

test('공개한 파일에만 링크 복사와 안내가 있고 hub 의 주소를 그대로 복사한다', async () => {
    const writeText = mock()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

    const { unmount } = renderBody(createText({ publicUrl: PUBLIC_URL }))
    expect(screen.queryByText(HINT)).toBeNull()
    unmount()

    renderBody(createText({ isPublic: true, publicUrl: PUBLIC_URL }))
    fireEvent.click(screen.getByRole('button', { name: '링크 복사' }))
    expect(screen.getByText(HINT)).toBeDefined()
    expect(writeText.mock.calls).toEqual([[PUBLIC_URL]])
    expect(await screen.findByText('링크를 복사했습니다.')).toBeDefined()
})

test('이미지는 원본이 올 때까지 썸네일을 보이고 실패하면 문구를 보인다', () => {
    const image: DriveItem = { kind: 'asset', data: createDriveAsset({ thumbnail: THUMBNAIL }) }
    const { container, unmount } = renderBody(image)
    const listSources = () => [...container.querySelectorAll('img')].map(({ src }) => src)
    expect(listSources()).toEqual([THUMBNAIL])
    unmount()

    const { container: opened } = renderBody(image, { originalUrl: 'https://files.test/photo.jpg' })
    expect(opened.querySelectorAll('img')).toHaveLength(2)
    fireEvent.load(screen.getByRole('img', { name: 'photo.jpg' }))
    expect(opened.querySelectorAll('img')).toHaveLength(1)

    fireEvent.error(screen.getByRole('img', { name: 'photo.jpg' }))
    expect(screen.getByRole('img', { name: 'photo.jpg, 이미지를 불러올 수 없습니다' })).toBeDefined()
})
