// 강의 내용. 글과 대본만 있어서, 여기만 고치면 강의가 바뀐다.
// script의 사건: go(이동) / work(계산) / say(자막) / set(이름표) / state(상태) / with(동시에)
import { soc, city, scale, net, train } from './worlds.js';
import { partitions } from './partition-lesson.js';

const cloudTrip = [
  { work: 'cam', say: '카메라가 사진을 찍어요.', set: { cam: '사진' } },
  { go: ['cam', 'modem', 'tower', 'server'], tok: 'image', n: 3, say: '사진이 전파를 타고 서버까지 올라가요.' },
  { work: 'server', say: '서버의 큰 모델이 계산해요.', set: { server: '고양이!' } },
  { go: ['server', 'tower', 'modem', 'display'], tok: 'result', label: '고양이', say: '답이 같은 길을 되돌아와요.', state: { display: 'boxed' } },
];
const localTrip = [
  { work: 'cam', say: '카메라가 사진을 찍어요.', set: { cam: '사진' } },
  { go: ['cam', 'npu'], tok: 'image', say: '사진은 휴대폰 밖으로 나가지 않아요.' },
  { work: 'npu', say: '휴대폰 속 AI가 바로 계산해요.', set: { npu: '고양이!' } },
  { go: ['npu', 'display'], tok: 'result', label: '고양이', say: '답이 바로 화면에 떠요.', state: { display: 'boxed' } },
];

export const life = [
  { go: ['cam', 'isp'], tok: 'image', label: '빛 신호', say: '카메라가 빛을 숫자로 바꿔 ISP로 보내요.' },
  { work: 'isp', say: 'ISP가 색과 노이즈를 정리해 사진으로 만들어요.' },
  { go: ['isp', 'dram'], tok: 'image', say: '완성된 사진을 메모리에 내려놓아요.', set: { dram: '사진' } },
  { go: ['dram', 'cpu'], tok: 'image', say: 'CPU가 사진을 가져가요.' },
  { work: 'cpu', say: '모델이 받는 크기와 숫자 모양으로 바꿔요. 이걸 전처리라고 해요.' },
  { go: ['cpu', 'dram'], tok: 'image', label: '입력 텐서', say: '다듬은 입력을 다시 메모리에 놓아요.', set: { dram: '입력 텐서' } },
  { go: ['cpu', 'npu'], tok: 'cmd', label: '시작!', say: 'CPU가 NPU에게 시작하라고 알려요.' },
  { go: ['dram', 'npu'], tok: 'weight', label: '입력 + 가중치', n: 3, say: 'NPU가 입력과 가중치를 끌어와요.' },
  { work: 'npu', say: '층을 하나씩 지나며 곱하고 더해요. 여기가 추론이에요.' },
  { go: ['npu', 'dram'], tok: 'result', label: '점수들', say: '계산 결과를 메모리에 적어요.', set: { dram: '점수들' } },
  { go: ['dram', 'cpu'], tok: 'result', label: '점수들', say: 'CPU가 점수를 읽어요.' },
  { work: 'cpu', say: '겹친 상자를 지우고 하나만 남겨요. 이걸 후처리라고 해요.', set: { cpu: '고양이 상자 1개' } },
  { go: ['cpu', 'gpu'], tok: 'cmd', label: '그려 줘', say: 'CPU가 GPU에게 그림을 부탁해요.' },
  { work: 'gpu', say: 'GPU가 사진 위에 상자를 그려요.' },
  { go: ['gpu', 'display'], tok: 'result', label: '완성 화면', say: '화면에 고양이 상자가 나타나요.', state: { display: 'boxed' } },
];
const cut = (a, b) => life.slice(a, b);
const start = (set, script) => Object.assign([...script], { init: set });

