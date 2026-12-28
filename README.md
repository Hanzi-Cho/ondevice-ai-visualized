# 온디바이스 AI 들여다보기

휴대폰 속 AI가 움직이는 과정을 모션으로 배우는 강의입니다. 데이터가 카메라, 메모리, CPU, GPU, NPU 사이를 오가는 모습을 한 장면씩 따라갑니다.

바로 보기: https://hanzi-cho.github.io/ondevice-ai-visualized/

## 1부. 온디바이스 AI의 기본 구조

1. 온디바이스 AI란?
2. 신경망 속으로
3. 학습과 추론
4. CPU, GPU, NPU
5. 네 가지 예산
6. 추론 한 번의 일생
7. [CPU와 NPU 사이의 왕복](https://hanzi-cho.github.io/ondevice-ai-visualized/#/cpu-npu/1)

### 7강 실험

- [분산과 배치](https://hanzi-cho.github.io/ondevice-ai-visualized/#/cpu-npu/3)에서 경계 비용을 0.125 ms로 두면 두 실행 시간이 같아집니다. 직렬 실행을 가정하며 각 전환 비용은 한 번만 더합니다.
- [LiteRT 병합](https://hanzi-cho.github.io/ondevice-ai-visualized/#/cpu-npu/4)에서 CPU 의존성을 추가해 같은 구간을 묶을 수 없는 이유를 확인합니다. 다음 단계에 나오는 수치는 [Google 12월 릴리스](https://developers.google.com/edge/litert/releases/litert_dec)의 MT6993 오디오 인코더 단독 측정값입니다.
- [QNN 패키지](https://hanzi-cho.github.io/ondevice-ai-visualized/#/cpu-npu/6)에서 CPU와 HTP 구현을 비교합니다. [Qualcomm QAIRT 예제](https://docs.qualcomm.com/bundle/publicresource/topics/80-63442-10/op_package_gen_example.html)를 바탕으로 만든 설명용 모션입니다. 브라우저에서 SDK를 실행하지 않습니다.

## 고치는 방법

[강의 구현 가이드 · 실험값 유지, 경계 비용 예측과 화면 검사](docs/implementation-guide.md)

빌드 과정이 없습니다. 파일을 고쳐서 `main` 브랜치에 push하면 사이트가 바뀝니다.

| 바꾸고 싶은 것 | 파일 |
| --- | --- |
| 강의 글, 장면 대본, 퀴즈 | `js/lessons.js` |
| 장면에 놓이는 부품과 길 | `js/worlds.js` |
| 직접 만지는 실험 | `js/widgets.js` |
| 7강 대본과 모션 | `js/partition-lesson.js`, `js/partition-motion.js`, `css/partition.css` |
| 장면을 그리고 움직이는 엔진 | `js/iso.js` |
| 색과 배치 | `css/style.css` |

장면 대본은 사건의 목록입니다.

```js
script: [
  { go: ['cam', 'npu'], tok: 'image', say: '사진이 이동해요.' },   // 이동
  { work: 'npu', say: 'NPU가 계산해요.', set: { npu: '고양이!' } }, // 계산하고 이름표 붙이기
]
```

`#/강의/단계/장면` 주소로 특정 장면을 바로 열 수 있습니다. 예: `#/life-of-an-inference/6/9`

## 내 PC에서 미리 보기 (Windows, 설치 없음)

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

## 숫자에 대해

실험에 나오는 속도와 전력은 따로 적혀 있지 않으면 설명을 위한 가정값입니다. YOLOX 측정값은 [Qualcomm AI Hub Models](https://github.com/qualcomm/ai-hub-models) v0.68의 공개 자료(Samsung Galaxy S24, TFLite)에서 가져왔습니다. Qualcomm, Samsung과 관련이 없는 개인 학습 프로젝트입니다.
