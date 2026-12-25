export const HOME_FEATURES = [
    { id: 'drag-and-drop', title: '드래그 & 드롭', description: '일정을 자유롭게 이동하고 기간을 조절하세요.' },
    { id: 'caldav', title: 'CalDAV 지원', description: 'Apple Calendar, Thunderbird 등과 완벽 동기화.' },
    { id: 'ics', title: 'ICS 내보내기', description: '구독 URL 하나로 어디서든 캘린더를 확인하세요.' },
] as const

export const ABOUT_DETAILS = [
    {
        id: 'caldav',
        title: 'CalDAV 동기화',
        description:
            'Apple Calendar, Thunderbird, GNOME Calendar 등 CalDAV를 지원하는 모든 앱에서 BCalendar의 일정을 조회하고 수정할 수 있습니다. 양방향 동기화를 지원하며, Sync 프로토콜로 변경사항만 효율적으로 전송합니다.',
    },
    {
        id: 'ics',
        title: 'ICS 구독',
        description:
            '고유한 ICS URL을 생성하여 Google Calendar 등 읽기 전용 구독을 지원합니다. URL 하나만 공유하면 누구든 캘린더를 구독할 수 있습니다.',
    },
    {
        id: 'interface',
        title: '직관적인 인터페이스',
        description:
            'macOS Calendar에서 영감을 받은 깔끔한 UI. 드래그로 일정을 이동하고, 양쪽 끝을 잡아 기간을 조절하세요. 그룹별 색상으로 일정을 구분하고, 한 눈에 파악할 수 있습니다.',
    },
] as const
