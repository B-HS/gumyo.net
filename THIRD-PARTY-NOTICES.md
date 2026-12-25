# 외부 코드 고지

이 레포에 고쳐서 넣은 외부 코드의 출처와 라이선스다. 글꼴의 라이선스는 `assets` 의 글꼴 파일 옆에 있다.

## shadcn/ui

출처: https://github.com/shadcn-ui/ui

아래 파일은 shadcn/ui 의 컴포넌트를 바탕으로 고쳤다.

- `src/shared/mail/ui/context-menu-sub.tsx`
- `src/shared/mail/ui/dropdown-menu-sub.tsx`
- `src/shared/mail/ui/resizable.tsx`
- `src/features/mail/ai-messages/ai-message-scroller.tsx` (클래스 일부)

```text
MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## heic2any

출처: https://github.com/alexcorvi/heic2any (0.0.4)

`photo.hyns.dev` 가 HEIC 사진을 열 때 브라우저에서 불러온다. npm 패키지를 고치지 않고 쓴다. 코드는 `src/shared/scan-cropper/lib/decode-heic.ts` 에서 부른다.

라이선스는 MIT 이고 저작권 표시는 아래와 같다. 허가 조건의 전문은 위 shadcn/ui 의 MIT License 와 같다.

```text
MIT License

Copyright (c) 2020 Alex Corvi
```

패키지의 배포 파일에는 Yahoo Inc. 의 코드도 들어 있다. 파일에 적힌 표시는 MIT License, Copyright 2017 Yahoo Inc. 다.

### libheif

출처: https://github.com/strukturag/libheif

heic2any 의 배포 파일 안에 JavaScript 로 바꾼 libheif 가 들어 있다. libheif 라이브러리의 라이선스는 GNU Lesser General Public License(LGPL) 3 이다. 전문은 https://github.com/strukturag/libheif/blob/master/COPYING 에 있다.

- 이 레포는 libheif 를 고치지 않았다. 따로 빌드하지 않고 heic2any 가 배포한 파일을 그대로 쓴다.
- heic2any 패키지의 LICENSE 에는 MIT 만 있고, 들어 있는 libheif 의 버전과 라이선스는 적혀 있지 않다.
