# README에 reference를 다시 넣지 말 것

## 무엇을 지적했나

- README를 R-BMS·raw-viewer처럼 심플하게 만들라고 했는데, reference/attribution 섹션이 남아 있었고 "참고" 항목에 참조 구현과 라이브러리 라이선스를 다시 나열했다.
- 사용자는 "reference는 기재하지 마, 왜 자꾸 처넣는 거야, 다 빼"라고 명확히 말했다.

## 왜 틀렸나

- 사용자는 이전에도 footer의 reference 링크를 제거하라고 했다. README에서까지 같은 내용을 반복한 것은 요청을 반영하지 않은 것이다.
- README는 사용자가 보여 주는 대표 문서다. 내부 구현의 provenance를 README에 남기는 것은 사용자의 문서 스타일과 맞지 않았다.
- "심플하게"는 기능을 많이 나열하라는 뜻이 아니라, centered header·screenshot·Features·Development 정도로 짧게 유지하라는 뜻이었다.

## 어떻게 고치나

- README는 centered icon/title/tagline, app/source 링크, screenshot, Features, Formats, Development만 남긴다.
- reference·third-party attribution·license 문구를 넣지 않는다.
- 내부 provenance가 필요하면 `docs/memory/`에만 남기고 README에는 노출하지 않는다.
- 포맷 목록은 README의 Formats 표에, 구현 세부는 `docs/memory/image-decoding.md`에 둔다.

## 언제 적용하나

- 사용자가 README를 "심플하게", "R-BMS/raw-viewer처럼", "reference 빼줘"라고 할 때.
- README를 새로 쓰거나 기능 목록을 갱신할 때 reference/attribution 섹션을 습관적으로 추가하지 않는다.
