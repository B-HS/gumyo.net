import { describe, expect, test } from 'bun:test'
import { File, FileArchive, FileCode, FileText, Image, Music, Video } from 'lucide-react'
import { getFileExtension, getFileIcon } from '@shared/storage/lib/file-icon'

describe('getFileExtension', () => {
    test('마지막 점 뒤를 소문자로 돌려준다', () => {
        expect(getFileExtension('photo.JPG')).toBe('jpg')
        expect(getFileExtension('backup.tar.gz')).toBe('gz')
    })

    test('점이 없거나 이름의 맨 앞이나 맨 뒤에만 있으면 확장자가 없다', () => {
        expect(['Makefile', 'zip', '.gitignore', 'notes.', ''].map(getFileExtension)).toEqual([null, null, null, null, null])
    })
})

describe('getFileIcon', () => {
    test('확장자로 고른다', () => {
        ;['photo.jpg', 'image.png', 'anim.gif', 'photo.webp', 'icon.svg', 'photo.PNG'].forEach((name) => expect(getFileIcon(name)).toBe(Image))
        ;['doc.pdf', 'doc.hwp', 'doc.hwpx'].forEach((name) => expect(getFileIcon(name)).toBe(FileText))
        ;['code.ts', 'data.json'].forEach((name) => expect(getFileIcon(name)).toBe(FileCode))
        expect(getFileIcon('archive.zip')).toBe(FileArchive)
        expect(getFileIcon('clip.mp4')).toBe(Video)
        expect(getFileIcon('song.mp3')).toBe(Music)
    })

    test('표에 없는 확장자는 hub 의 종류로 고른다', () => {
        expect(getFileIcon('photo.heic', 'image')).toBe(Image)
        expect(getFileIcon('photo.avif', 'image')).toBe(Image)
        ;['table.csv', 'table.xlsx', 'slides.pptx'].forEach((name) => expect(getFileIcon(name, 'document')).toBe(FileText))
        expect(getFileIcon('data.json', 'document')).toBe(FileCode)
    })

    test('알 수 없거나 확장자가 없으면 기본 그림이다', () => {
        ;['unknown.xyz', 'Makefile', 'zip', 'a.constructor'].forEach((name) => expect(getFileIcon(name)).toBe(File))
        expect(getFileIcon('unknown.xyz', 'other')).toBe(File)
    })
})
