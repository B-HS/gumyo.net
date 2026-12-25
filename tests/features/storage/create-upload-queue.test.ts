import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { createUploadQueue } from '@features/storage/upload-queue/create-upload-queue'

const setUpQueue = () => {
    const startedNames: string[] = []
    const settlers = new Map<string, PromiseWithResolvers<void>>()
    const queue = createUploadQueue({
        limit: 5,
        run: (name: string) => {
            const settler = Promise.withResolvers<void>()
            startedNames.push(name)
            settlers.set(name, settler)
            return settler.promise
        },
    })

    return { queue, startedNames, settlers }
}

const flush = () => Bun.sleep(0)

afterEach(() => {
    mock.restore()
})

describe('createUploadQueue', () => {
    test('여섯 번째는 하나가 끝난 뒤 순서대로 시작한다', async () => {
        const { queue, startedNames, settlers } = setUpQueue()

        queue.add(['1', '2', '3'])
        queue.add(['4', '5', '6', '7'])
        expect(startedNames).toEqual(['1', '2', '3', '4', '5'])

        settlers.get('3')?.resolve()
        await flush()
        expect(startedNames).toEqual(['1', '2', '3', '4', '5', '6'])
    })

    test('하나가 실패해도 다음을 시작한다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        const { queue, startedNames, settlers } = setUpQueue()

        queue.add(['1', '2', '3', '4', '5', '6'])
        settlers.get('1')?.reject(new Error('실패'))
        await flush()
        expect(startedNames.at(-1)).toBe('6')
        expect(logError).toHaveBeenCalledTimes(1)
    })
})
