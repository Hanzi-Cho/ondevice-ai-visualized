import { Stage } from './iso.js';
import { lessons, life, roadmap } from './lessons.js';
import { soc } from './worlds.js';
import { widgets } from './widgets.js';

const app = document.getElementById('app'), toc = document.getElementById('toc');
const md = s => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const store = { get: () => { try { return JSON.parse(localStorage.getItem('done') || '[]'); } catch { return []; } }, add: id => { try { localStorage.setItem('done', JSON.stringify([...new Set([...store.get(), id])])); } catch { /* 저장이 막힌 브라우저 */ } } };
let stage, stageHost, cleanup, speed = 1;

const listItems = () => lessons.map((l, i) => `<li><a href="#/${l.id}/1"><b>${i + 1}</b><span><strong>${l.title}</strong><small>${l.sum}</small></span>${store.get().includes(l.id) ? '<em>다 봤어요</em>' : ''}</a></li>`).join('');

function makeStage(box) {
  box.innerHTML = `<div class="scene"></div><div class="info" hidden></div><div class="variants" role="group" aria-label="비교하기"></div>
    <div class="player"><p class="say"></p><div class="ctl"><button data-a="play"></button><div class="segs"></div><button data-a="speed" aria-label="재생 속도"></button></div></div>`;
  const q = s => box.querySelector(s), segs = q('.segs'), play = q('[data-a=play]'), sp = q('[data-a=speed]');
  const st = new Stage(q('.scene'), {
    onEvent: (i, ev, n) => {
      q('.say').textContent = ev.say || '';
      if (segs.children.length !== n) segs.innerHTML = Array.from({ length: n }, (_, k) => `<button aria-label="${k + 1}번째 장면"><i></i></button>`).join('');
      [...segs.children].forEach((b, k) => { b.classList.toggle('past', k < i); b.firstChild.style.width = k < i ? '100%' : '0'; b.toggleAttribute('aria-current', k === i); });
    },
    onNode: n => { const f = q('.info'); f.hidden = false; f.innerHTML = `<button aria-label="닫기">×</button><strong style="--c:var(--${n.color})">${n.label}</strong><p>${n.desc}</p>`; f.firstChild.onclick = () => f.hidden = true; },
  });
  st.onProgress = (i, t) => { const b = segs.children[i]; if (b) b.firstChild.style.width = t * 100 + '%'; };
  const sync = () => { play.textContent = st.playing ? '멈춤' : '재생'; sp.textContent = `${speed}배속`; st.speed = speed; };
  play.onclick = () => { st.toggle(); sync(); };
  sp.onclick = () => { speed = { 1: 1.5, 1.5: 2, 2: .5, .5: 1 }[speed]; sync(); };
  segs.onclick = e => { const b = e.target.closest('button'); if (b) st.seek([...segs.children].indexOf(b)); };
  st.sync = sync; sync(); return st;
}
function drop() { cleanup?.(); cleanup = null; stage?.destroy(); stage = null; stageHost = null; }

function home() {
  drop(); document.title = '온디바이스 AI 들여다보기';
  app.className = 'home';
  app.innerHTML = `<section class="hero"><div class="intro"><h1>카메라에 들어온 빛이 ‘고양이’가 되기까지</h1><p>휴대폰 속 AI가 어떻게 움직이는지, 데이터가 오가는 모습을 눈으로 따라가며 배워요. 수식 없이 시작해요.</p><p class="go"><a class="btn" href="#/${lessons[0].id}/1">1강부터 시작하기</a></p></div><div class="stage"></div></section>
    <a class="new-lesson" href="#/cpu-npu/1"><b>7강 실험</b> CPU가 더 일해도 빨라질까요? <span>LiteRT · QNN →</span></a>
    <section class="list"><h2>1부. 온디바이스 AI의 기본 구조</h2><ol>${listItems()}</ol></section>
    <section class="next"><h2>앞으로 만들 이야기</h2><ol start="2">${roadmap.map(r => `<li>${r}</li>`).join('')}</ol></section>`;
  stage = makeStage(app.querySelector('.stage')); stage.setWorld(soc); stage.setStep({ script: life });
}

