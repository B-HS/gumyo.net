import { expect, test } from 'bun:test'
import {
    BlobSource,
    BufferTarget,
    EncodedAudioPacketSource,
    EncodedPacket,
    EncodedPacketSink,
    Input,
    Output,
    WEBM,
    WebMOutputFormat,
} from 'mediabunny'
import { joinSounds } from '@features/memo/audio/join-sounds'

const PACKET_SECONDS = 0.02

/** A sound as a browser records it, whose packets can be told apart by their bytes. */
const createSound = async (packets: readonly number[]) => {
    const target = new BufferTarget()
    const output = new Output({ format: new WebMOutputFormat(), target })
    const source = new EncodedAudioPacketSource('opus')
    output.addAudioTrack(source)
    await output.start()
    for (const [index, byte] of packets.entries())
        await source.add(new EncodedPacket(new Uint8Array([0xfc, byte]), 'key', index * PACKET_SECONDS, PACKET_SECONDS), {
            decoderConfig: { codec: 'opus', sampleRate: 48_000, numberOfChannels: 1 },
        })
    await output.finalize()
    return new Blob([target.buffer!], { type: 'audio/webm' })
}

test('같은 형식의 녹음은 다시 인코딩하지 않고 차례로 이어 붙인다', async () => {
    const { content, extension, lastStartMs } = await joinSounds([await createSound([1, 2, 3]), await createSound([4, 5])])
    expect([content.type, extension, lastStartMs]).toEqual(['audio/webm', '.webm', 60])

    const input = new Input({ source: new BlobSource(content), formats: [WEBM] })
    const track = await input.getPrimaryAudioTrack()
    const packets = await Array.fromAsync(new EncodedPacketSink(track!).packets())
    expect(packets.map(({ data }) => data[1])).toEqual([1, 2, 3, 4, 5])
    expect(packets.map(({ timestamp }) => Math.round(timestamp * 1000))).toEqual([0, 20, 40, 60, 80])
    expect(await input.computeDuration()).toBeCloseTo(0.1, 2)
})

test('소리가 아닌 파일은 이어 붙이지 못한다고 알린다', async () => {
    expect(joinSounds([new Blob(['글'])])).rejects.toThrow()
})
