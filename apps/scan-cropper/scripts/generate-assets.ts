import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const root = process.cwd()
const publicDir = join(root, 'public')
const iconsDir = join(publicDir, 'icons')
const ogDir = join(publicDir, 'og')

const regularIcon = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'>
    <rect width='512' height='512' fill='#1b1916'/>
    <path d='M136 104h-32v32M376 104h32v32M136 408h-32v-32M376 408h32v-32' fill='none' stroke='#f8f6f0' stroke-width='18' stroke-linecap='square'/>
    <rect x='176' y='176' width='160' height='160' fill='none' stroke='#e4572e' stroke-width='16'/>
    <circle cx='360' cy='176' r='10' fill='#e4572e'/>
</svg>`

const maskableIcon = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'>
    <rect width='512' height='512' fill='#1b1916'/>
    <path d='M160 128h-32v32M352 128h32v32M160 384h-32v-32M352 384h32v-32' fill='none' stroke='#f8f6f0' stroke-width='18' stroke-linecap='square'/>
    <rect x='192' y='192' width='128' height='128' fill='none' stroke='#e4572e' stroke-width='16'/>
    <circle cx='336' cy='176' r='10' fill='#e4572e'/>
</svg>`

const ogImage = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='630' viewBox='0 0 1200 630'>
    <rect width='1200' height='630' fill='#f4f2ec'/>
    <rect x='0.5' y='0.5' width='1199' height='629' fill='none' stroke='#d6d0c4'/>
    <g fill='#1b1916' font-family='Helvetica Neue, Arial, sans-serif'>
        <text x='80' y='112' font-size='18' letter-spacing='4' fill='#6c675e'>PHOTO SCANNER &amp; CROPPER</text>
        <text x='80' y='238' font-size='68' font-weight='600' letter-spacing='-2'>Turn a photo into</text>
        <text x='80' y='316' font-size='68' font-weight='600' letter-spacing='-2'>a flat scan.</text>
        <text x='80' y='388' font-size='22' fill='#6c675e'>Four-point perspective · PNG / JPG · 100% in-browser</text>
        <text x='80' y='548' font-size='18' fill='#6c675e'>Hyunseok Byun · photo.hyns.dev</text>
    </g>
    <rect x='80' y='470' width='120' height='4' fill='#e4572e'/>
    <g transform='translate(820 118) rotate(-8)'>
        <rect width='280' height='380' fill='#fbfaf7' stroke='#d6d0c4'/>
        <rect x='30' y='30' width='88' height='6' fill='#e4572e'/>
        <rect x='30' y='62' width='190' height='4' fill='#d6d0c4'/>
        <rect x='30' y='78' width='156' height='4' fill='#d6d0c4'/>
        <rect x='30' y='110' width='214' height='4' fill='#e7e2d7'/>
        <rect x='30' y='126' width='200' height='4' fill='#e7e2d7'/>
        <rect x='30' y='142' width='218' height='4' fill='#e7e2d7'/>
        <rect x='30' y='158' width='174' height='4' fill='#e7e2d7'/>
        <rect x='30' y='190' width='204' height='4' fill='#e7e2d7'/>
        <rect x='30' y='206' width='220' height='4' fill='#e7e2d7'/>
        <rect x='30' y='222' width='186' height='4' fill='#e7e2d7'/>
        <rect x='30' y='254' width='216' height='4' fill='#e7e2d7'/>
        <rect x='30' y='270' width='160' height='4' fill='#e7e2d7'/>
        <rect x='30' y='286' width='198' height='4' fill='#e7e2d7'/>
        <rect x='30' y='318' width='176' height='4' fill='#e7e2d7'/>
        <rect x='30' y='334' width='120' height='4' fill='#e7e2d7'/>
        <g fill='none' stroke='#e4572e' stroke-width='5'>
            <path d='M-14 14h30M-14 14v30'/>
            <path d='M294 14h-30M294 14v30'/>
            <path d='M-14 366h30M-14 366v-30'/>
            <path d='M294 366h-30M294 366v-30'/>
        </g>
    </g>
</svg>`

await mkdir(iconsDir, { recursive: true })
await mkdir(ogDir, { recursive: true })

await sharp(Buffer.from(regularIcon)).resize(192, 192).png().toFile(join(iconsDir, 'icon-192.png'))
await sharp(Buffer.from(regularIcon)).resize(512, 512).png().toFile(join(iconsDir, 'icon-512.png'))
await sharp(Buffer.from(regularIcon)).resize(180, 180).png().toFile(join(publicDir, 'apple-touch-icon.png'))
await sharp(Buffer.from(maskableIcon)).resize(512, 512).png().toFile(join(iconsDir, 'icon-maskable-512.png'))
await sharp(Buffer.from(ogImage)).png().toFile(join(ogDir, 'photo-scanner-og.png'))
await writeFile(join(root, 'src/app/icon.svg'), `${regularIcon}\n`)

console.log('Generated PWA icons and the Open Graph image.')