export const lessons = [
  {
    id: 'what-is-it', title: '온디바이스 AI란?', sum: '같은 사진을 서버로 보낼 때와 기기에서 바로 처리할 때를 나란히 봐요.',
    steps: [
      { short: '먼 길', title: '클라우드 AI는 멀리 다녀와요', world: city, focus: ['cam', 'modem', 'tower', 'server', 'display'], script: cloudTrip,
        body: ['우리가 흔히 쓰는 챗봇은 대부분 **클라우드 AI**예요. 계산은 멀리 있는 서버가 하고, 휴대폰은 보내고 받기만 해요.', '사진 한 장이 어디까지 갔다 오는지 따라가 보세요.'] },
      { short: '가까운 길', title: '온디바이스 AI는 안에서 끝나요', world: city, focus: ['cam', 'npu', 'display'], cam: ['phone', 'cam', 'npu', 'display', 'modem'], hide: ['tower', 'server'], script: localTrip,
        body: ['**온디바이스 AI**는 모델을 기기 안에 넣어 두고 거기서 바로 계산해요.', '사진이 밖으로 나가지 않으니 빠르고, 남이 볼 일도 없어요.'] },
      { short: '연결 끊기', title: '인터넷을 끊어 보세요', world: city,
        body: ['아래 버튼으로 연결을 끊고, 두 방식이 각각 어떻게 되는지 보세요.', '창고, 비행기, 지하처럼 연결이 불안한 곳에서 온디바이스 AI가 필요한 이유예요.'],
        variants: [
          { label: '연결됨 · 클라우드', script: cloudTrip },
          { label: '끊김 · 클라우드', off: ['tower', 'server'], script: [cloudTrip[0], { go: ['cam', 'modem'], tok: 'image', say: '사진이 통신 부품까지는 가요.' }, { work: 'modem', say: '기지국이 답하지 않아요. 여기서 멈춰요.', set: { modem: '연결 없음' } }] },
          { label: '끊김 · 온디바이스', off: ['tower', 'server'], script: localTrip },
        ] },
      { short: '크기 차이', title: '대신 자리가 좁아요', world: scale,
        body: ['공짜는 아니에요. 기기는 서버보다 메모리도 전기도 훨씬 적어요.', '그래서 온디바이스 AI의 핵심 질문은 늘 같아요. **어떻게 작게 만들고, 어떻게 아껴 쓸까?** 가장 작은 칩에서 하는 AI는 따로 **TinyML**이라고 불러요.'],
        script: [
          { work: 'server', say: '서버 GPU: 메모리 수십~수백 GB', set: { server: '수십~수백 GB' } },
          { work: 'phone', say: '휴대폰: 메모리 수 GB. 다른 앱과 나눠 써요.', set: { phone: '수 GB' } },
          { work: 'mcu', say: '마이크로컨트롤러: 메모리 수백 KB. 휴대폰의 만분의 1 수준이에요.', set: { mcu: '수백 KB' } },
        ] },
      { short: '정리', title: '정리', world: city, script: [...cloudTrip, ...localTrip].map((e, i) => i === 4 ? { ...e, say: '이번에는 기기 안에서만 처리해요.', set: { ...e.set, server: '' }, state: { display: '' } } : e),
        body: ['클라우드 AI: 크고 똑똑하지만 멀고, 연결이 필요해요.', '온디바이스 AI: 작지만 가깝고, 연결 없이도 돌아요.'],
        quiz: { q: '비행기 모드에서도 되는 것은?', a: ['서버 챗봇에게 질문하기', '기기에 저장된 모델로 사진 속 글자 읽기'], ok: 1, why: '모델과 계산이 모두 기기 안에 있으면 연결이 필요 없어요.' } },
    ],
  },
  {
    id: 'inside-a-network', title: '신경망 속으로', sum: '뉴런 하나를 직접 돌려 보고, 그것이 쌓여 사진을 알아보는 과정을 봐요.',
    steps: [
      { short: '모델이란', title: '모델은 숫자가 지나가는 길이에요', world: net,
        body: ['모델 파일에는 두 가지가 들어 있어요. 어떤 순서로 계산할지 적은 **구조**와, 계산에 쓸 숫자인 **가중치**예요.', '사진이 여러 층을 지나 이름표가 되는 모습을 보세요. 블록을 누르면 설명이 나와요.'],
        script: [
          { go: ['in', 'c1'], tok: 'image', say: '사진이 숫자 묶음으로 들어가요.' }, { work: 'c1', say: '첫 묶음이 계산해요.' },
          { go: ['c1', 'c2'], tok: 'image', label: '특징', say: '결과가 다음 묶음의 입력이 돼요.' }, { work: 'c2', say: '또 계산하고 넘겨요.' },
          { go: ['c2', 'c3', 'c4'], tok: 'image', label: '특징', say: '같은 일을 끝까지 되풀이해요.', with: [{ work: ['c3', 'c4'] }] },
          { go: ['c4', 'out'], tok: 'result', label: '점수', say: '마지막에 이름마다 점수가 매겨져요.' }, { work: 'out', say: '가장 높은 점수가 답이에요.', set: { out: '고양이' }, state: { in: 'boxed' } },
        ] },
      { short: '뉴런', title: '뉴런 하나는 곱하고 더해요', widget: 'neuron',
        body: ['뉴런은 생각보다 단순해요. 들어온 숫자에 **가중치**를 곱하고, 전부 더하고, 음수면 0으로 만들어요.', '슬라이더를 움직여 결과를 바꿔 보세요. 가중치가 크면 그 입력을 중요하게 여긴다는 뜻이에요.'] },
      { short: '텐서', title: '층 사이를 흐르는 것이 텐서예요', world: net,
        body: ['**텐서**는 숫자를 칸칸이 쌓은 상자예요. 층을 지날수록 가로세로는 줄고 겹은 두꺼워져요.', '여기 적힌 크기는 휴대폰용으로 널리 쓰인 MobileNetV2 모델의 실제 크기예요.'],
        script: [
          { work: 'c1', say: '224×224 사진이 112×112칸, 32겹이 돼요.', set: { in: '224×224×3', c1: '112×112×32' } },
          { go: ['c1', 'c2'], tok: 'image', label: '텐서', say: '칸은 줄어요. 28×28칸이 됐어요.', set: { c2: '28×28×32' } },
          { go: ['c2', 'c3'], tok: 'image', label: '텐서', say: '겹은 늘어요. 96겹이에요.', set: { c3: '14×14×96' } },
          { go: ['c3', 'c4'], tok: 'image', label: '텐서', say: '7×7칸에 1280겹. 얇은 사진이 두꺼운 벽돌이 됐어요.', set: { c4: '7×7×1280' } },
          { go: ['c4', 'out'], tok: 'result', label: '점수', say: '끝에는 숫자 1000개만 남아요.', set: { out: '1000' } },
        ] },
      { short: '깊이', title: '깊어질수록 의미를 봐요', world: net,
        body: ['앞쪽 층은 선과 색을 보고, 뒤쪽 층은 그것을 조합해 부분과 의미를 봐요.', '누가 시킨 게 아니라, 학습하다 보니 이렇게 나뉘는 경향이 생겨요. 실제로는 사람이 이름 붙이기 어려운 특징도 많아요.'],
        script: [
          { work: 'c1', say: '앞쪽: 선과 색의 변화', set: { c1: '선, 색' } }, { work: 'c2', say: '선이 모여 무늬와 모서리', set: { c2: '무늬' } },
          { work: 'c3', say: '무늬가 모여 귀, 눈 같은 부분', set: { c3: '귀, 눈' } }, { work: 'c4', say: '부분이 모여 고양이다운 정도', set: { c4: '고양이다움' } },
          { work: 'out', say: '점수로 정리해요.', set: { out: '고양이' }, state: { in: 'boxed' } },
        ] },
      { short: '정리', title: '정리', widget: 'neuron',
        body: ['뉴런: 곱하고, 더하고, 음수는 0으로.', '층: 뉴런을 잔뜩 모은 것. 모델: 층을 순서대로 이은 것.', '결국 **곱하고 더하기**가 어마어마하게 많아요. 온디바이스 AI는 이 일을 싸게 해내는 기술이에요.'],
        quiz: { q: '모델 파일의 용량을 대부분 차지하는 것은?', a: ['가중치 숫자들', '학습에 쓴 사진들'], ok: 0, why: '학습에 쓴 사진은 파일에 들어가지 않아요. 가중치 개수가 곧 모델의 크기예요.' } },
    ],
  },
  {
    id: 'training-vs-inference', title: '학습과 추론', sum: '모델이 태어나는 곳과 일하는 곳이 왜 다른지 봐요.',
    steps: [
      { short: '학습', title: '학습은 틀리고 고치기의 반복이에요', world: train, cam: ['lab', 'data', 'model', 'loss', 'fix'], hide: ['dev', 'din', 'dmodel', 'dout'],
        body: ['모델은 처음에 아무 숫자나 들고 있어서 엉터리로 답해요.', '답을 채점하고, 틀린 만큼 가중치를 고치고, 다시 풀어요. 이 고리를 아주 많이 돌리는 게 **학습**이에요.'],
        script: [
          { go: ['data', 'model'], tok: 'image', say: '사진을 보여줘요.', set: { model: '가중치 0.10' } }, { work: 'model', say: '아직은 거의 찍는 수준이에요.' },
          { go: ['model', 'loss'], tok: 'result', label: '"개"', say: '"개"라고 답했어요.', with: [{ go: ['data', 'loss'], tok: 'answer', label: '정답: 고양이' }], set: { loss: '많이 틀림' } },
          { go: ['loss', 'fix'], tok: 'cmd', label: '틀린 정도', say: '얼마나 틀렸는지 거꾸로 전해요.' }, { work: 'fix', say: '어느 가중치를 얼마나 고칠지 계산해요.' },
          { go: ['fix', 'model'], tok: 'weight', label: '고친 값', say: '가중치를 조금 고쳐요.', set: { model: '가중치 0.23', loss: '' } },
          { go: ['data', 'model'], tok: 'image', n: 3, say: '다른 사진으로 또 풀어요.' },
          { go: ['model', 'loss'], tok: 'result', label: '"고양이"', say: '이번에는 맞혔어요. 이걸 수없이 되풀이해요.', set: { loss: '맞음', model: '가중치 0.31' } },
        ] },
      { short: '굳히기', title: '다 배우면 숫자를 굳혀요', world: train,
        body: ['학습이 끝나면 가중치를 파일로 저장해요. 이제 숫자는 더 바뀌지 않아요.', '이 파일이 앱에 담겨 휴대폰으로 가요. 보통 가는 길에 크기를 줄이는 작업도 거쳐요.'],
        script: [
          { work: 'model', say: '학습이 끝났어요. 가중치를 굳혀요.', set: { model: '굳힘' } },
          { go: ['model', 'dmodel'], tok: 'file', say: '모델 파일이 기기로 이사해요.', ms: 4200, set: { dmodel: '도착' } },
        ] },
      { short: '추론', title: '추론은 한 방향으로만 흘러요', world: train, cam: ['dev', 'din', 'dmodel', 'dout'], hide: ['lab', 'data', 'model', 'loss', 'fix'],
        body: ['완성된 모델에 새 사진을 넣고 답을 얻는 것이 **추론**이에요. 채점도 고치기도 없어요.', '사진이 바뀌어도 가중치는 그대로인 걸 보세요.'],
        script: [
          { go: ['din', 'dmodel'], tok: 'image', label: '새 사진', say: '처음 보는 사진이 들어와요.', set: { dmodel: '가중치 그대로' } }, { work: 'dmodel', say: '앞으로 한 번만 계산해요.' },
          { go: ['dmodel', 'dout'], tok: 'result', label: '고양이', say: '답이 나오면 끝이에요.', state: { dout: 'boxed' } },
        ] },
      { short: '나란히', title: '둘은 하는 곳이 달라요', world: train,
        body: ['학습은 큰 컴퓨터에서 길게, 추론은 손안에서 순식간에 해요.', '학습은 고칠 때 쓰려고 중간 계산을 모두 기억해야 해서 메모리가 많이 들어요. 추론은 지나간 층을 잊어도 돼서 훨씬 가벼워요.', '기기에서 조금씩 더 배우는 방법도 있지만, 아직은 기기에서 추론만 하는 경우가 대부분이에요.'],
        script: [
          { go: ['data', 'model', 'loss', 'fix', 'model'], tok: 'weight', label: '학습 고리', n: 2, ms: 4200, say: '학습은 빙글빙글 돌아요. 추론은 곧장 지나가요.', with: [{ go: ['din', 'dmodel', 'dout'], tok: 'image', label: '추론' }, { work: ['model', 'dmodel'] }] },
        ] },
      { short: '정리', title: '정리', world: train, script: [{ go: ['model', 'dmodel', 'dout'], tok: 'file', ms: 4200, say: '배우는 곳에서 만들어, 일하는 곳으로 보내요.', state: { dout: 'boxed' } }],
        body: ['학습: 가중치를 **바꾸는** 과정. 큰 컴퓨터에서 해요.', '추론: 가중치를 **쓰는** 과정. 온디바이스 AI가 주로 하는 일이에요.'],
        quiz: { q: '휴대폰으로 사진 1000장을 분류했어요. 모델은 더 똑똑해졌을까요?', a: ['네, 1000장을 봤으니까요', '아니요, 가중치가 그대로예요'], ok: 1, why: '추론은 가중치를 읽기만 해요. 똑똑해지려면 따로 학습을 해야 해요.' } },
    ],
  },
  {
    id: 'cpu-gpu-npu', title: 'CPU, GPU, NPU', sum: '칩 안의 세 일꾼이 같은 일을 어떻게 다르게 하는지 봐요.',
    steps: [
      { short: '지도', title: '칩 속은 작은 마을이에요', world: soc,
        body: ['휴대폰의 두뇌는 칩 하나에 여러 일꾼을 모아 놓은 **SoC**예요. 가운데 통로로 서로 이어져 있어요.', '블록을 눌러 누가 누구인지 확인해 보세요. 색은 강의 내내 똑같아요.'],
        script: [
          { work: 'cpu', say: '파랑 CPU: 무엇이든 하는 지휘자' }, { work: 'gpu', say: '분홍 GPU: 같은 일을 묶어서 하는 팀' }, { work: 'npu', say: '노랑 NPU: 신경망 계산만 하는 전문가' },
          { work: 'dram', say: '청록 메모리: 모두가 함께 쓰는 작업대' },
        ] },
      { short: '세 일꾼', title: '불이 켜지는 모양을 비교해요', world: soc, cam: ['cpu', 'gpu', 'npu', 'isp'],
        body: ['불이 켜진 칸이 지금 일하는 계산기예요. 버튼으로 일꾼을 바꿔 보세요.', 'CPU는 똑똑한 계산기 몇 개, GPU는 단순한 계산기 여러 줄, NPU는 곱하고 더하는 것만 아는 계산기가 빽빽하게 들어 있어요. 칸 수는 이해를 돕는 그림이에요.'],
        variants: [
          { label: 'CPU', focus: ['cpu'], script: [{ work: 'cpu', ms: 3600, say: '계산기가 적어요. 대신 어떤 일이든 빠르게 바꿔 가며 해요.' }] },
          { label: 'GPU', focus: ['gpu'], script: [{ work: 'gpu', ms: 3600, say: '한 줄이 같은 일을 동시에 해요.' }] },
          { label: 'NPU', focus: ['npu'], script: [{ work: 'npu', ms: 3600, say: '모두가 한꺼번에 곱하고 더해요.' }] },
        ] },
      { short: '경주', title: '일감에 따라 승자가 달라요', widget: 'race',
        body: ['신경망의 곱셈 덧셈은 NPU가 압도해요. 하지만 "만약 이러면 저렇게"처럼 갈림길이 많은 일은 CPU가 나아요.', '일감을 바꿔 가며 경주를 시켜 보세요.'] },
      { short: '메모리', title: '느린 건 계산이 아니라 배달일 때가 많아요', world: soc, focus: ['npu', 'dram', 'cpu', 'gpu'],
        body: ['일꾼들은 직접 물건을 건네지 않고 **메모리**에 놓았다가 가져가요.', 'NPU가 아무리 빨라도 가중치가 늦게 오면 놀 수밖에 없어요. 그래서 모델을 작게 만들면 계산뿐 아니라 배달도 빨라져요.'],
        script: [
          { go: ['dram', 'npu'], tok: 'weight', n: 5, ms: 4000, say: '가중치를 실어 나르는 데 한참 걸려요.' }, { work: 'npu', ms: 1100, say: '계산은 금방 끝나요.', set: { npu: '기다리는 중' } },
          { go: ['dram', 'npu'], tok: 'weight', n: 5, ms: 4000, say: '다음 층의 가중치를 또 기다려요.', set: { npu: '' } }, { work: 'npu', ms: 1100, say: '또 금방 끝나요.' },
        ] },
      { short: '떠넘기기', title: 'NPU가 모르는 계산이 끼면', world: soc, focus: ['npu', 'dram', 'cpu'],
        body: ['NPU가 지원하지 않는 계산을 CPU가 대신하는 걸 **폴백(fallback)**이라고 해요.', '이 예에서는 메모리를 거쳐 결과를 주고받아요. 버퍼를 공유해도 다음 계산이 기다릴 수 있어요. <a href="#/cpu-npu/1">7강에서 왕복 비용을 실험해요.</a>'],
        script: [
          { work: 'npu', say: '1번부터 5번 층까지는 NPU가 잘해요.', set: { npu: '6층: 몰라요', cpu: '' } }, { go: ['npu', 'dram', 'cpu'], tok: 'image', label: '중간 결과', say: '6번 층은 모르는 계산이에요. CPU로 보내요.', set: { npu: '', cpu: '6층' } },
          { work: 'cpu', say: 'CPU가 대신 계산해요. NPU는 놀고 있어요.', set: { cpu: '', npu: '' } }, { go: ['cpu', 'dram', 'npu'], tok: 'image', label: '중간 결과', say: '다시 NPU로 돌아와요.', set: { npu: '7층부터' } }, { work: 'npu', say: '나머지 층을 이어서 계산해요.' },
        ] },
      { short: '정리', title: '정리', widget: 'race',
        body: ['CPU: 지휘와 갈림길 많은 일. GPU: 묶음 계산과 그림. NPU: 신경망 계산.', '좋은 앱은 하나만 고집하지 않고 **일을 나눠 맡겨요**.'],
        quiz: { q: 'NPU로 옮겼는데 오히려 느려졌어요. 먼저 의심할 것은?', a: ['일부 계산이 CPU로 떠넘겨지는지', '화면이 너무 밝은지'], ok: 0, why: '폴백이 여러 번 끼면 메모리 왕복 때문에 NPU의 이득이 사라져요.' } },
    ],
  },
  {
    id: 'four-budgets', title: '네 가지 예산', sum: '시간, 메모리, 전력, 정확도. 하나를 아끼면 다른 하나가 움직여요.',
    steps: [
      { short: '시간', title: '한 장에 33밀리초', widget: 'frames',
        body: ['카메라가 1초에 30장을 찍으면, 한 장을 처리할 시간은 약 **33밀리초**예요.', '처리 시간을 늘려 보세요. 33을 넘는 순간 절반을 놓치기 시작해요.'] },
      { short: '메모리', title: '모델 크기는 곱셈 한 번이면 알아요', widget: 'memory',
        body: ['**가중치 개수 × 숫자 하나의 크기**가 모델의 무게예요.', '숫자를 32비트에서 8비트로 줄이면 크기가 4분의 1이 돼요. 이렇게 숫자를 거칠게 적는 것을 **양자화**라고 해요.'] },
      { short: '전력', title: '뜨거워지면 스스로 느려져요', world: soc, focus: ['cpu', 'npu', 'dram'],
        body: ['휴대폰에는 선풍기가 없어요. 오래 세게 일하면 뜨거워지고, 칩이 스스로 속도를 낮춰요. 이걸 **스로틀링**이라고 해요.', '처음 10초의 속도가 아니라 10분 뒤의 속도가 진짜 실력이에요.'],
        variants: [
          { label: 'CPU로 계속', script: [{ work: 'cpu', say: '처음에는 잘 달려요.', set: { cpu: '빠름' }, state: { cpu: 'warm' } }, { work: 'cpu', say: '열이 쌓여요.', state: { cpu: 'hot' }, set: { cpu: '느려짐' } }, { work: 'cpu', ms: 3400, say: '너무 뜨거워서 스스로 속도를 낮췄어요.' }] },
          { label: 'NPU로 필요할 때만', script: [{ work: 'npu', say: '전문가가 짧게 일해요.', set: { npu: '쉬는 중' } }, { say: '일이 없으면 쉬어요. 열이 빠져요.', set: { npu: '빠름' } }, { work: 'npu', say: '한참 뒤에도 처음 속도 그대로예요.' }] },
        ] },
      { short: '정확도', title: '거칠게 적으면 조금 틀려요', widget: 'quant',
        body: ['비트를 줄이면 쓸 수 있는 눈금이 줄어서, 원래 값을 가까운 눈금으로 옮겨야 해요.', '8비트는 눈금이 촘촘해서 거의 티가 안 나요. 3비트까지 줄이면 어떻게 되는지 보세요.'] },
      { short: '맞추기', title: '네 예산을 모두 맞춰 보세요', widget: 'budget',
        body: ['임무: 1초에 30장, 하루 종일 켜 두는 카메라 앱을 만들어요.', '모델 크기, 숫자 크기, 일꾼을 골라 네 칸을 모두 통과시켜 보세요. 정답은 하나예요.'] },
      { short: '정리', title: '정리', widget: 'budget',
        body: ['가장 큰 모델이 답이 아니에요. **예산 안에서 가장 똑똑한 모델**이 답이에요.', '실제 예: 물체 탐지 모델 YOLOX를 갤럭시 S24의 NPU에서 돌리면 소수(float)로 4.9밀리초, 8비트 정수로 1.6밀리초예요. (Qualcomm AI Hub Models v0.68 공개 측정값, TFLite)'],
        quiz: { q: '8비트로 양자화하면 보통 어떻게 되나요?', a: ['작고 빨라지지만 정확도가 조금 떨어질 수 있다', '커지지만 정확해진다'], ok: 0, why: '그래서 양자화한 뒤에는 정확도를 꼭 다시 재요.' } },
    ],
  },
  {
    id: 'life-of-an-inference', title: '추론 한 번의 일생', sum: '카메라에 들어온 빛이 화면의 고양이 상자가 되기까지 따라가요.',
    steps: [
      { short: '찍기', title: '빛이 사진이 돼요', world: soc, focus: ['cam', 'isp', 'dram'], script: cut(0, 3),
        body: ['지금까지 만난 부품이 모두 나와요. 먼저 카메라가 빛을 숫자로 바꿔요.', '완성된 사진은 메모리에 놓여요. 앞으로 모두가 이 작업대를 거쳐 가요.'] },
      { short: '전처리', title: '모델의 입맛에 맞춰요', world: soc, focus: ['dram', 'cpu'], script: start({ dram: '사진' }, cut(3, 6)),
        body: ['모델은 정해진 크기의 입력만 받아요. 그래서 사진을 줄이고, 숫자 범위를 맞추고, 필요하면 8비트로 바꿔요.', '여기서 실수하면 모델이 멀쩡해도 답이 이상해져요. 학습할 때와 똑같이 다듬어야 해요.'] },
      { short: '추론', title: 'NPU가 달려요', world: soc, focus: ['cpu', 'npu', 'dram'], script: start({ dram: '입력 텐서' }, cut(6, 10)),
        body: ['CPU는 시작 신호만 주고 물러나요. NPU는 입력과 가중치를 가져와 층마다 곱하고 더해요.', '사람들이 "AI 속도"라고 말할 때는 보통 이 구간만 가리켜요.'] },
      { short: '후처리', title: '점수를 답으로 바꿔요', world: soc, focus: ['dram', 'cpu'], script: start({ dram: '점수들' }, cut(10, 12)),
        body: ['모델이 내놓는 건 "고양이 상자 하나"가 아니라 겹친 후보 수천 개와 점수예요.', '점수가 낮은 것을 버리고, 겹친 상자는 가장 좋은 것만 남겨요. 이 작업을 **NMS**라고 해요. 갈림길이 많아 CPU가 자주 맡아요.'] },
      { short: '그리기', title: '화면에 나타나요', world: soc, focus: ['cpu', 'gpu', 'display'], script: start({ cpu: '고양이 상자 1개' }, cut(12, 15)),
        body: ['마지막으로 GPU가 사진 위에 상자를 그려 화면에 보내요.', '사용자가 느끼는 속도는 NPU 시간이 아니라 **빛이 들어와서 상자가 보일 때까지**예요.'] },
      { short: '전체', title: '처음부터 끝까지', world: soc, script: life,
        body: ['열다섯 장면을 이어서 보세요. 일꾼 넷이 메모리를 사이에 두고 이어달리기를 해요.', '재생 막대의 칸을 누르면 원하는 장면으로 건너뛸 수 있어요.'] },
      { short: '시간표', title: 'NPU만 빨라지면 될까요?', widget: 'timeline',
        body: ['NPU를 10배 빠르게 만들어 보세요. 전체 시간은 10배 빨라지지 않아요.', '남은 시간을 먹는 건 앞뒤의 다른 작업이에요. 그래서 빠르게 만들기 전에 **어디가 느린지 재는 일**이 먼저예요.'],
        quiz: { q: '전체 16밀리초 중 NPU가 5밀리초예요. 무엇부터 할까요?', a: ['무조건 더 빠른 NPU를 찾는다', '나머지 11밀리초가 어디서 쓰이는지 본다'], ok: 1, why: '가장 긴 구간을 줄여야 전체가 줄어요. 이 이야기가 2부부터의 출발점이에요.' } },
    ],
  },
  partitions,
];

export const roadmap = ['숫자와 텐서', '엣지용 모델 구조', '모델 줄이기', '하드웨어 속으로', '컴파일러와 런타임', 'TinyML: 마이크로컨트롤러', '실제 칩 사례 연구', '온디바이스 앱 만들기', '전부 이어 붙이기'];
