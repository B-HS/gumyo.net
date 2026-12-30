import type { RgbaImage } from '@shared/lib/document-scan/rgba-image.type'

const RED_WEIGHT = 0.299
const GREEN_WEIGHT = 0.587
const BLUE_WEIGHT = 0.114
const CHANNEL_COUNT = 4
const OPAQUE_ALPHA = 255
const BLACK = 0
const WHITE = 255
const SHARPEN_AMOUNT = 1.5
const BLUR_AMOUNT = 0.5
const SHARPEN_SIGMA = 3
const SHARPEN_RADIUS = 9
const ADAPTIVE_SIGMA = 3.5
const ADAPTIVE_RADIUS = 10
const ADAPTIVE_CONSTANT = 15

type GaussianKernel = {
    weights: Float32Array
    radius: number
}

const createGaussianKernel = (sigma: number, radius: number): GaussianKernel => {
    const weights = new Float32Array(radius * 2 + 1)
    const denominator = 2 * sigma * sigma
    let total = 0

    for (let index = 0; index < weights.length; index += 1) {
        const offset = index - radius
        const weight = Math.exp(-(offset * offset) / denominator)
        weights[index] = weight
        total += weight
    }

    for (let index = 0; index < weights.length; index += 1) {
        weights[index] = (weights[index] ?? 0) / total
    }

    return { weights, radius }
}

const SHARPEN_KERNEL = createGaussianKernel(SHARPEN_SIGMA, SHARPEN_RADIUS)
const ADAPTIVE_KERNEL = createGaussianKernel(ADAPTIVE_SIGMA, ADAPTIVE_RADIUS)

const extractLuminance = (image: RgbaImage) => {
    const luminance = new Float32Array(image.width * image.height)
    const { data } = image

    for (let index = 0; index < luminance.length; index += 1) {
        const offset = index * CHANNEL_COUNT
        const value = (data[offset] ?? 0) * RED_WEIGHT + (data[offset + 1] ?? 0) * GREEN_WEIGHT + (data[offset + 2] ?? 0) * BLUE_WEIGHT
        const opacity = (data[offset + 3] ?? 0) / OPAQUE_ALPHA
        luminance[index] = value * opacity + WHITE * (1 - opacity)
    }

    return luminance
}

const blur = (source: Float32Array, width: number, height: number, kernel: GaussianKernel) => {
    const horizontal = new Float32Array(source.length)
    const result = new Float32Array(source.length)
    const { weights, radius } = kernel
    const lastX = width - 1
    const lastY = height - 1

    for (let y = 0; y < height; y += 1) {
        const rowOffset = y * width

        for (let x = 0; x < width; x += 1) {
            let total = 0

            if (x >= radius && x <= lastX - radius) {
                for (let offset = -radius; offset <= radius; offset += 1) {
                    total += (source[rowOffset + x + offset] ?? 0) * (weights[offset + radius] ?? 0)
                }
            } else {
                for (let offset = -radius; offset <= radius; offset += 1) {
                    const sampleX = x + offset < 0 ? 0 : x + offset > lastX ? lastX : x + offset
                    total += (source[rowOffset + sampleX] ?? 0) * (weights[offset + radius] ?? 0)
                }
            }

            horizontal[rowOffset + x] = total
        }
    }

    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            let total = 0

            if (y >= radius && y <= lastY - radius) {
                for (let offset = -radius; offset <= radius; offset += 1) {
                    total += (horizontal[(y + offset) * width + x] ?? 0) * (weights[offset + radius] ?? 0)
                }
            } else {
                for (let offset = -radius; offset <= radius; offset += 1) {
                    const sampleY = y + offset < 0 ? 0 : y + offset > lastY ? lastY : y + offset
                    total += (horizontal[sampleY * width + x] ?? 0) * (weights[offset + radius] ?? 0)
                }
            }

            result[y * width + x] = total
        }
    }

    return result
}

const toImage = (values: Float32Array, width: number, height: number): RgbaImage => {
    const data = new Uint8ClampedArray(width * height * CHANNEL_COUNT)

    for (let index = 0; index < values.length; index += 1) {
        const offset = index * CHANNEL_COUNT
        const value = values[index] ?? 0
        data[offset] = value
        data[offset + 1] = value
        data[offset + 2] = value
        data[offset + 3] = OPAQUE_ALPHA
    }

    return { width, height, data }
}

const clampChannel = (value: number) => (value < BLACK ? BLACK : value > WHITE ? WHITE : value)

export const toGrayscale = (image: RgbaImage): RgbaImage => toImage(extractLuminance(image), image.width, image.height)

export const toBlackAndWhite = (image: RgbaImage): RgbaImage => {
    const { width, height } = image
    const luminance = extractLuminance(image)
    const blurred = blur(luminance, width, height, SHARPEN_KERNEL)
    const sharpened = new Float32Array(luminance.length)

    for (let index = 0; index < sharpened.length; index += 1) {
        sharpened[index] = clampChannel((luminance[index] ?? 0) * SHARPEN_AMOUNT - (blurred[index] ?? 0) * BLUR_AMOUNT)
    }

    const adaptiveThreshold = blur(sharpened, width, height, ADAPTIVE_KERNEL)
    const binary = new Float32Array(sharpened.length)

    for (let index = 0; index < binary.length; index += 1) {
        binary[index] = (sharpened[index] ?? 0) > (adaptiveThreshold[index] ?? 0) - ADAPTIVE_CONSTANT ? WHITE : BLACK
    }

    return toImage(binary, width, height)
}
