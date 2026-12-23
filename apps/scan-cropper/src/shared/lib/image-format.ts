export type ImageFormat =
    | 'jpeg'
    | 'png'
    | 'webp'
    | 'avif'
    | 'heic'
    | 'tiff'
    | 'gif'
    | 'bmp'
    | 'ico'
    | 'svg'
    | 'svgz'
    | 'jxl'
    | 'jp2'
    | 'tga'
    | 'pnm'
    | 'qoi'
    | 'hdr'
    | 'other'
    | 'unknown'

const FORMAT_BY_EXTENSION: Record<string, ImageFormat> = {
    jpg: 'jpeg',
    jpeg: 'jpeg',
    jpe: 'jpeg',
    jfif: 'jpeg',
    pjpeg: 'jpeg',
    pjp: 'jpeg',
    png: 'png',
    apng: 'png',
    webp: 'webp',
    avif: 'avif',
    heic: 'heic',
    heif: 'heic',
    heics: 'heic',
    heifs: 'heic',
    hif: 'heic',
    tif: 'tiff',
    tiff: 'tiff',
    gif: 'gif',
    bmp: 'bmp',
    dib: 'bmp',
    ico: 'ico',
    cur: 'ico',
    svg: 'svg',
    svgz: 'svgz',
    jxl: 'jxl',
    jp2: 'jp2',
    j2k: 'jp2',
    jpf: 'jp2',
    jpx: 'jp2',
    jpm: 'jp2',
    mj2: 'jp2',
    tga: 'tga',
    icb: 'tga',
    vda: 'tga',
    vst: 'tga',
    ppm: 'pnm',
    pgm: 'pnm',
    pbm: 'pnm',
    pnm: 'pnm',
    pam: 'pnm',
    qoi: 'qoi',
    hdr: 'hdr',
    rgbe: 'hdr',
}

const FORMAT_BY_MIME: Record<string, ImageFormat> = {
    'image/jpeg': 'jpeg',
    'image/jpg': 'jpeg',
    'image/pjpeg': 'jpeg',
    'image/png': 'png',
    'image/apng': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/heic': 'heic',
    'image/heif': 'heic',
    'image/heic-sequence': 'heic',
    'image/heif-sequence': 'heic',
    'image/tiff': 'tiff',
    'image/x-tiff': 'tiff',
    'image/gif': 'gif',
    'image/bmp': 'bmp',
    'image/x-bmp': 'bmp',
    'image/x-ms-bmp': 'bmp',
    'image/x-icon': 'ico',
    'image/vnd.microsoft.icon': 'ico',
    'image/cur': 'ico',
    'image/svg+xml': 'svg',
    'image/jxl': 'jxl',
    'image/jp2': 'jp2',
    'image/jpx': 'jp2',
    'image/jpm': 'jp2',
    'image/x-tga': 'tga',
    'image/tga': 'tga',
    'image/x-portable-pixmap': 'pnm',
    'image/x-portable-graymap': 'pnm',
    'image/x-portable-bitmap': 'pnm',
    'image/x-portable-anymap': 'pnm',
    'image/x-pnm': 'pnm',
    'image/qoi': 'qoi',
    'image/vnd.radiance': 'hdr',
    'image/hdr': 'hdr',
}

export const IMAGE_FORMATS_LABEL = 'JPG · PNG · WEBP · AVIF · HEIC · TIFF · SVG · TGA · PNM · QOI · HDR · JXL · JP2'

export const IMAGE_FILE_ACCEPT = [
    'image/*',
    '.jpg',
    '.jpeg',
    '.jpe',
    '.jfif',
    '.pjpeg',
    '.pjp',
    '.png',
    '.apng',
    '.webp',
    '.avif',
    '.heic',
    '.heif',
    '.heics',
    '.heifs',
    '.hif',
    '.tif',
    '.tiff',
    '.gif',
    '.bmp',
    '.dib',
    '.ico',
    '.cur',
    '.svg',
    '.svgz',
    '.jxl',
    '.jp2',
    '.j2k',
    '.jpf',
    '.jpx',
    '.jpm',
    '.mj2',
    '.tga',
    '.icb',
    '.vda',
    '.vst',
    '.ppm',
    '.pgm',
    '.pbm',
    '.pnm',
    '.pam',
    '.qoi',
    '.hdr',
    '.rgbe',
].join(',')

export const detectImageFormat = (file: Pick<File, 'name' | 'type'>): ImageFormat => {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
    const byExtension = FORMAT_BY_EXTENSION[extension]
    const byMime = FORMAT_BY_MIME[file.type]

    if (byExtension === 'svgz') {
        return 'svgz'
    }

    if (byMime === 'svg' || byExtension === 'svg') {
        return 'svg'
    }

    if (byMime) {
        return byMime
    }

    if (byExtension) {
        return byExtension
    }

    return file.type.startsWith('image/') ? 'other' : 'unknown'
}

export const isSupportedImageFormat = (format: ImageFormat) => format !== 'unknown'
