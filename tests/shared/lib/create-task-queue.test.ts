import { expect, test } from 'bun:test'
import { createTaskQueue } from '@shared/lib/create-task-queue'

const createTask = (name: string, log: string[]) => {
    const { promise, resolve, reject } = Promise.withResolvers<string>()
    const run = () => {
        log.push(name)
        return promise
    }
    return { run, finish: () => resolve(name), fail: () => reject(new Error(name)) }
}

test('정한 수만큼만 함께 하고 나머지는 온 순서대로 기다린다', async () => {
    const log: string[] = []
    const [first, second, third, fourth] = ['first', 'second', 'third', 'fourth'].map((name) => createTask(name, log))
    const queue = createTaskQueue(2)
    const results = [first, second, third, fourth].map((task) => queue(task!.run))
    await Bun.sleep(0)
    expect(log).toEqual(['first', 'second'])

    second!.finish()
    await results[1]
    await Bun.sleep(0)
    expect(log).toEqual(['first', 'second', 'third'])

    first!.finish()
    third!.finish()
    fourth!.finish()
    expect(await Promise.all(results)).toEqual(['first', 'second', 'third', 'fourth'])
})

test('실패한 일도 자리를 비운다', async () => {
    const log: string[] = []
    const broken = createTask('broken', log)
    const next = createTask('next', log)
    const queue = createTaskQueue(1)
    const failure = queue(broken.run)
    const result = queue(next.run)
    broken.fail()
    next.finish()

    expect(failure).rejects.toThrow('broken')
    expect(await result).toBe('next')
})
