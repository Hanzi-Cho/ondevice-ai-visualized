# 한 프레임의 비용을 설명하는 실험 만들기

[5강 예산 맞추기](https://hanzi-cho.github.io/ondevice-ai-visualized/#/four-budgets/5)에서 네 칸이 모두 통과했다. **다음을 눌렀는데 6 ms가 480 ms로 바뀌었다면, 무엇이 달라졌을까?**

[검토 기준 196c095](https://github.com/Hanzi-Cho/ondevice-ai-visualized/commit/196c0957715dc5b021eaa191a886e8bd91a6c122)의 7강 40단계 중 이 장면부터 다듬는다. 아래에 현재 동작과 구현 제안을 나눴다. 수치는 별도로 출처를 밝힌 경우 외에는 수업용 가정값이다.

## 1. 실험한 조건을 정리 장면으로 넘긴다

[대본](../js/lessons.js)의 5강 5·6단계는 같은 `budget` 위젯을 쓴다. [장면 전환](../js/main.js) 때 [위젯](../js/widgets.js)을 다시 만들면서 기본 선택도 돌아온다. 아래 두 행 모두 계산 자체는 맞다.

| 동작 | 모델 · 정밀도 · 요청 장치 | 지연 | 크기 | 전력 | 정확도 | 통과 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 5단계에서 맞춤 | 중간 · INT8 · NPU | 6 ms | 25 MB | 0.18 W | 80점 | 4/4 |
| 현재 다음을 누른 직후 | 큰 모델 · FP32 · CPU | 480 ms | 360 MB | 4 W | 85점 | 1/4 |

- `main.js`에서 같은 강의의 실험 입력 `{m, p, u}`를 탭 메모리에 둔다. `budget(host, …)`을 만들 때 복원하고 값이 바뀔 때 갱신한다. 기존 두 번째 인자 `scene`은 유지한다.
- 수치와 통과 여부는 `solve(m, p, u)`에서 다시 얻는다. 입력만 보관하면 조건과 결과가 엇갈리지 않는다. `fb`가 참일 때는 요청 장치와 실행 장치를 각각 표시한다.
- **확인** · 5 → 6 → 5에서 위 첫 행을 유지한다. 새 탭에서 6단계 링크로 처음 들어오면 기본값임을 표시한다. 초기화하면 두 번째 행으로 돌아간다.

## 2. 움직이기 전에 한 번 묻고, 같은 장면에서 답을 바꿔 본다

[OS Visualized의 I/O 요청](https://os-visualized.vercel.app/#/io-request/1)처럼 하나의 대상을 끝까지 따라가고, [Basic의 스테이징 실험](https://basic-visualized.vercel.app/#/git/staging/3)처럼 먼저 결과를 예측하게 한다. [디버깅 체크리스트](https://insid2embedded.com/mcu-debugging-checklist-guide/)에서 빌릴 부분은 증상마다 관측 순서를 정하는 방식이다.

[7강 배치](https://hanzi-cho.github.io/ondevice-ai-visualized/#/cpu-npu/3)에는 비교 모션과 슬라이더가 이미 있다. 다음 순서로 해설을 붙인다.

1. **예측** · “X를 NPU로 보내면 계산이 0.25 ms 줄어듭니다. 한 번 건널 때 0.20 ms가 들면 어느 경로가 빠를까요?” 답을 고르기 전에 결과 자막만 가린다.
2. **관측** · 같은 X를 강조한다. 위 경로에서 추가로 건너는 두 구간이 재생될 때 각각 0.20 ms를 더한다. 전환 비용을 양 끝에서 중복 집계하지 않는다.
3. **재시도** · 위 경로를 골랐다면 “계산에서 0.25 ms를 아꼈어요. 추가 전환 두 번은 얼마일까요?”라고 묻는다. 0.120 ms로 바꿔 처음 고른 경로가 실제로 이기는지 확인한다.
4. **현장 질문** · 실제 기기에서는 실행 장치, 분할 위치, 복사·동기화 구간, 프레임 전체 지연을 같은 입력으로 대조한다. 경계 하나가 항상 메모리 복사 한 번을 뜻하지는 않는다.

[모션 코드](../js/partition-motion.js)의 `plan`이 계산한 구간과 합계를 그림과 해설이 함께 쓰게 한다. 계산은 정수 µs로 유지한다. 전환당 비용을 `c`라 두면 위는 `850 + 4c`, 아래는 `1100 + 2c`다. 이 직렬 모형에서만 `c = 125 µs`가 동점이다.

### 화면 검사 예제

Playwright의 `page`에서 7강 3단계를 연 뒤 `await checkMapping(page)`를 실행한다. 슬라이더의 단위는 µs, 화면은 ms다. 검사한 뒤 원래 위치로 돌린다.

~~~js
async function checkMapping(page) {
  const cost = page.locator('.motion .sl input')
  await cost.waitFor()
  const original = await cost.inputValue()
  const setCost = value => cost.evaluate((el, v) => {
    el.value = String(v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
  try {
    for (const [us, upper, lower, verdict] of [
      [120, '1.33', '1.34', '위 경로가 0.01 ms'],
      [125, '1.35', '1.35', '두 배치의 시간이 같아요'],
      [130, '1.37', '1.36', '아래 경로가 0.01 ms']
    ]) {
      await setCost(us)
      const labels = await page.locator('.motion svg text').allTextContents()
      const caption = await page.locator('.motion-caption p').innerText()
      if (!labels.some(t => t.includes('4회') && t.includes(upper + ' ms')) ||
          !labels.some(t => t.includes('2회') && t.includes(lower + ' ms')) ||
          !caption.includes(verdict)) {
        throw new Error(us + ' µs에서 경로 시간 또는 해설 불일치')
      }
    }
  } finally {
    await setCost(original)
  }
}
~~~

[Google의 LiteRT 공개 결과](https://developers.google.com/edge/litert/releases/litert_dec)는 별도 사례다. MT6993에서 Gemma 4 E2B 오디오 인코더 단독 실행이 36 → 15구간, 48.43 → 28.32 ms였다. 이 차이를 전환당 고정 비용으로 환산하거나 앱 전체의 개선율로 쓰지 않는다.

## 3. 그림과 문장이 같은 사실을 말하는지 확인한다

| 위치 | 구현 제안 | 확인 질문 |
| --- | --- | --- |
| [2강 분류](https://hanzi-cho.github.io/ondevice-ai-visualized/#/inside-a-network/1) | `js/lessons.js`에서 이름별 점수를 내는 두 장면의 `in: 'boxed'`를 점수 강조로 바꾼다. 위치 좌표를 출력하는 장면에만 검출 상자를 쓴다. | 고양이라는 답만으로 사진 속 위치를 알 수 있는가? [분류](https://ai.google.dev/edge/mediapipe/solutions/vision/image_classifier) · [검출](https://ai.google.dev/edge/mediapipe/solutions/vision/object_detector) |
| [6강 시간표](https://hanzi-cho.github.io/ondevice-ai-visualized/#/life-of-an-inference/7) | 마지막 `quiz.why`에서 구간별로 실제 줄일 수 있는 시간을 비교한다. 직렬 16 ms에서 추론 5 → 4는 15 ms, 전처리 3 → 1은 14 ms다. | 더 짧은 구간을 고쳐도 더 많이 아낄 수 있는가? 겹쳐 실행될 때는 전체 시간을 다시 측정한다. |
| [5강 정리](https://hanzi-cho.github.io/ondevice-ai-visualized/#/four-budgets/6) | `main.js`의 기존 `done`은 ‘다 봤어요’ 이력으로 둔다. 정답 이력은 퀴즈 응답 시에만 별도 기록하고 오답에는 다시 만질 조작을 연결한다. | 마지막 링크를 처음 열었을 때 풀이 수는 0인가? 정답을 두 번 골라도 한 문제만 집계되는가? |

## 4. 공유 버퍼 장면에서 ‘언제 읽어도 될까’를 묻는다

[DMA 입문 글](https://insid2embedded.com/dma-basics-note/)은 전송 설정, 실제 이동, 완료 확인을 나눠 보여 준다. 이 순서를 [7강 DRAM 실험](https://hanzi-cho.github.io/ondevice-ai-visualized/#/cpu-npu/2)에 적용한다. MCU의 전송 방식과 모바일 NPU의 내부 구현이 같다고 가정하지 않는다.

- [대본](../js/partition-lesson.js)의 ‘공유 버퍼 · 비동기’ 경로에서 **쓰기 중**에 멈춘다. “두 장치가 같은 버퍼를 봅니다. CPU가 지금 할 수 있는 일은 무엇일까요?”
- [모션](../js/partition-motion.js)의 기존 재생 위치로 ‘독립 작업’과 ‘결과 읽기’를 구분한다. 이 수업의 비동기 예시에서는 독립 작업이 가능하고, 해당 결과는 완료를 확인한 뒤에 읽는다.
- **확인** · 읽기 허용 뒤에 쓰기 중으로 되감으면 읽기 강조도 사라져야 한다. 복사·변환 경로로 바꿔도 완료 신호와 형식 변환이 구별되는지 본다. [LiteRT NPU 실행 참고](https://developers.google.com/edge/litert/next/npu)
