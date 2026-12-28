// 장면의 무대. 좌표 단위는 격자 한 칸. 색은 역할에 고정: CPU 파랑, GPU 분홍, NPU 노랑, 메모리 청록.
const D = {
  cam: '빛을 숫자로 바꾸는 센서예요. 여기서 나온 숫자 묶음이 모든 일의 시작이에요.',
  isp: '카메라 신호를 보기 좋은 사진으로 다듬는 전용 회로예요. 색과 노이즈를 정리해요.',
  cpu: '무슨 일이든 할 수 있는 일꾼이에요. 순서를 정하고 명령을 내리는 지휘자 역할을 맡아요.',
  gpu: '같은 계산을 여러 개 묶어서 처리해요. 원래는 화면 그리기 담당이지만 AI 계산도 잘해요.',
  npu: '신경망의 행렬 연산 등을 효율적으로 처리하는 회로예요. 지원하는 연산과 숫자 형식은 칩과 소프트웨어에 따라 달라요.',
  dram: '모두가 함께 쓰는 작업대예요. 사진도, 가중치도, 결과도 여기에 올려 두고 주고받아요.',
  storage: '전원을 꺼도 남는 창고예요. 모델 파일은 평소에 여기 있어요.',
  display: '결과가 사람 눈에 닿는 곳이에요.',
};
const B = 9.05; // 공용 통로의 x 좌표

export const soc = {
  z: .13, bus: [[B, 3.9], [B, 10.05]],
  links: { 'cam>isp': [[2, 3.9], [6.8, 3.9]] },
  nodes: {
    board: { slab: 1, x: 0, y: 1, w: 18, d: 12, h: .3, z: -.3, color: 'body' },
    chip: { slab: 1, x: 5.1, y: 2.1, w: 7.9, d: 8.7, h: .13, color: 'chip' },
    cam: { x: 1, y: 2.9, w: 2, d: 2, h: .9, color: 'sensor', art: 'lens', label: '카메라', lp: 'back', desc: D.cam },
    isp: { x: 5.7, y: 2.9, w: 2.2, d: 2, h: .5, z: .13, color: 'sensor', art: [5, 2], mode: 'rows', label: 'ISP', lp: 'back', desc: D.isp, via: [[6.8, 3.9], [B, 3.9]] },
    cpu: { x: 5.6, y: 6.7, w: 2.5, d: 2.6, h: .8, z: .13, color: 'cpu', art: [2, 2], mode: 'serial', label: 'CPU', desc: D.cpu, via: [[6.9, 8], [B, 8]] },
    gpu: { x: 10, y: 2.8, w: 2.4, d: 2.4, h: .8, z: .13, color: 'gpu', art: [5, 5], mode: 'rows', label: 'GPU', lp: 'back', desc: D.gpu, via: [[11.2, 4.1], [B, 4.1]] },
    npu: { x: 10, y: 6.7, w: 2.5, d: 2.6, h: .8, z: .13, color: 'npu', art: [8, 8], mode: 'all', label: 'NPU', desc: D.npu, via: [[11.2, 8], [B, 8]] },
    dram: { x: 14.8, y: 4.2, w: 2.1, d: 3.5, h: .6, color: 'mem', art: [2, 6], mode: 'rows', label: '메모리', lp: 'back', desc: D.dram, via: [[15.9, 5.95], [B, 5.95]] },
    storage: { x: 14.8, y: 9, w: 2.1, d: 2.1, h: .45, color: 'store', art: [1, 4], mode: 'rows', label: '저장장치', desc: D.storage, via: [[15.9, 10.05], [B, 10.05]] },
    display: { x: 1, y: 8, w: 3.4, d: 4.3, h: .12, color: 'screen', art: 'cat', label: '화면', desc: D.display, via: [[2.7, 10.2], [2.7, 5.95], [B, 5.95]] },
  },
};

