// 직접 만져 보는 실험들. 각 함수는 host에 그리고, 정리 함수(선택)를 돌려준다.
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const $ = (r, s) => r.querySelector(s), $$ = (r, s) => [...r.querySelectorAll(s)];
const slider = (id, label, min, max, step, val) => `<label class="sl"><span>${label}</span><input type="range" data-k="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output></output></label>`;
const choice = (id, label, opts, val) => `<fieldset class="ch"><legend>${label}</legend>${opts.map(([v, t]) => `<label><input type="radio" name="${id}" value="${v}" ${v === val ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function neuron(host) {
  const v = { x0: .9, x1: .3, x2: .6, w0: .8, w1: -1, w2: .5 }, names = ['뾰족한 귀', '긴 코', '수염'];
  const root = h(`<div class="wd"><h2>"고양이다움"을 재는 뉴런</h2>
    <svg class="flat" viewBox="-40 0 672 300" role="img" aria-label="입력 세 개가 가중치와 곱해져 뉴런에서 더해지는 그림">
      ${names.map((n, i) => `<g transform="translate(0 ${50 + i * 100})"><path id="wire${i}" d="M150 0 C 260 0 270 ${100 - i * 100} 372 ${100 - i * 100}" class="wire" data-w="${i}"/><circle cx="110" r="34" class="nin"/><text x="110" y="6" class="num" data-x="${i}"></text><text x="66" y="5" class="cap end">${n}</text><g data-tag="${i}" transform="translate(2 ${(100 - i * 100) * .216})"><rect x="190" y="-13.5" width="70" height="27" rx="6" class="tag"/><text x="225" y="5.5" class="tagt"></text></g><circle r="7" class="pulse"><animateMotion dur="1.6s" begin="${i * .12}s" repeatCount="indefinite" path="M150 0 C 260 0 270 ${100 - i * 100} 372 ${100 - i * 100}"/></circle></g>`).join('')}
      <circle cx="420" cy="150" r="48" class="nsum"/><text x="420" y="145" class="cap mid">더하기</text><text x="420" y="168" class="num" data-sum></text>
      <path d="M468 150H540" class="wire on"/><circle cx="580" cy="150" r="40" class="nout"/><text x="580" y="157" class="num" data-out></text><text x="580" y="212" class="cap mid">음수면 0</text>
    </svg>
    <div class="cols">${[0, 1, 2].map(i => `<div><h3>${names[i]}</h3>${slider('x' + i, '입력', 0, 1, .1, v['x' + i])}${slider('w' + i, '가중치', -2, 2, .1, v['w' + i])}</div>`).join('')}</div><p class="note" data-note aria-live="polite"></p></div>`);
  host.append(root);
  const draw = () => {
    let sum = 0;
    for (let i = 0; i < 3; i++) {
      const x = v['x' + i], w = v['w' + i]; sum += x * w;
      $(root, `[data-x="${i}"]`).textContent = x.toFixed(1); $(root, `[data-tag="${i}"] text`).textContent = '× ' + w.toFixed(1);
      const wire = $(root, `[data-w="${i}"]`); wire.style.strokeWidth = 1.5 + Math.abs(w) * 5; wire.classList.toggle('neg', w < 0);
      $(root, `[data-k="x${i}"]`).nextElementSibling.textContent = x.toFixed(1); $(root, `[data-k="w${i}"]`).nextElementSibling.textContent = w.toFixed(1);
    }
    sum = Math.round(sum * 100) / 100 || 0;
    const out = Math.max(0, sum); $(root, '[data-sum]').textContent = sum.toFixed(2); $(root, '[data-out]').textContent = out.toFixed(2);
    $(root, '.nout').style.setProperty('--on', Math.min(1, out / 1.5));
    $(root, '[data-note]').textContent = sum < 0 ? '합이 음수라서 0이 나갔어요. 이 뉴런은 조용해요.' : out > .8 ? '크게 반응해요. 이 뉴런이 보기에는 고양이 같아요.' : '조금만 반응해요.';
  };
  root.addEventListener('input', e => { v[e.target.dataset.k] = +e.target.value; draw(); }); draw();
}

function race(host) {
  const T = [['cpu', 'CPU'], ['gpu', 'GPU'], ['npu', 'NPU']], jobs = {
    mul: { t: '곱하고 더하기 64칸', rate: { cpu: 4, gpu: 16, npu: 64 }, end: 'NPU는 한 번에, GPU는 4번, CPU는 16번 만에 끝나요.' },
    branch: { t: '갈림길 많은 일 64칸', rate: { cpu: 4, gpu: 1, npu: 0 }, end: 'CPU가 가장 빨라요. NPU는 이런 일을 대개 받지 못해요.' } };
  const root = h(`<div class="wd"><h2>같은 일감 64칸, 누가 먼저 끝낼까요?</h2><div class="bar">${choice('job', '일감', [['mul', '곱하고 더하기'], ['branch', '갈림길 많은 일']], 'mul')}<button class="btn" data-go>경주 시작</button></div>
    <div class="cols race">${T.map(([k, n]) => `<div style="--c:var(--${k})"><h3>${n}</h3><div class="g64">${'<i></i>'.repeat(64)}</div><p class="big" data-n="${k}"></p></div>`).join('')}</div><p class="note" data-note aria-live="polite"></p><p class="fine">칸 수와 속도 비율은 차이를 보여주려고 단순하게 정한 값이에요.</p></div>`);
  host.append(root); let timer, job = 'mul';
  const boxes = Object.fromEntries(T.map(([k], i) => [k, $$($$(root, '.g64')[i], 'i')]));
  const show = tick => T.forEach(([k]) => { const r = jobs[job].rate[k], d = Math.min(64, r * tick); boxes[k].forEach((b, i) => b.className = i < d ? (i >= d - r && d - r >= 0 && d < 64 + r ? 'on' : 'ok') : ''); $(root, `[data-n="${k}"]`).textContent = !r ? '맡을 수 없음' : d >= 64 ? `${Math.ceil(64 / r)}번 만에 끝` : `${d} / 64`; });
  const reset = () => { clearInterval(timer); show(0); $(root, '[data-note]').textContent = '시작을 눌러 보세요.'; };
  const go = () => { reset(); const need = Math.max(...Object.values(jobs[job].rate).filter(Boolean).map(r => Math.ceil(64 / r))); let t = still() ? need - 1 : 0; $(root, '[data-note]').textContent = ''; timer = setInterval(() => { show(++t); if (t >= need) { clearInterval(timer); $(root, '[data-note]').textContent = jobs[job].end; } }, job === 'mul' ? 220 : 90); };
  root.addEventListener('change', e => { job = e.target.value; reset(); }); $(root, '[data-go]').onclick = go; reset();
  return () => clearInterval(timer);
}

function frames(host) {
  const N = 12, F = 1000 / 30, root = h(`<div class="wd"><h2>카메라는 기다려 주지 않아요</h2><p class="big wide"><b data-fps></b><span data-msg></span></p>
    <svg class="flat" viewBox="0 0 640 190" role="img" aria-label="카메라 프레임이 들어오는 시각과 처리 시간을 나란히 놓은 시간표"><text x="0" y="16" class="cap">카메라가 찍은 사진</text><g data-f></g><text x="0" y="118" class="cap">AI가 처리한 사진</text><g data-b></g><line data-p y1="24" y2="180" class="playhead"/></svg>
    ${slider('ms', '한 장 처리 시간', 5, 90, 1, 22)}<p class="fine">바쁠 때 들어온 사진은 버린다고 가정했어요.</p></div>`);
  host.append(root); const px = 620 / (N * F), inp = $(root, 'input');
  const draw = () => {
    const ms = +inp.value, bars = []; let free = 0, f = '', b = '';
    for (let i = 0; i < N; i++) { const t = i * F, ok = t >= free - .01; if (ok) { free = t + ms; bars.push([t, i]); } f += `<g class="${ok ? 'fr' : 'fr drop'}"><rect x="${t * px + 2}" y="28" width="${F * px - 8}" height="38" rx="5"/><text x="${t * px + F * px / 2 - 2}" y="53">${i + 1}</text></g>`; }
    bars.forEach(([t, i]) => b += `<g class="pr"><rect x="${t * px + 2}" y="130" width="${Math.max(6, Math.min(ms * px - 3, 636 - t * px))}" height="38" rx="5"/><text x="${t * px + 14}" y="155">${i + 1}</text></g>`);
    $(root, '[data-f]').innerHTML = f; $(root, '[data-b]').innerHTML = b; $(root, 'output').textContent = ms + ' ms';
    const fps = 30 / Math.max(1, Math.ceil((ms - .01) / F)); $(root, '[data-fps]').textContent = `초당 ${Number.isInteger(fps) ? fps : fps.toFixed(1)}장`;
    $(root, '[data-msg]').textContent = ms <= F ? `한 장마다 ${Math.round(F - ms)}ms 쉬어요. 쉬는 동안 열도 식어요.` : `${Math.ceil(ms / F)}장 중 1장만 봐요. 화면이 뚝뚝 끊겨요.`;
  };
  inp.oninput = draw; draw(); let id; const t0 = performance.now(), loop = t => { const x = ((t - t0) / 4500 % 1) * 620; const p = $(root, '[data-p]'); p.setAttribute('x1', x); p.setAttribute('x2', x); id = requestAnimationFrame(loop); };
  if (!still()) id = requestAnimationFrame(loop); return () => cancelAnimationFrame(id);
}

const size = b => b >= 1e9 ? `${+(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${+(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`;
function memory(host) {
  const M = { kws: ['키워드 인식', 5e4, '5만 개'], img: ['사진 분류', 5.4e6, '540만 개'], llm: ['작은 언어 모델', 3e9, '30억 개'] }, dev = [['마이크로컨트롤러', 512e3, '512 KB'], ['휴대폰', 8e9, '8 GB']];
  const X = b => (Math.log10(b) - 4) / (10.6 - 4) * 100;
  const root = h(`<div class="wd"><h2>이 모델, 어디에 들어갈까요?</h2><div class="bar">${choice('m', '모델', Object.entries(M).map(([k, m]) => [k, m[0]]), 'img')}${choice('b', '숫자 하나의 크기', [['32', '32비트'], ['16', '16비트'], ['8', '8비트'], ['4', '4비트']], '32')}</div>
    <p class="eq" data-eq></p><div class="ruler"><div class="fill"></div>${dev.map(d => `<div class="lim" style="left:${X(d[1])}%"><span>${d[0]}<br>${d[2]}</span></div>`).join('')}</div><ul class="fit" aria-live="polite"></ul><p class="fine">막대는 한 칸마다 10배씩 커지는 눈금이에요. 계산 중에 쓰는 메모리와 다른 앱의 몫을 생각해서, 전체 메모리의 절반까지만 들어간다고 봤어요.</p></div>`);
  host.append(root);
  const draw = () => { const m = M[$(root, '[name=m]:checked').value], b = +$(root, '[name=b]:checked').value, s = m[1] * b / 8;
    $(root, '[data-eq]').innerHTML = `가중치 ${m[2]} × ${b / 8}바이트 = <b>${size(s)}</b>`; $(root, '.fill').style.width = X(s) + '%';
    $(root, '.fit').innerHTML = dev.map(d => `<li class="${s <= d[1] / 2 ? 'yes' : 'no'}">${d[0]}: ${s <= d[1] / 2 ? '들어가요' : s <= d[1] ? '빠듯해서 어려워요' : '안 들어가요'}</li>`).join(''); };
  root.addEventListener('change', draw); draw();
}

function quant(host) {
  const W = [-.93, -.71, -.46, -.22, -.08, .13, .35, .58, .84], root = h(`<div class="wd"><h2>가중치를 눈금에 맞춰 옮기기</h2><p class="big wide"><b data-l></b><span data-e></span></p>
    <svg class="flat" viewBox="0 0 640 220" role="img" aria-label="원래 가중치가 가장 가까운 눈금으로 옮겨지는 그림"><text x="0" y="16" class="cap">원래 값</text><text x="0" y="212" class="cap">옮긴 값</text><line x1="20" x2="620" y1="150" y2="150" class="axis"/><g data-t></g><g data-w></g></svg>${slider('b', '비트 수', 2, 8, 1, 3)}<p class="note" data-note aria-live="polite"></p></div>`);
  host.append(root); const X = v => 320 + v * 300, inp = $(root, 'input');
  $(root, '[data-w]').innerHTML = W.map(() => `<g><line y1="56" y2="146" class="move"/><circle cy="48" r="8" class="orig"/><circle cy="150" r="8" class="snap"/></g>`).join('');
  const draw = () => { const b = +inp.value, L = 2 ** (b - 1) - 1; let err = 0, t = '';
    for (let i = -L; i <= L; i++) t += `<line x1="${X(i / L)}" x2="${X(i / L)}" y1="${b > 6 ? 145 : 138}" y2="${b > 6 ? 155 : 162}" class="tick"/>`; $(root, '[data-t]').innerHTML = t;
    $$(root, '[data-w] g').forEach((g, i) => { const q = Math.round(W[i] * L) / L; err += Math.abs(q - W[i]) / W.length; const [l, o, s] = g.children; l.setAttribute('x1', X(W[i])); l.setAttribute('x2', X(q)); o.setAttribute('cx', X(W[i])); s.setAttribute('cx', X(q)); });
    $(root, 'output').textContent = b + '비트'; $(root, '[data-l]').textContent = `눈금 ${L * 2 + 1}개`; $(root, '[data-e]').textContent = `평균 ${err.toFixed(3)}만큼 어긋나요`;
    $(root, '[data-note]').textContent = b <= 3 ? '서로 다른 값이 같은 눈금에 뭉쳤어요. 이만큼 정보를 잃은 거예요.' : b < 7 ? '꽤 비슷해졌어요. 모델에 따라 이 정도로도 충분해요.' : '원래 자리와 거의 겹쳐요. 그래서 8비트를 가장 많이 써요.'; };
  inp.oninput = draw; draw();
}

export function solve(m, p, u) { // 예산 맞추기: 전부 설명용 가정값
  const M = { s: [5, 2, 75], m: [25, 6, 81], l: [90, 20, 85] }[m], fb = u === 'npu' && p === '32', who = fb ? 'cpu' : u;
  const ms = M[1] * { npu: 1, gpu: 4, cpu: 12 }[who] * (p === '32' ? 2 : 1), mb = M[0] * p / 8, mw = Math.min(ms, 1000 / 30) * 30 * { npu: 1, gpu: 3, cpu: 4 }[who], acc = M[2] - (p === '8' ? 1 : 0);
  return { fb, v: [[ms, 33, 'ms'], [mb, 100, 'MB'], [mw / 1000, .3, 'W'], [acc, 80, '점']], pass: [ms <= 33, mb <= 100, mw <= 300, acc >= 80] };
}
function budget(host) {
  const names = ['한 장 처리 시간', '모델 크기', '평균 전력', '정확도'], root = h(`<div class="wd"><h2>하루 종일 켜 두는 카메라 앱</h2><div class="bar">${choice('m', '모델', [['s', '작은 모델'], ['m', '중간 모델'], ['l', '큰 모델']], 'l')}${choice('p', '숫자 크기', [['32', '32비트 소수'], ['8', '8비트 정수']], '32')}${choice('u', '일꾼', [['cpu', 'CPU'], ['gpu', 'GPU'], ['npu', 'NPU']], 'cpu')}</div>
    <div class="gauges">${names.map(n => `<div class="ga"><h3>${n}</h3><p class="big"></p><div class="ruler sm"><div class="fill"></div><div class="lim"></div></div><p class="lt"></p></div>`).join('')}</div><p class="note" data-note aria-live="polite"></p><p class="fine">숫자는 균형 감각을 익히려고 만든 가정값이에요. 실제 기기 측정값이 아니에요.</p></div>`);
  host.append(root); const max = [100, 200, 1, 100];
  const draw = () => { const g = n => $(root, `[name=${n}]:checked`).value, r = solve(g('m'), g('p'), g('u'));
    $$(root, '.ga').forEach((e, i) => { const [v, lim, unit] = r.v[i]; e.className = 'ga ' + (r.pass[i] ? 'yes' : 'no'); $(e, '.big').textContent = `${v < 10 && v % 1 ? v.toFixed(2) : Math.round(v)} ${unit}`; $(e, '.fill').style.width = Math.min(100, v / max[i] * 100) + '%'; $(e, '.lim').style.left = lim / max[i] * 100 + '%'; $(e, '.lt').textContent = `${lim}${unit} ${i === 3 ? '이상' : '이하'} · ${r.pass[i] ? '통과' : '초과'}`.replace('초과', i === 3 ? '부족' : '초과'); });
    const ok = r.pass.filter(Boolean).length; $(root, '[data-note]').textContent = ok === 4 ? '모두 통과했어요! 가장 큰 모델이 아니라, 예산에 맞는 모델이 이겼어요.' : r.fb ? '이 예시의 NPU는 정수만 받아요. 소수 모델은 CPU로 떠넘겨졌어요.' : `네 칸 중 ${ok}칸을 통과했어요.`; };
  root.addEventListener('change', draw); draw();
}

function timeline(host) {
  const P = [['찍기', 4, 'sensor'], ['전처리', 3, 'cpu'], ['추론', 5, 'npu'], ['후처리', 2, 'cpu'], ['그리기', 2, 'gpu']], root = h(`<div class="wd"><h2>사진 한 장의 시간표</h2><p class="big wide"><b data-t></b><span data-m></span></p><div class="tl">${P.map(p => `<div style="--c:var(--${p[2]})"><b>${p[0]}</b><span></span></div>`).join('')}</div>${slider('s', 'NPU 속도', 1, 10, 1, 1)}<p class="fine">각 구간의 길이는 설명을 위해 정한 값이에요.</p></div>`);
  host.append(root); const inp = $(root, 'input');
  const draw = () => { const s = +inp.value, d = P.map((p, i) => i === 2 ? p[1] / s : p[1]), T = d.reduce((a, b) => a + b); $$(root, '.tl div').forEach((e, i) => { e.style.width = d[i] / 16 * 100 + '%'; $(e, 'span').textContent = `${+d[i].toFixed(1)}`; e.classList.toggle('thin', d[i] < 1.4); }); $(root, 'output').textContent = s + '배'; $(root, '[data-t]').textContent = `전체 ${+T.toFixed(1)}ms`; $(root, '[data-m]').textContent = s === 1 ? '16ms 중 5ms가 추론이에요.' : `NPU는 ${s}배 빨라졌는데 전체는 ${(16 / T).toFixed(2)}배만 빨라졌어요.`; };
  inp.oninput = draw; draw();
}

import { partitionWidgets } from './partition-motion.js';
export const widgets = { neuron, race, frames, memory, quant, budget, timeline, ...partitionWidgets };
