'use client'

import type { FC } from 'react'
import { saveSiteSettingsAction } from '@entities/site-settings/site-settings.action'
import { fetchAdminSiteSettings } from '@entities/site-settings/site-settings.client'
import { SITE_LINK_LIMIT } from '@entities/site-settings/site-link.schema'
import { SiteSettingsForm, type SiteSettingsFormLabels, type SiteSettingsFormProps } from '@features/site-settings-form/site-settings-form.client'

export type BlogSettingsFormProps = Pick<SiteSettingsFormProps, 'initial'>

const LABELS = {
    eyebrow: 'SETTINGS',
    title: '사이트 설정',
    saveBar: {
        dirty: '저장 안 된 변경',
        saving: '저장 중',
        saved: '저장됨',
        failed: '저장 실패',
        conflict: '저장 충돌',
        invalid: '입력 확인 필요',
        reset: '되돌리기',
        save: '저장',
        resetTitle: '변경 되돌리기',
        resetDescription: '마지막으로 저장한 내용으로 돌아갑니다. 저장하지 않은 변경은 되살릴 수 없습니다.',
        resetConfirm: '되돌리기',
        resetCancel: '취소',
    },
    leave: {
        title: '저장하지 않은 변경',
        description: '이 화면을 떠나면 저장하지 않은 변경이 사라집니다. 떠난 뒤에는 되살릴 수 없습니다.',
        confirm: '나가기',
        cancel: '계속 편집',
    },
    conflict: {
        title: '다른 곳에서 바뀌었습니다',
        description:
            '다른 탭이나 기기에서 먼저 저장했습니다. 지금 입력한 내용은 그대로 남아 있습니다. 최신 내용을 불러오면 지금 입력은 사라지고, 내 내용으로 덮어쓰면 다른 곳에서 바꾼 내용이 사라집니다.',
        reload: '최신 내용 불러오기',
        overwrite: '내 내용으로 덮어쓰기',
    },
    saved: '사이트 설정을 저장했습니다',
    saveFailed: '저장하지 못했습니다. 입력한 내용은 그대로 남아 있으니 잠시 뒤 다시 시도해 주세요.',
    saveFailedByCode: {
        VALIDATION_ERROR: '서버가 입력을 받지 않았습니다. 프로필과 링크의 이름 · 주소를 확인해 주세요.',
        UNAUTHORIZED: '로그인이 풀렸습니다. 입력한 내용을 따로 복사해 두고 다시 로그인해 주세요.',
        FORBIDDEN: '사이트 설정을 바꿀 권한이 없습니다.',
        NETWORK: '서버에 연결하지 못했습니다. 입력한 내용은 그대로 남아 있으니 연결을 확인한 뒤 다시 시도해 주세요.',
    },
    reloaded: '최신 내용을 불러왔습니다',
    reloadFailed: '최신 내용을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    profile: {
        eyebrow: 'PROFILE',
        title: '프로필',
        fields: {
            name: {
                label: '이름',
                description: '글 왼쪽 프로필, 로그 상단, 푸터, OG 카드, 검색 정보에 나옵니다.',
                placeholder: 'Hyunseok Byun',
            },
            handle: { label: '핸들', description: '글 왼쪽 프로필과 검색 정보의 별칭입니다.', placeholder: '@B-HS' },
            roleLabel: {
                label: '직함',
                description: '글 왼쪽 프로필, 로그 상단, OG 카드가 같은 값을 씁니다.',
                placeholder: 'Frontend Developer',
            },
            tagline: { label: '한 줄 소개', description: '홈 소개, 글 왼쪽 프로필, OG 카드 위 줄에 나옵니다.', placeholder: '잡식성 개발자' },
            logBio: {
                label: '로그 문구',
                description: '로그 상단 이름 아래 줄입니다. 비우면 그 줄을 그리지 않습니다.',
                placeholder: '비워 둘 수 있습니다',
            },
            location: { label: '위치', description: '로그 상단 정보입니다. 비우면 그 칸을 뺍니다.', placeholder: '비워 둘 수 있습니다' },
        },
        startedOn: {
            label: '시작일',
            description: '로그 상단 정보입니다. 비우면 그 칸을 뺍니다.',
            placeholder: '비어 있음',
            clear: '시작일 비우기',
        },
    },
    about: { eyebrow: 'ABOUT', title: '소개' },
    tools: { eyebrow: 'TOOLS', title: '도구' },
    links: {
        list: '{section} 링크',
        countUnit: '개',
        add: '{section} 링크 추가',
        addText: '추가',
        empty: '링크가 없습니다',
        emptyDescription: '추가를 눌러 새 링크를 만드세요.',
        row: {
            name: '{section} {index}번',
            moveUp: '{row} 위로',
            moveDown: '{row} 아래로',
            icon: '{row} 아이콘',
            label: '{row} 이름',
            labelPlaceholder: '이름',
            href: '{row} 주소',
            hide: '{row} 숨기기',
            show: '{row} 보이기',
            remove: '{row} 삭제',
            removeText: '삭제',
            restore: '{row} 삭제 되돌리기',
            restoreText: '되돌리기',
            removed: '삭제 예정',
        },
    },
    errors: {
        profileEmpty: '값을 입력해 주세요.',
        profileTooLong: '{max}자까지 쓸 수 있습니다.',
        profileControlCharacter: '줄바꿈이나 제어 문자는 쓸 수 없습니다.',
        startedOnInvalid: '올바른 날짜를 고르거나 비워 주세요.',
        linkLabelEmpty: '이름을 입력해 주세요.',
        linkLabelTooLong: '이름은 {max}자까지 쓸 수 있습니다.',
        linkHrefEmpty: '주소를 입력해 주세요.',
        linkHrefTooLong: '주소는 {max}자까지 쓸 수 있습니다.',
        aboutHrefInvalid: 'https:// 또는 mailto: 로 시작하는 주소를 입력해 주세요.',
        toolsHrefInvalid: 'https:// 로 시작하는 주소를 입력해 주세요.',
        sectionFull: `한 구역에는 링크를 ${SITE_LINK_LIMIT.PER_SECTION}개까지 둘 수 있습니다. 몇 개를 삭제해 주세요.`,
    },
} as const satisfies SiteSettingsFormLabels

export const BlogSettingsForm: FC<BlogSettingsFormProps> = ({ initial }) => (
    <div className='flex flex-1 flex-col md:h-[calc(100dvh-var(--sp-dim-header-height))] md:flex-none md:overflow-hidden'>
        <SiteSettingsForm initial={initial} labels={LABELS} onSave={saveSiteSettingsAction} onReload={fetchAdminSiteSettings} />
    </div>
)