export const city = {
  z: 0,
  links: {
    'cam>modem': [[1.6, 1.7], [5.2, 1.7]], 'modem>tower': [[5.2, 1.7], [11.5, 1.7]], 'tower>server': [[11.5, 1.7], [17, 1.7]],
    'cam>npu': [[1.6, 1.7], [3.7, 1.7], [3.7, 5.2], [5.2, 5.2]], 'npu>display': [[5.2, 5.2], [3.7, 5.2], [3.7, 6.3], [2.1, 6.3]],
    'modem>display': [[5.2, 1.7], [3.7, 1.7], [3.7, 6.3], [2.1, 6.3]],
  },
  nodes: {
    phone: { slab: 1, x: 0, y: 0, w: 7, d: 9.2, h: .35, z: -.35, color: 'body' },
    cam: { x: .8, y: .9, w: 1.6, d: 1.6, h: .7, color: 'sensor', art: 'lens', label: '카메라', lp: 'back', desc: D.cam },
    modem: { x: 4.4, y: .9, w: 1.6, d: 1.6, h: .5, color: 'store', art: [3, 3], mode: 'rows', label: '통신', lp: 'back', desc: '사진을 전파에 실어 보내고 답을 받아요. 안테나 표시가 뜨지 않으면 아무것도 못 해요.' },
    npu: { x: 4.1, y: 4.1, w: 2.2, d: 2.2, h: .7, color: 'npu', art: [7, 7], label: '기기 속 AI', desc: '휴대폰 안에서 신경망을 계산하는 부분이에요. 4강에서 자세히 들여다봐요.' },
    display: { x: .7, y: 4.2, w: 2.8, d: 4.2, h: .12, color: 'screen', art: 'cat', label: '화면', desc: D.display },
    tower: { x: 11, y: 1.2, w: 1, d: 1, h: 3.4, color: 'store', art: [1, 6], face: 'y', mode: 'rows', label: '기지국', desc: '휴대폰의 전파를 받아 인터넷으로 넘겨줘요.' },
    server: { x: 15.4, y: -.8, w: 3.6, d: 5, h: 3.4, color: 'gpu', art: [5, 6], face: 'x', label: '클라우드 서버', desc: '커다란 GPU가 모인 건물이에요. 아주 큰 모델도 돌리지만, 사진이 여기까지 와야 해요.' },
  },
};

export const scale = {
  links: { 'server>phone': [[2.5, 2.5], [10.1, 2.5]], 'phone>mcu': [[10.1, 2.5], [15.6, 2.5]] },
  nodes: {
    server: { x: 0, y: 0, w: 5, d: 5, h: 4.6, color: 'gpu', art: [6, 8], face: 'y', label: '서버 GPU', desc: '메모리가 수십~수백 GB예요. 대신 전기도 수백 와트를 써요.' },
    phone: { x: 9, y: .7, w: 2.2, d: 3.6, h: .3, color: 'npu', art: [5, 8], label: '휴대폰', desc: '메모리가 수 GB예요. 그마저도 다른 앱과 나눠 써요.' },
    mcu: { x: 15.1, y: 2, w: 1, d: 1, h: .22, color: 'cpu', art: [2, 2], mode: 'serial', label: '마이크로컨트롤러', desc: '이어폰, 센서, 리모컨에 들어가는 작은 칩이에요. 메모리가 수백 KB뿐이에요.' },
  },
};

