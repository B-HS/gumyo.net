import {
    ADTS,
    type AudioCodec,
    AudioSampleSink,
    AudioSampleSource,
    BlobSource,
    BufferTarget,
    EncodedAudioPacketSource,
    EncodedPacketSink,
    FLAC,
    Input,
    type InputAudioTrack,
    MATROSKA,
    MP3,
    MP4,
    Mp4OutputFormat,
    OGG,
    Output,
    type OutputFormat,
    QTFF,
    WAVE,
    WEBM,
    WebMOutputFormat,
} from 'mediabunny'
import { ApiError } from '@shared/api/api-error'

/** `lastStartMs` is where the last recording begins. */
export type JoinedSound = { content: Blob; extension: string; lastStartMs: number }

type Part = { track: InputAudioTrack; codec: AudioCodec; config: AudioDecoderConfig; duration: number }

type Source = AudioSampleSource | EncodedAudioPacketSource

const FORMATS = [MP4, QTFF, WEBM, MATROSKA, MP3, OGG, WAVE, ADTS, FLAC]
const RECORDED_CODECS: readonly AudioCodec[] = ['aac', 'opus']
const BITRATE = 96_000
const MS_PER_SECOND = 1000
const MP4_FORMAT = { create: (): OutputFormat => new Mp4OutputFormat({ fastStart: 'in-memory' }), type: 'audio/mp4', extension: '.m4a' }
const WEBM_FORMAT = { create: (): OutputFormat => new WebMOutputFormat(), type: 'audio/webm', extension: '.webm' }

const toBytes = (description: AllowSharedBufferSource | undefined) => {
    if (description === undefined) return ''
    const bytes = ArrayBuffer.isView(description)
        ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
        : new Uint8Array(description)
    return bytes.join()
}

const isAlike = (part: Part, other: Part) =>
    part.codec === other.codec &&
    part.config.codec === other.config.codec &&
    part.config.sampleRate === other.config.sampleRate &&
    part.config.numberOfChannels === other.config.numberOfChannels &&
    toBytes(part.config.description) === toBytes(other.config.description)

const openPart = async (input: Input): Promise<Part> => {
    const track = await input.getPrimaryAudioTrack()
    const [codec, config] = track === null ? [null, null] : [await track.getCodec(), await track.getDecoderConfig()]
    if (track === null || codec === null || config === null) throw new ApiError('INVALID_RESPONSE')
    return { track, codec, config, duration: await track.computeDuration() }
}

/** Puts recordings behind each other into one file, which also knows how long it is. Those of the same kind are not encoded again. */
export const joinSounds = async (contents: readonly Blob[]): Promise<JoinedSound> => {
    const inputs = contents.map((content) => new Input({ source: new BlobSource(content), formats: FORMATS }))
    try {
        const parts: Part[] = []
        for (const input of inputs) parts.push(await openPart(input))
        const last = parts.at(-1)
        if (last === undefined) throw new ApiError('INVALID_RESPONSE')

        const canCopy = RECORDED_CODECS.includes(last.codec) && parts.every((part) => isAlike(part, last))
        const codec = RECORDED_CODECS.includes(last.codec) ? last.codec : 'aac'
        const format = codec === 'aac' ? MP4_FORMAT : WEBM_FORMAT
        const { sampleRate, numberOfChannels } = last.config
        const source: Source = canCopy
            ? new EncodedAudioPacketSource(codec)
            : new AudioSampleSource({ codec, bitrate: BITRATE, transform: { sampleRate, numberOfChannels } })
        const target = new BufferTarget()
        const output = new Output({ format: format.create(), target })
        output.addAudioTrack(source)
        await output.start()

        const place = { seconds: 0 }
        for (const { track, config, duration } of parts) {
            if (source instanceof EncodedAudioPacketSource)
                for await (const packet of new EncodedPacketSink(track).packets())
                    await source.add(packet.clone({ timestamp: packet.timestamp + place.seconds }), { decoderConfig: config })
            else
                for await (const sample of new AudioSampleSink(track).samples()) {
                    sample.setTimestamp(sample.timestamp + place.seconds)
                    await source.add(sample)
                    sample.close()
                }
            place.seconds += duration
        }
        await output.finalize()
        if (target.buffer === null) throw new ApiError('INVALID_RESPONSE')
        return {
            content: new Blob([target.buffer], { type: format.type }),
            extension: format.extension,
            lastStartMs: Math.round((place.seconds - last.duration) * MS_PER_SECOND),
        }
    } finally {
        inputs.forEach((input) => input.dispose())
    }
}
