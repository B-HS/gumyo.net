import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import * as Y from 'yjs'
import type { Transcript } from '@entities/memo/file/file.schema'
import type { MemoStore } from '@entities/memo/sync/memo-store'
import type { RecorderNews } from '@features/memo/audio/recorder'
import { addSound } from '@features/memo/audio/sound-blocks'

const joinSounds = mock(async (contents: readonly Blob[]) => ({
    content: new Blob([(await Promise.all(contents.map((content) => content.text()))).join('+')], { type: 'audio/mp4' }),
    extension: '.m4a',
    lastStartMs: contents.length > 1 ? 5000 : 0,
}))
mock.module('@features/memo/audio/join-sounds', () => ({ joinSounds }))
const written: [string, Transcript][] = []
const { fileApi } = await import('@entities/memo/file/file.api')
const { createRecorder } = await import('@features/memo/audio/recorder')

const former = { read: fileApi.readTranscript, write: fileApi.writeTranscript, media: navigator.mediaDevices, recorder: globalThis.MediaRecorder }

class FakeRecorder extends EventTarget {
    static isTypeSupported = (type: string) => type.startsWith('audio/webm')
    state = 'inactive'
    mimeType: string
    constructor(_stream: MediaStream, { mimeType = '' }: MediaRecorderOptions = {}) {
        super()
        this.mimeType = mimeType
    }
    start() {
        this.state = 'recording'
    }
    pause() {
        this.state = 'paused'
    }
    resume() {
        this.state = 'recording'
    }
    stop() {
        this.state = 'inactive'
        this.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob(['새 녹음']) }))
        this.dispatchEvent(new Event('stop'))
    }
}

class FakeRecognition extends EventTarget {
    static last: FakeRecognition | null = null
    start() {
        FakeRecognition.last = this
    }
    abort() {}
    hear(transcript: string, isFinal: boolean) {
        this.dispatchEvent(Object.assign(new Event('result'), { resultIndex: 0, results: [Object.assign([{ transcript }], { isFinal })] }))
    }
}

const setUp = () => {
    const document = new Y.Doc()
    const body = document.getXmlFragment('body')
    const files: File[] = []
    const news: RecorderNews[] = []
    const unsubscribe = mock()
    const track = Object.assign(new EventTarget(), { stop: mock() })
    Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: { getUserMedia: async () => ({ getTracks: () => [track], getAudioTracks: () => [track] }) },
    })
    const store = {
        bodies: { getBody: () => ({ document }), subscribe: () => unsubscribe },
        files: { readContent: async () => new Blob(['앞 소리']), waitForArrival: async () => true },
        addFiles: async (_pageId: string, [file]: readonly File[]) => {
            files.push(file!)
            return [{ id: `file-${files.length}` }]
        },
    } as unknown as MemoStore
    const recorder = createRecorder({ store, onNews: (kind) => news.push(kind), onTranscript: () => undefined })
    return { body, files, news, recorder, track, unsubscribe }
}
const listSounds = (body: Y.XmlFragment) =>
    body.toArray().flatMap((child) => (child instanceof Y.XmlElement && child.nodeName === 'audio' ? [child.getAttribute('fileId')] : []))

beforeEach(() => {
    localStorage.clear()
    written.length = 0
    Object.assign(globalThis, { MediaRecorder: FakeRecorder })
    Object.assign(window, { SpeechRecognition: FakeRecognition })
    fileApi.readTranscript = async () => [{ startMs: 0, endMs: 900, text: '앞에서 한 말' }]
    fileApi.writeTranscript = (async (id: string, transcript: Transcript) => void written.push([id, transcript])) as never
})
afterEach(() => {
    fileApi.readTranscript = former.read
    fileApi.writeTranscript = former.write
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: former.media })
    Object.assign(globalThis, { MediaRecorder: former.recorder })
    Reflect.deleteProperty(window, 'SpeechRecognition')
})

