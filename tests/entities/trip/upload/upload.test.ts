import { expect, test } from 'bun:test'
import { IMAGE_FILE_ISSUE_MESSAGE } from '@entities/trip/upload/upload-issue'
import en from '@shared/trip/messages/en.json'
import ja from '@shared/trip/messages/ja.json'
import ko from '@shared/trip/messages/ko.json'

const HUB_REFUSALS = [
    'validation.uploadTooManyPixels',
    'validation.uploadContentMismatch',
    'error.uploadRateLimited',
    'error.uploadNotConfigured',
    'error.fileStorageUnavailable',
    'error.requestTooLarge',
]

test('그림을 거절하는 이유마다 세 언어의 문구가 있다', () => {
    const keys = [...Object.values(IMAGE_FILE_ISSUE_MESSAGE), ...HUB_REFUSALS]
    for (const messages of [ko, en, ja]) for (const key of keys) expect(messages).toHaveProperty(key, expect.any(String))
})
