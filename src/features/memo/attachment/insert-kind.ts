import {
    Bookmark,
    CirclePlay,
    Database,
    FilePlus,
    Image,
    Link2,
    type LucideIcon,
    Mic,
    Paperclip,
    Pencil,
    ScanLine,
    Sparkles,
    Users,
    WandSparkles,
} from 'lucide-react'

export type InsertKind =
    | 'image'
    | 'file'
    | 'drawing'
    | 'scan'
    | 'recording'
    | 'ai'
    | 'aiBlock'
    | 'meeting'
    | 'bookmark'
    | 'articleQuote'
    | 'database'
    | 'button'
    | 'childPage'

export type InsertCommand = { id: InsertKind; Icon: LucideIcon; keywords: readonly string[] }

/** What has to be chosen or made before it can stand in the text. */
export const INSERT_COMMANDS: readonly InsertCommand[] = [
    { id: 'ai', Icon: WandSparkles, keywords: ['ai', '인공지능', '써줘', '번역', '요약', 'write', 'translate', 'summarize', '翻訳', '要約'] },
    { id: 'childPage', Icon: FilePlus, keywords: ['하위메모', '하위페이지', '새메모', 'page', 'subpage', 'memo', '下位のメモ'] },
    { id: 'image', Icon: Image, keywords: ['사진', '그림', '영상', 'image', 'photo', 'picture', 'video', '写真', '動画'] },
    { id: 'file', Icon: Paperclip, keywords: ['파일', '첨부', 'file', 'attachment', 'pdf', 'ファイル'] },
    { id: 'drawing', Icon: Pencil, keywords: ['그리기', '손그림', 'drawing', 'sketch', '手書き'] },
    { id: 'scan', Icon: ScanLine, keywords: ['스캔', '문서스캔', '카메라', 'scan', 'camera', 'document', 'スキャン'] },
    { id: 'recording', Icon: Mic, keywords: ['녹음', '소리', '마이크', 'record', 'audio', 'voice', '録音'] },
    { id: 'meeting', Icon: Users, keywords: ['회의록', '회의', '미팅', 'meeting', 'minutes', '議事録', '会議'] },
    { id: 'aiBlock', Icon: Sparkles, keywords: ['ai블록', '자동', 'aiblock', 'prompt', 'AIブロック'] },
    { id: 'database', Icon: Database, keywords: ['데이터베이스', 'database', 'linkedview', 'データベース'] },
    { id: 'button', Icon: CirclePlay, keywords: ['버튼', 'button', 'ボタン'] },
    {
        id: 'articleQuote',
        Icon: Bookmark,
        keywords: [
            '내북마크',
            '북마크인용',
            '인용',
            '기사',
            'trend',
            'mybookmarks',
            'quotebookmark',
            'article',
            'マイブックマーク',
            'ブックマークから引用',
            '記事',
        ],
    },
    { id: 'bookmark', Icon: Link2, keywords: ['북마크', 'bookmark', 'webpage', 'ブックマーク'] },
]