function lesson(li, si, scene) {
  const L = lessons[li], S = L.steps[si], last = si === L.steps.length - 1;
  document.title = `${S.title} · ${L.title}`;
  const prev = si ? `#/${L.id}/${si}` : li ? `#/${lessons[li - 1].id}/${lessons[li - 1].steps.length}` : '#/';
  const next = !last ? `#/${L.id}/${si + 2}` : lessons[li + 1] ? `#/${lessons[li + 1].id}/1` : '#/';
  if (app.className !== 'lesson') { drop(); app.className = 'lesson'; app.innerHTML = '<div class="stage"></div><article class="text"></article>'; }
  const text = app.querySelector('.text'), box = app.querySelector('.stage');
  text.innerHTML = `<p class="where">${li + 1}강 ${L.title}</p><nav class="steps" aria-label="이 강의의 단계">${L.steps.map((s, i) => `<a href="#/${L.id}/${i + 1}" ${i === si ? 'aria-current="step"' : ''}>${s.short}</a>`).join('')}</nav>
    <h1>${S.title}</h1>${S.body.map(p => `<p>${md(p)}</p>`).join('')}
    ${S.detail ? `<details class="sdk"><summary>${S.detail.title}</summary>${S.detail.html}</details>` : ''}
    ${S.sources ? `<aside class="sources">${S.sources.map(([label, url]) => `<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`).join('')}</aside>` : ''}
    ${S.quiz ? `<div class="quiz"><h2>${S.quiz.q}</h2>${S.quiz.a.map((a, i) => `<button data-i="${i}">${a}</button>`).join('')}<p aria-live="polite"></p></div>` : ''}
    <div class="pn"><a class="btn ghost" href="${prev}">이전</a><a class="btn" href="${next}">${!last ? '다음' : lessons[li + 1] ? `다음 강의: ${lessons[li + 1].title}` : '목차로 돌아가기'}</a></div>`;
  text.scrollTop = 0;
  if (S.quiz) text.querySelector('.quiz').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const ok = +b.dataset.i === S.quiz.ok;
    text.querySelectorAll('.quiz button').forEach(x => x.className = ''); b.className = ok ? 'yes' : 'no'; text.querySelector('.quiz p').textContent = (ok ? '맞아요. ' : '다시 생각해 봐요. ') + S.quiz.why;
  };
  if (last) store.add(L.id);

  cleanup?.(); cleanup = null;
  if (S.widget) {
    stage?.destroy(); stage = null; box.className = 'stage bench'; box.innerHTML = ''; box.scrollTop = 0;
    cleanup = widgets[S.widget](box, scene) || null;
  } else {
    if (!stage || stageHost !== box) { box.className = 'stage'; stage = makeStage(box); stageHost = box; }
    box.querySelector('.info').hidden = true; stage.setWorld(S.world);
    const vs = box.querySelector('.variants'), run = i => { stage.setStep({ ...S, ...(S.variants?.[i] || {}) }); [...vs.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
    vs.innerHTML = (S.variants || []).map(v => `<button>${v.label}</button>`).join(''); [...vs.children].forEach((b, i) => b.onclick = () => run(i)); run(0);
    if (scene) { stage.playing = false; stage.seek(Math.min(scene, stage.script.length) - 1); stage.sync(); }
  }
}

function route() {
  const [id, n, scene] = location.hash.slice(2).split('/'), li = lessons.findIndex(l => l.id === id);
  toc.innerHTML = `<ol>${listItems()}</ol>`; toc.parentElement.open = false; scrollTo(0, 0);
  if (li < 0) return home();
  lesson(li, Math.min(lessons[li].steps.length, Math.max(1, +n || 1)) - 1, Math.max(0, +scene || 0));
}
addEventListener('hashchange', route);
addEventListener('click', e => { if (!toc.parentElement.contains(e.target)) toc.parentElement.open = false; });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { toc.parentElement.open = false; const f = document.querySelector('.info'); if (f) f.hidden = true; return; }
  if (e.target.closest?.('input,button,summary,a,[role=button]') && !(e.key.startsWith('Arrow') && !e.target.closest('input'))) return;
  const pn = document.querySelectorAll('.pn a');
  if (pn.length && e.key === 'ArrowRight') pn[1].click(); else if (pn.length && e.key === 'ArrowLeft') pn[0].click();
  else if (e.key === ' ' && stage) { e.preventDefault(); stage.toggle(); stage.sync(); }
  else if (e.key === ' ' && app.querySelector('.motion-play')) { e.preventDefault(); app.querySelector('.motion-play').click(); }
});
route();
