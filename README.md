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

## 고치는 방법

빌드 과정이 없습니다. 파일을 고쳐서 `main` 브랜치에 push하면 사이트가 바뀝니다.

| 바꾸고 싶은 것 | 파일 |
| --- | --- |
| 강의 글, 장면 대본, 퀴즈 | `js/lessons.js` |
| 장면에 놓이는 부품과 길 | `js/worlds.js` |
| 직접 만지는 실험 | `js/widgets.js` |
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