test('녹음을 마치면 글에 있던 자리에 파일을 넣고, 받아쓴 글은 파일이 닿은 뒤에 보낸다', async () => {
    const { body, files, news, recorder, track, unsubscribe } = setUp()
    addSound(body, 'new', '녹음')
    expect(await recorder.start({ pageId: 'p', blockFileId: 'new', name: '회의', earlier: null })).toBe(true)
    expect(await recorder.start({ pageId: 'p', blockFileId: 'other', name: '둘째', earlier: null })).toBe(false)
    recorder.listen({ language: 'ko-KR', isLocal: false })
    FakeRecognition.last?.hear('안녕', false)
    expect(recorder.getRecording()?.hearing).toBe('안녕')
    FakeRecognition.last?.hear('안녕하세요', true)
    FakeRecognition.last?.hear('시작할게요', false)
    recorder.pause()
    expect(recorder.getRecording()?.heard.map(({ text }) => text)).toEqual(['안녕하세요', '시작할게요'])
    recorder.resume()
    await recorder.finish()

    expect(listSounds(body)).toEqual(['file-1'])
    expect(files.map(({ name, type }) => [name, type])).toEqual([['회의.m4a', 'audio/mp4']])
    expect(news).toEqual(['saved'])
    await Bun.sleep(0)
    expect(written.map(([id, transcript]) => [id, transcript.map(({ text }) => text)])).toEqual([['file-1', ['안녕하세요', '시작할게요']]])
    expect(recorder.getRecording()).toBeNull()
    expect([track.stop.mock.calls.length, unsubscribe.mock.calls.length]).toEqual([1, 1])
})

test('이어 녹음하면 앞의 소리와 한 파일이 되고, 받아쓴 글의 시각도 이어진다', async () => {
    const { body, files, recorder } = setUp()
    addSound(body, 'old', '회의')
    await recorder.start({ pageId: 'p', blockFileId: 'old', name: '회의', earlier: { fileId: 'old', durationMs: 5000 } })
    recorder.listen({ language: 'ko-KR', isLocal: false })
    FakeRecognition.last?.hear('이어서', true)
    await recorder.finish()

    expect(await files[0]?.text()).toBe('앞 소리+새 녹음')
    expect(listSounds(body)).toEqual(['file-1'])
    await Bun.sleep(0)
    const [first, second] = written[0]?.[1] ?? []
    expect([first?.text, second?.text]).toEqual(['앞에서 한 말', '이어서'])
    expect(second?.startMs).toBeGreaterThanOrEqual(5000)
})

test('앞의 소리와 이을 수 없으면 앞의 것은 두고 새 녹음을 메모 끝에 넣는다', async () => {
    const { body, news, recorder } = setUp()
    addSound(body, 'old', '회의')
    joinSounds.mockImplementationOnce(async () => {
        throw new Error('형식이 다르다')
    })
    await recorder.start({ pageId: 'p', blockFileId: 'old', name: '회의', earlier: { fileId: 'old', durationMs: 5000 } })
    await recorder.finish()
    expect(listSounds(body)).toEqual(['old', 'file-1'])
    expect(news).toEqual(['apart'])
})

test('파일을 다시 묶지 못하면 브라우저가 만든 그대로 넣는다', async () => {
    const { body, files, news, recorder } = setUp()
    addSound(body, 'new', '녹음')
    joinSounds.mockImplementationOnce(async () => {
        throw new Error('읽지 못한다')
    })
    await recorder.start({ pageId: 'p', blockFileId: 'new', name: '녹음', earlier: null })
    await recorder.finish()
    expect([files[0]?.name, files[0]?.type]).toEqual(['녹음.webm', 'audio/webm'])
    expect(news).toEqual(['saved'])
})

test('녹음을 버리면 새로 넣은 자리는 지우고, 이어 녹음하던 소리는 그대로 둔다', async () => {
    const { body, files, recorder } = setUp()
    addSound(body, 'old', '회의')
    addSound(body, 'new', '녹음')
    await recorder.start({ pageId: 'p', blockFileId: 'new', name: '녹음', earlier: null })
    await recorder.discard()
    await recorder.start({ pageId: 'p', blockFileId: 'old', name: '회의', earlier: { fileId: 'old', durationMs: 5000 } })
    await recorder.discard()
    expect([listSounds(body), files]).toEqual([['old'], []])
})