const plate = (x, w, s, n, label, extra = {}) => ({ x, y: 2.4 - s / 2, w, d: s, h: s, color: 'mem', art: [n, n], face: 'x', label, ...extra });
export const net = {
  tz: .9, links: { 'in>c1': [[.1, 2.4], [3.6, 2.4]], 'c1>c2': [[3.6, 2.4], [7, 2.4]], 'c2>c3': [[7, 2.4], [10, 2.4]], 'c3>c4': [[10, 2.4], [12.8, 2.4]], 'c4>out': [[12.8, 2.4], [16, 2.4]] },
  nodes: {
    in: plate(0, .15, 4.6, 1, '사진', { color: 'screen', art: 'cat', desc: '가로 224, 세로 224칸. 칸마다 빨강·초록·파랑 숫자 3개가 들어 있어요.' }),
    c1: plate(3.4, .4, 3.9, 9, '1번째 묶음', { desc: '112×112칸에 32겹. 선과 색 변화 같은 단순한 무늬를 찾아요.' }),
    c2: plate(6.8, .5, 3.1, 7, '2번째 묶음', { desc: '28×28칸에 32겹. 무늬가 모여 모서리와 질감이 돼요.' }),
    c3: plate(9.8, .8, 2.3, 5, '3번째 묶음', { desc: '14×14칸에 96겹. 귀나 눈 같은 부분을 알아봐요.' }),
    c4: plate(12.4, 1.5, 1.5, 3, '4번째 묶음', { desc: '7×7칸에 1280겹. 위치는 흐려지고 의미만 진하게 남아요.' }),
    out: { x: 15.9, y: 1.9, w: .4, d: 1, h: 3, color: 'npu', art: [1, 8], face: 'x', mode: 'rows', label: '점수표', desc: '고양이, 개, 자동차… 1000가지 이름마다 점수가 하나씩 나와요.' },
  },
};

export const train = {
  z: 0,
  links: {
    'data>model': [[1.9, 2.5], [5.7, 2.5]], 'model>loss': [[5.7, 2.5], [9.4, 2.5]], 'data>loss': [[1.9, 2.5], [1.9, .5], [9.4, .5], [9.4, 2.5]],
    'loss>fix': [[9.4, 2.5], [9.4, 6.8], [5.7, 6.8]], 'fix>model': [[5.7, 6.8], [5.7, 2.5]],
    'model>dmodel': [[5.7, 2.5], [5.7, -1], [18.7, -1], [18.7, 4.2]], 'din>dmodel': [[15.9, 4.2], [18.7, 4.2]], 'dmodel>dout': [[18.7, 4.2], [21.3, 4.2]],
  },
  nodes: {
    lab: { slab: 1, x: 0, y: 0, w: 11, d: 8.6, h: .3, z: -.3, color: 'chip' },
    dev: { slab: 1, x: 14.4, y: 1.8, w: 8.4, d: 4.9, h: .35, z: -.35, color: 'body' },
    data: { x: .8, y: 1.4, w: 2.2, d: 2.2, h: 1.3, color: 'store', art: [3, 3], mode: 'rows', label: '사진과 정답', lp: 'back', desc: '사람이 정답을 붙여 둔 사진이에요. 보통 수만~수백만 장이 필요해요.' },
    model: { x: 4.4, y: 1.2, w: 2.6, d: 2.6, h: 1.4, color: 'npu', art: [6, 6], label: '모델', lp: 'back', desc: '학습하는 동안에는 안에 든 숫자(가중치)가 계속 바뀌어요.' },
    loss: { x: 8.5, y: 1.5, w: 1.8, d: 2, h: 1, color: 'gpu', art: [3, 3], mode: 'rows', label: '채점', lp: 'back', desc: '모델의 답과 정답이 얼마나 다른지 숫자 하나로 매겨요. 이 숫자를 손실(loss)이라고 불러요.' },
    fix: { x: 4.6, y: 5.9, w: 2.2, d: 1.8, h: .7, color: 'cpu', art: [3, 2], mode: 'rows', label: '고치기', desc: '틀린 만큼 가중치를 조금씩 밀어서 고쳐요. 역전파와 경사하강법이 하는 일이에요.' },
    din: { x: 15.1, y: 3.4, w: 1.6, d: 1.6, h: .7, color: 'sensor', art: 'lens', label: '카메라', lp: 'back', desc: D.cam },
    dmodel: { x: 17.6, y: 3.1, w: 2.2, d: 2.2, h: .8, color: 'npu', art: [6, 6], label: '완성된 모델', desc: '가중치가 굳어 있어요. 읽기만 하고 바꾸지 않아요.' },
    dout: { x: 20.6, y: 2.7, w: 1.6, d: 3, h: .12, color: 'screen', art: 'cat', label: '화면', lp: 'back', desc: D.display },
  },
};
