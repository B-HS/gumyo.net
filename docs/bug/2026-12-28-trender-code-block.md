# trender 본문의 코드가 코드 상자로 제대로 나오지 않는다

기록일: 2026-12-28. 상태: 해결.

## 증상

운영의 기사 24개를 열어 보았다.

1. 2026-05 와 06 에 저장된 기사(Qiita, HuggingFace)는 문장 속 코드가 낱말마다 상자가 된다. 문장, 목록, 제목, 표가 조각난다.
2. 거의 모든 상자의 머리가 TEXT 이고 코드에 색이 없다.
3. 상자 위에 "Copy CodeCopiedUse a different Browser" 나 "js" 같은 문단이 남는다.
4. KakaoTech 의 YAML 하나가 상자가 아니라 문단으로 나온다.

![고치기 전과 고친 뒤](./images/2026-12-28-trender-code-block.png)

렌더러의 출력을 옮겨 그린 그림이다. 화면 캡처가 아니다.

## 원인

1. 옛 앱보다 먼저 쓰던 추출기가 문장 속 코드까지 모두 속성 없는 `pre` 로 저장했다. 저장된 값을 직접 보지는 못했고, 화면의 구조로 알아냈다. 코드로 시작하는 문장 앞에만 빈 `p` 가 있다.
2. `markdown-code-block.tsx` 는 `code` 의 `language-*` 클래스만 읽는다. 다른 사이트는 언어를 여러 자리에 적는다.
3. 원문의 복사 버튼과 언어 이름이 글로 남았다.
4. 원문이 `pre` 를 쓰지 않고 `p` 와 `br` 로 적었다.

## 해결

- `rehype-restore-inline-code.ts`: 본문에 `code` 가 하나도 없고 모든 `pre` 에 속성이 없을 때만 옛 본문으로 본다. 한 줄짜리 `pre` 를 문장 속 코드로 되돌리고 끊긴 문장을 잇는다. 여러 줄이거나, 마침표나 쌍점 뒤에 따로 선 한 줄은 상자로 남긴다.
- `rehype-normalize-code.ts`: 언어를 `code`, `pre`, 상자를 감싼 요소의 클래스와 속성에서 읽는다. 파일 이름은 상자의 머리로 옮기고, 버튼의 글자와 언어 이름은 지운다.
- 둘 다 클래스가 남아 있어야 하므로 정화하기 전에 돈다. 저장된 글은 고치지 않는다.

| 원문 | 언어가 있는 자리 |
| --- | --- |
| Qiita | 바깥 `div.code-frame` 의 `data-lang`, 파일 이름은 `div.code-lang` |
| Hatena | `pre` 의 `lang-*` 와 `data-lang` |
| GitHub | 바깥 `div` 의 `highlight-source-*`, mermaid 는 `pre` 의 `lang` |
| Rouge(Jekyll) | 바깥 `div` 의 `language-*` |
| MDN | `pre` 의 `brush: js` |
| Zenn | 없다. 파일 이름이 있으면 확장자로 안다 |

## 남은 것

- 옛 본문과 Zenn 의 상자는 언어를 알 수 없어 TEXT 로 남는다. 내용을 보고 짐작하지 않는다.
- MarkTechPost 는 어떤 코드에나 `language-php` 를 붙여 머리가 PHP 로 나온다.
- `p` 와 `br` 로 적은 코드(4번)는 글과 구분할 수 없어 그대로 둔다.
- 옛 본문의 문장은 글자를 보고 잇는다. 마침표 없이 끝난 문장 뒤의 한 줄 명령은 문장에 붙을 수 있다.
