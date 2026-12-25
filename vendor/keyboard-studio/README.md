# KiCad 원본

`src/entities/keyboard-studio` 의 `pcb/footprint-data.ts` 와 `sch/symbol-data.ts` 를 만드는 원본이다. 만들어진 두 파일은 손으로 고치지 않는다.

```sh
bun scripts/keyboard-studio/build-footprints.ts
bun scripts/keyboard-studio/build-symbols.ts
```

두 명령은 이 폴더만 읽는다. 원본을 새로 받을 때만 KiCad 가 설치된 컴퓨터에서 `bun scripts/keyboard-studio/copy-kicad-sources.ts` 를 먼저 실행한다. 설치된 KiCad 의 버전에 따라 결과가 달라지므로 CI 에서는 실행하지 않는다.

## 출처와 라이선스

| 파일 | 출처 | 라이선스 |
| --- | --- | --- |
| `footprints/Button_Switch_Keyboard.pretty/` 의 8개 | [KiCad 공식 풋프린트](https://gitlab.com/kicad/libraries/kicad-footprints) | CC-BY-SA 4.0 과 KiCad 의 예외 |
| `footprints/Rotary_Encoder.pretty/` 의 1개 | KiCad 공식 풋프린트 | 위와 같음 |
| `footprints/Diode_THT.pretty/` 의 1개 | KiCad 공식 풋프린트와 이름이 같다. 그림이 빠져 있다 | 위와 같음 |
| `symbols/` 의 2개 | [KiCad 공식 심볼](https://gitlab.com/kicad/libraries/kicad-symbols) 의 `Switch:SW_Push`, `Device:D` | 위와 같음 |
| `footprints/Switch_Keyboard_Cherry_MX.pretty/` 의 1개 | [perigoso/keyswitch-kicad-library](https://github.com/perigoso/keyswitch-kicad-library). 핫스왑 소켓 패드로 바뀌어 있다 | MIT 와 CC-BY-SA 4.0 |
| `footprints/Mounting_Keyboard_Stabilizer.pretty/` 의 1개 | perigoso/keyswitch-kicad-library | MIT 와 CC-BY-SA 4.0 |
| `3dmodels/mx_switch.step` | 출처 미확인 | 미확인 |

- KiCad 라이브러리의 조건은 [공식 안내](https://www.kicad.org/libraries/license/)에 있다. 라이브러리로 만든 설계 파일에는 CC-BY-SA 의 조건이 붙지 않는다. 라이브러리의 파일을 모아 다시 배포할 때는 같은 라이선스를 쓰고 출처를 남긴다. 이 폴더가 그 경우다.
- perigoso 의 저장소는 두 라이선스를 함께 적었고 파일마다 나누지 않았다.
- CC-BY-SA 4.0 전문: <https://creativecommons.org/licenses/by-sa/4.0/legalcode>

## 만들 때 바꾸는 것

- 3D 모델 블록을 빼고, 스위치와 다이오드에는 새 경로를 넣는다.
- 기판 형식(KiCad 8)과 회로도 형식(KiCad 9)보다 새로운 표시를 뺀다.
- 핫스왑 스위치는 1.00u 하나에서 키 외곽선만 바꿔 모든 크기를 만든다.
- 납땜 스위치는 가운데 구멍을 원점으로 옮기고 스태빌라이저 구멍을 뺀다. 구멍은 따로 놓는 스태빌라이저가 만든다.
- 엔코더는 축을 원점으로 옮긴다.
