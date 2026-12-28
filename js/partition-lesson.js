const release = ['Google · LiteRT 12월 릴리스', 'https://developers.google.com/edge/litert/releases/litert_dec'];
const qnn = 'https://docs.qualcomm.com/bundle/publicresource/topics/80-63442-10/op_package_gen_example.html';

export const partitions = {
  id: 'cpu-npu', title: 'CPU와 NPU 사이의 왕복',
  sum: 'CPU가 더 일해도 빨라지는 이유를 실험하고 LiteRT와 QNN의 해법을 비교해요.',
  steps: [
    { short: '분산', title: 'CPU가 두 번 일해요. 어디에 끼어 있을까요?', widget: 'crossings',
      body: [
        '위쪽은 모델 한가운데서 두 번 **CPU 폴백**이 생겨요. 아래쪽은 CPU가 입력을 다듬고 마지막에 결과를 정리해요. 파란 칸 수는 같은데 어느 쪽이 먼저 끝날까요?',
        '여기서 분산은 연산 그래프 곳곳에 CPU 구간이 끼어 있다는 뜻이에요. CPU 스레드가 여러 코어에 배정되는 문제와 구분해요.',
        '두 그림은 계산량을 같게 둔 **서로 다른 경로**예요. 앞 연산의 결과를 기다리는 연산은 마음대로 맨 앞으로 옮길 수 없어요.',
      ] },
    { short: 'DRAM', title: '메모리를 공유해도 왜 기다릴까요?', widget: 'handoff',
      body: [
        'CPU와 NPU는 계산을 하고, **DRAM은 데이터를 보관**해요. 둘이 같은 DRAM을 써도 NPU 안의 빠른 작업 공간인 SRAM을 CPU가 바로 읽을 수 있다고 가정할 수는 없어요.',
        '그림에서는 NPU가 중간 결과인 텐서를 DRAM에 써요. CPU가 다른 형식을 요구하면 배치 변환이나 INT8 → FP32 역양자화가 추가돼요. 돌아갈 때는 다시 양자화할 수도 있어요.',
        '**공유 버퍼**를 선택해 보세요. 양쪽이 같은 형식을 읽으면 별도 복사를 줄일 수 있어요. 비동기 실행 중에도 쓰기가 끝났다는 신호인 펜스가 오기 전에 그 결과를 읽으면 안 돼요.',
      ], sources: [['LiteRT · 버퍼 공유와 NPU 실행', 'https://developers.google.com/edge/litert/next/npu']] },
    { short: '배치', title: '작은 연산도 NPU로 보낼까요?', widget: 'mapping',
      body: [
        '양쪽 CPU 연산 사이에 작은 연산 X가 있어요. X는 CPU에서 0.30 ms, NPU에서 0.05 ms가 걸린다고 해 볼게요. **경계 한 번의 비용**을 바꿔 보세요.',
        'X를 CPU에 두면 0.25 ms를 더 계산하지만 두 번의 전환을 아껴요. 이처럼 의존성을 지키며 실행할 장치와 구간을 정하는 일이 **그래프 분할**이에요.',
        '먼저 미지원 연산을 같은 결과를 내는 지원 연산으로 바꿔 보세요. 연속 계산을 한 커널로 합치거나 양자화 형식과 스케일을 맞춰 변환을 줄일 수도 있어요. 바꾼 뒤에는 정확도를 비교해요.',
      ] },
    { short: 'LiteRT', title: '합쳐도 되는 두 구간을 찾아요', widget: 'acyclic',
      body: [
        '**Acyclic Partitioning**은 NPU 구간을 합칠 때 실행 순서가 꼬이지 않는지 확인해요. 화살표는 앞의 결과가 뒤에서 필요하다는 뜻이에요.',
        'LiteRT는 의존 순서에 따라 연산을 층으로 나누고(topological epoch layering), 각 구간을 하나의 점으로 본 그래프에서 후보를 합쳐 봐요(quotient-DAG contraction).',
        '**CPU 결과가 필요한 경우**를 눌러 보세요. A와 B를 한 호출로 묶으면 그 호출이 끝나야 CPU가 시작하고, CPU가 끝나야 같은 호출이 끝나요. 이런 후보는 분리해 둬요.',
        '2026년 12월 공개된 컴파일러 옵션은 <code>--partition_strategy=acyclic</code>이에요. 그림은 병합 판단 원리를 단순화했어요.',
      ], sources: [release] },
    { short: '실측', title: '구간을 21개 줄이면 얼마나 빨라질까요?', widget: 'encoder',
      body: [
        'Google이 MediaTek **MT6993**에서 측정한 **Gemma 4 E2B 오디오 인코더** 결과예요. NPU 구간 36개가 15개로 줄고, 인코더 한 번의 지연시간은 20.11 ms 짧아졌어요.',
        '구간 수와 시간의 감소율이 달라요. 각 경계의 텐서 크기와 계산량이 다르고, 합쳐도 남는 일이 있기 때문이에요. 구간 수만으로 DRAM 복사 횟수를 알 수도 없어요.',
        '약 42%는 **인코더 단독** 지연시간의 감소율이에요. 앱 전체, 다른 칩, 전력 소모에 같은 수치를 적용할 수는 없어요.',
      ], sources: [release] },
    { short: 'QNN', title: 'NPU에 새 연산을 가르칠 수도 있나요?', widget: 'opPackage',
      body: [
        'LiteRT 예제에서는 이미 가능한 연산의 경계를 바꿨어요. 이번에는 Qualcomm **QNN Custom Op Package**로 미지원 연산 X 자체를 Hexagon의 HTP 백엔드에 구현하는 경우예요.',
        '생성기는 XML에서 코드 뼈대를 만들어요. **CPU 구현만** 넣었을 때와 **HTP 구현**까지 연결했을 때를 비교해 보세요. CPU 경로는 폴백이 가능한 런타임을 가정해요.',
        'HTP 커널에서는 텐서 배치와 양자화 조건을 맞추고 실행 중 힙 할당을 피해요. 대상 칩용 빌드와 패키지 등록, 모델의 연산 매핑까지 필요해요. LiteRT에서 자동으로 연결되지는 않아요.',
        '실기기에서 기준 출력과 오차를 비교하고 실행 기록에서 X의 배치를 확인해요. 같은 입력과 온도에서 **전체 지연시간과 추론당 에너지**를 재야 이득을 판단할 수 있어요.',
      ], detail: {
        title: 'SDK에서 직접 구현할 때',
        html: `<p>QAIRT 2.53 문서의 HTP 예제에서 출발해요. SDK 도구를 설정한 Linux 환경에서 이 명령은 예제의 뼈대만 만들어요.</p>
          <pre>qnn-op-package-generator \\
  -p "$QNN_SDK_ROOT/examples/QNN/OpPackageGenerator/ExampleOpPackageHtp.xml" \\
  -o ./example-htp</pre>
          <p>예제의 Conv2D를 살펴보세요. 기존 HTP API는 <code>Conv2DImpl</code>에서 계산하고 <code>Conv2DCostFunc</code>에서 비용을 추정해요. 새 QHPI 구현 예시는 별도로 제공돼요.</p>
          <p>X로 확장할 때는 XML과 커널의 입력 타입·차원·배치를 맞춰요. 실행 중 동적 메모리를 할당하면 CPU 요청이 생겨 지연시간이 불규칙해질 수 있어요.</p>
          <p>빌드한 패키지 경로와 인터페이스 제공 함수 이름을 사용해 백엔드에 등록해요. 등록 성공 후에도 변환 결과의 패키지 이름과 연산 이름, 실제 HTP 실행 기록을 각각 확인하세요.</p>`
      }, sources: [['Qualcomm · HTP 패키지 생성과 구현', qnn],
        ['Qualcomm · 백엔드 등록 API', 'https://docs.qualcomm.com/nav/home/function_QnnBackend_8h_1a95dd59ad0b59872f3649f7c363c23441.html?product=924033590759186372']],
      quiz: { q: 'A → CPU → B 순서가 필수라면 어떻게 왕복을 줄일까요?', a: ['A와 B부터 한 호출로 강제 병합해요', '가운데 연산을 HTP에서 실행할 수 있는지 검토해요'], ok: 1,
        why: '가운데 연산의 결과가 B에 필요해요. 지원 연산으로 바꾸거나 HTP 구현을 검증하면 순서를 지키며 한 구간으로 묶을 가능성이 생겨요.' } },
  ],
};
