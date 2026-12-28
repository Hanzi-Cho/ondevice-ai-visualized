// Every diagram is a pure function of the playhead so stepping and scrubbing agree.
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => (1 - Math.cos(Math.PI * clamp(x))) / 2;
const mix = (x, y, t) => x + (y - x) * t;
const ink = 'var(--ink)', muted = 'var(--soft)', blue = 'var(--cpu)', gold = 'var(--npu)';
const teal = 'var(--mem)', trail = 'var(--trace)', red = 'var(--no)';
const label = (x, y, s, size = 20, fill = ink, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${fill}">${s}</text>`;
const rect = (x,y,w,h,c,r=8) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const line = (d, c = trail, w = 4, arrow = false) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${arrow ? 'marker-end="url(#tip)"' : ''}/>`;
const dot = (x,y) => `<g transform="translate(${x} ${y})"><circle r="16" fill="#ff7236" opacity=".24"/><circle r="10" fill="#ff7236" stroke="white" stroke-width="3"/></g>`;
const chip = (x,y,s,c,w=88,h=48) => {
  const left = x-w/2, top = y-h/2;
  return rect(left,top+6,w,h,'#131b3e88',11) + rect(left,top,w,h,c,11) +
    rect(left+6,top+4,w-12,3,'#ffffff59',2) + label(x,y+7,s,21,c===blue?'white':'#192039');
};
const seq = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');

function player(host, scene, spec) {
  const { title, sub, options, range, frames, render, seconds } = spec;
  host.innerHTML = `<div class="motion">
    <h2>${title}</h2><p class="motion-sub">${sub}</p>
    ${options ? `<div class="motion-tabs">${options.map(o=>`<button type="button">${o}</button>`).join('')}</div>` : ''}
    ${range ? '<label class="sl"><span>경계 한 번</span><input type="range" min="0" max="300" step="5" value="200"><output></output></label>' : ''}
    <svg viewBox="0 0 600 350" role="img" aria-label="${title}"><defs><marker id="tip" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="var(--soft)"/></marker></defs><g></g></svg>
    <div class="motion-caption"><b></b><p></p></div>
    <div class="motion-controls"><button class="motion-play"></button><input aria-label="장면 탐색" type="range" min="0" max="1000"><button class="motion-step">한 장면씩</button></div>
  </div>`;
  const q = s => host.querySelector(s), tabs = [...host.querySelectorAll('.motion-tabs button')];
  const cost = q('.sl input'), seek = q('.motion-controls input'), play = q('.motion-play');
  const auto = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = 0, t = scene ? clamp((Math.floor(scene)-.5)/frames) : !auto() && spec.still ? spec.still : 0;
  let running = !scene && auto(), visible = false;
  let raf, prev, caption, previousSVG;
  const draw = () => {
    const step = Math.min(frames-1, Math.floor(t*frames));
    const [svg, text] = render(t, mode, step, Number(cost?.value));
    if (previousSVG !== svg) q('svg g').innerHTML = previousSVG = svg;
    if (caption !== text) q('.motion-caption p').textContent = caption = text;
    const number = `${step+1} / ${frames}`;
    if (q('.motion-caption b').textContent !== number) q('.motion-caption b').textContent = number;
    seek.value = Math.round(t*1000);
    const action = running ? '멈춤' : t===1 ? '다시 재생' : '재생';
    if (play.textContent !== action) play.textContent = action;
    if (cost) q('output').textContent = (cost.value/1000).toFixed(3)+' ms';
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));
  };
  const tick = now => {
    if (now-prev >= 1000/30) {
      t = clamp(t + Math.min(100,now-prev)/(seconds*1000));
      prev = now;
      if (t===1) running = false;
      draw();
    }
    if (running && visible) raf = requestAnimationFrame(tick);
  };
  function move(value, active) {
    cancelAnimationFrame(raf);
    t = value; running = active; prev = performance.now(); draw();
    if (running && visible) raf = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .5;
    move(t,running);
  }, {threshold:.5});
  observer.observe(q('svg'));
  tabs.forEach((b,i)=>b.onclick = () => { mode=i; move(auto()?0:1,auto()); });
  if (cost) cost.oninput = () => move(t,running);
  play.onclick = () => move(t===1 ? 0 : t,!running);
  seek.oninput = () => move(seek.value/1000,false);
  q('.motion-step').onclick = () => {
    const next = Math.floor(t*frames)+1;
    move(((next>=frames ? 0 : next)+.5)/frames,false);
  };
  move(t,running);
  return () => { observer.disconnect(); cancelAnimationFrame(raf); };
}

// The time axis includes each device handoff once. Units here are microseconds.
function plan(order, costs, boundary) {
  const parts = [];
  let total = 0, count = 0;
  order.forEach((cpu,i)=>{
    if (i && cpu!==order[i-1]) {
      parts.push({start:total, duration:boundary, edge:true, i});
      total+=boundary; count++;
    }
    parts.push({start:total, duration:costs[i], cpu, i});
    total+=costs[i];
  });
  return {parts,total,count};
}

function lane(plan, name, y, now, max, mapping) {
  const {total,count,parts} = plan;
  const pos = i=>66+i*117, scale = 566/max;
  let svg = label(14,y+22,name,22,ink,'start') +
    label(585,y+22,`전환 ${count}회  ·  ${(total/1000).toFixed(2)} ms`,23, now>=total?'var(--yes)':ink,'end');
  let marker = pos(0);
  for (const p of parts) {
    const x = pos(p.i), f = clamp((now-p.start)/(p.duration||1));
    const c = p.edge ? teal : p.cpu ? blue : gold;
    if (p.edge) {
      svg += line(`M${pos(p.i-1)+48} ${y+73}H${x-48}`,teal,6);
      if (now>=p.start) marker = mix(pos(p.i-1)+48,x-48,f);
    } else {
      if (p.i && !parts.some(a=>a.i===p.i && a.edge)) svg+=line(`M${pos(p.i-1)+48} ${y+73}H${x-48}`,trail);
      svg+=chip(x,y+72,mapping&&p.i===2 ? (p.cpu?'CPU·X':'NPU·X') : p.cpu?'CPU':'NPU',c,96);
      if (now>=p.start) marker=mix(x-48,x+48,f);
    }
    svg+=rect(17+p.start*scale,y+126,p.duration*scale,17,c,1);
  }
  const cursor = 17+Math.min(now,total)*scale;
  return svg+line(`M${cursor} ${y+120}v29`,ink,3)+dot(marker,y+45);
}

function race(mapping) {
  return {
    title: mapping ? '연산 X를 어디에 둘까요?' : '같은 계산량, 다른 도착 시간',
    sub: '파랑 CPU · 노랑 NPU · 청록 전환 시간  /  가정값',
    range:mapping, seconds:10, frames:4,
    render(t,mode,step,us) {
      const a = mapping ? plan([0,1,0,1,0],[300,100,50,100,300],us) : plan([0,1,0,1,0],[300,100,300,100,300],200);
      const b = mapping ? plan([0,1,1,1,0],[300,100,300,100,300],us) : plan([1,0,0,0,1],[100,300,300,300,100],200);
      const max = Math.max(a.total,b.total), now = Math.min(1,t*1.06)*max;
      const diff = a.total-b.total;
      const result = diff === 0 ? '두 배치의 시간이 같아요.' :
        `${diff>0?'아래':'위'} 경로가 ${(Math.abs(diff)/1000).toFixed(2)} ms 빨라요.`;
      return [lane(a,mapping?'X를 NPU로':'중간에 CPU 두 번',6,now,max,mapping) +
        lane(b,mapping?'X까지 CPU로':'앞뒤에 CPU 한 번씩',183,now,max,mapping),
        mapping ? result+' '+(us===125?'전환 두 번이 계산에서 아낀 0.25 ms와 같아요.':`X를 NPU에 맡기면 0.25 ms를 아끼고, 전환에 ${(2*us/1000).toFixed(2)} ms를 더 써요.`) :
        ['주황색 점이 한 요청이에요. 두 경로 모두 CPU 0.20 ms, NPU 0.90 ms를 계산해요.',
         '위에서는 CPU가 0.10 ms 일할 때 앞뒤 전환이 각각 0.20 ms씩 더 걸려요.',
         '아래에서는 노란 세 칸을 같은 장치가 이어서 처리해요. 시간 막대의 청록색이 줄었어요.',
         result+' CPU 계산 시간은 같아도, 전환 두 번을 덜 거쳤어요.'][step]];
    }
  };
}

function tensor(x,y,wide=false) {
  return `<g transform="translate(${x} ${y})">${rect(-28,-22,56,44,'#ff793e',6)}${seq(wide?4:12,i=>rect(-22+i%4*11,wide?-12:-14+Math.floor(i/4)*10,9,wide?24:8,'#fff5dd',2))}</g>`;
}
const handoff = {
  title:'중간 텐서 한 개의 여정', sub:'NPU에서 CPU로 건네는 한 방향만 확대했어요.',
  options:['복사와 형식 변환','공유 버퍼 · 비동기'], seconds:13, frames:5,
  render(t, shared, step) {
    const p = t*5;
    const a = shared ? 300 : 157, b = shared ? 300 : 443;
    let svg = chip(114,55,'',gold,174,64)+chip(486,55,'',blue,174,64)
      +label(114,128,'온칩 SRAM')+label(486,128,step>=4?'결과 읽기':shared?'독립 작업':'결과 대기')
      +line(`M114 153 V180 H${a} V240`,teal)
      +line(`M${b} 240 V201 H486 V153`,step>=4?teal:trail)
      +rect(18,223,564,115,teal,16)
      +rect(36,237,528,87,'#0b414565',10)
      +label(300,312,'공유 DRAM',20,'white');
    if (!shared) svg+=line('M180 263H415','#b6f1e9',4,true);
    const f = ease(p-1), g = ease(p-3), read = ease(p-4);
    const dx = mix(114,a,clamp(f*3-1)), dy = mix(67,180,clamp(f*3))+83*clamp(f*3-2);
    if (step<2) svg += tensor(dx,dy);
    else {
      svg+=tensor(a,263);
      if (!shared && step>=3) svg+=tensor(mix(a,b,g),263,g>.5);
    }
    if (step>=4) svg+=tensor(mix(b,486,clamp(read*3-1)),263-62*clamp(read*3)-134*clamp(read*3-2),!shared);
    if (step===2) svg+=dot(mix(212,388,ease(p-2)),53);
    const signal = step<2?'쓰기 중':step===2?'완료 신호':step===3?(shared?'같은 주소':'INT8 → FP32'):'읽기 허용';
    svg+=label(300,25,signal,20)+line('M212 53H388',step>=3?teal:trail,3,true)
      +label(61,60,'NPU',19,ink)+label(540,60,'CPU',19,'white');
    return [svg,[
      '주황색 블록은 NPU가 계산한 중간 텐서예요. 지금은 칩 안의 작업 공간에 있어요.',
      '이 예에서는 CPU도 볼 수 있도록 NPU가 중간 결과를 DRAM 버퍼에 써요.',
      shared?'CPU는 다른 일을 하다가 펜스 신호를 확인해요. 신호가 와야 이 버퍼를 읽을 수 있어요.':'NPU가 쓰기를 마칠 때까지 다음 계산은 기다려요. 작은 점은 완료 신호예요.',
      shared?'두 장치가 같은 버퍼와 형식을 써요. 변환용 두 번째 버퍼가 필요 없어요.':'이 경로의 CPU 연산은 FP32를 요구해요. INT8을 풀어서 새 버퍼에 써요.',
      shared?'제로 카피로 중간 복사를 생략했어요. DRAM 읽기와 동기화는 여전히 필요해요.':'CPU가 변환된 결과를 읽어요. 돌아갈 때 NPU가 INT8을 요구하면 다시 변환해야 해요.'
    ][step]];
  }
};

const acyclic = {
  title:'두 NPU 구간을 하나로 묶기', sub:'노랑 A·B는 NPU, 파랑 C는 CPU예요. 화살표를 따라가 보세요.',
  options:['독립적인 CPU 가지','CPU 결과가 필요한 경우'], frames:4, seconds:12,
  render(t, blocked, step) {
    const p = t*4;
    const f = ease(p-1) - (blocked ? ease((p-3)*1.5):0);
    const ax = mix(104,240,f), bx = mix(496,360,f);
    const x = ax+46, z=bx-46;
    const color = blocked && step===2 ? red : muted;
    let svg = label(300,29,['① 의존 순서 확인','② 한 호출로 묶어 보기',blocked?'③ 순환 발생':'③ 순환 없음',blocked?'④ 두 호출 유지':'④ 한 호출로 병합'][step],23);
    if (f>0) svg+=`<rect x="${ax-61}" y="56" width="${bx-ax+122}" height="107" rx="18" fill="#ffc23333" stroke="${color}" stroke-dasharray="7 4" stroke-width="3" opacity="${f}"/>`;
    // A feeds B and C. An additional C → B path makes contraction illegal.
    if (f<.95) svg+=line(`M${x} 108H${z}`,muted,3,true);
    svg+=line(`M${ax} 139 V197 H270 V224`,color,3,true)
      + (blocked?line(`M330 224 V182 H${bx} V140`,color,3,true):'')
      +chip(ax,108,'A',gold)+chip(bx,108,'B',gold)+chip(300,253,'C',blue);
    if (step===0) svg+=dot(mix(x,z,p),108);
    if (step===2 && blocked) {
      const d = (p-2)*2;
      svg+=d<1 ? dot(mix(240,270,clamp((d-.5)*4)),139+58*clamp(2*d)+27*clamp((d-.75)*4))
        : dot(mix(330,360,clamp((d-1.4)*5)),224-42*clamp((d-1)*2.5)-42*clamp((d-1.6)*2.5));
    }
    return [svg+label(300,331,blocked?'A → C → B  ·  C의 출력이 B의 입력':'A → B, A → C  ·  B와 C는 서로 독립',20),
      [blocked?'B는 A의 출력뿐 아니라 CPU가 만든 C의 결과도 받아야 해요.':'A의 출력을 B와 C가 각각 받아요. C가 늦어져도 B는 기다릴 필요가 없어요.',
       'A와 B를 한 번에 호출하는 구간으로 감싸요. 이제 테두리 바깥으로 나가는 선만 살펴봐요.',
       blocked?'묶음 → C → 같은 묶음으로 돌아와요. 실행을 끝내려면 자기 출력을 먼저 기다려야 해요.':'묶음에서 C로 나가는 선만 남아요. 묶음은 C의 결과 없이도 끝날 수 있어요.',
       blocked?'병합을 취소해요. A가 끝나고 C가 계산한 다음에야 B가 실행돼요.':'한 호출로 A와 B를 처리해요. A의 출력은 C에도 전달해야 하므로 없애면 안 돼요.'][step]];
  }
};

const encoder = {
  title:'Gemma 4 E2B 오디오 인코더', sub:'Google 공개 측정값 · MediaTek MT6993 · 인코더 단독 실행',
  seconds:8, frames:3, still:1,
  render(t,mode,step) {
    const f=ease(3*t), g=ease(3*t-1);
    const bars = (y,name,n,ms,k,c) => label(16,y,name,22,ink,'start')+
      label(584,y,`${n}개   /   ${ms} ms`,23,ink,'end')+
      seq(n,i=>rect(16+i*15.8,y+20,13,32,i<Math.round(n*f)?gold:trail,3))+
      rect(16,y+65,568,19,'var(--chip)',5)+rect(16,y+65,568*ms/48.43*k,19,c,5);
    return [bars(32,'기존 분할',36,48.43,g,blue)+bars(177,'Acyclic',15,28.32,g,teal)
      +label(300,323,'구간  −58.3%     ·     지연시간  −41.5%',25),
      ['노란 칸 하나가 NPU 구간 하나예요. 36개 중 21개만큼 호출 구간이 줄었어요.',
       '막대 길이는 단독 추론 시간이에요. 두 막대 모두 같은 48.43 ms 눈금을 써요.',
       '48.43 ms에서 28.32 ms로 줄었어요. 20.11을 원래 시간 48.43으로 나누면 약 41.5%예요.'][step]];
  }
};

const opPackage = {
  title:'연산 X의 실행 위치 바꾸기', sub:'QNN Op Package · 예시 경로, 실제 기기 측정 아님',
  options:['CPU 구현만','HTP 구현과 연결'], frames:5, seconds:18,
  render(t, htp, step) {
    const p = t*5;
    const blocks = ['OpDef XML','코드 생성',htp?'HTP 커널':'CPU 커널','빌드·등록','실행 확인'];
    const details = ['X  ·  입력 / 출력 / 자료형 / 제약','qnn-op-package-generator',
      htp?'XImpl  +  XCostFunc   (HTP 예시)':'CPU execute',
      htp?'HTP .so  →  QnnBackend_registerOpPackage':'CPU .so  →  CPU 백엔드',
      htp?'NPU 한 구간 후보':'CPU 폴백 유지'];
    const placed = htp ? ease((p-3.7)*2) : 0;
    const y = mix(296,204,placed);
    let svg = line('M60 43H540')+seq(5,i=>{
      const x = 60+i*120;
      return rect(x-54,21,108,44,i<=step?ink:'var(--panel)',10)+
        label(x,50,blocks[i],18,i<=step?'var(--page)':muted);
    })+dot(60+120*Math.min(p,4),76)+label(300,117,details[step],20)
      +label(15,211,'NPU',21,muted,'start')+label(15,303,'CPU',21,muted,'start')
      +line('M85 204H570',trail,2)+line('M85 296H570',trail,2);
    if (placed===1) svg+=`<rect x="93" y="155" width="466" height="98" rx="18" stroke="#e3a91a" stroke-width="3" fill="#ffc23322"/>`;
    svg+=line(`M148 204 L326 ${y} L504 204`,teal,6)
      +chip(148,204,'A',gold)+chip(504,204,'B',gold)+chip(326,y,'X',placed>.5?gold:blue);
    if(step===4){
      const f=clamp((p-4.25)/.75);
      svg+=dot(mix(148,504,f),174+(y-204)*(1-Math.abs(2*f-1)));
    }
    return [svg,[
      '먼저 X의 입력, 출력, 파라미터와 지원 자료형을 XML에 선언해요. 이 단계에는 아직 계산 코드가 없어요.',
      'qnn-op-package-generator가 대상 백엔드용 인터페이스, 소스 틀과 빌드 파일을 만들어요.',
      htp?'HTP용 커널을 직접 작성해요. 기존 HTP API 예시에서는 실행 함수와 비용 함수를 채워요. QHPI 방식도 있어요.':'CPU 실행 함수를 채워요. 연산 이름이 같아도 Hexagon에서 실행할 코드는 아직 없어요.',
      htp?'대상 Hexagon 버전에 맞게 빌드하고 HTP 백엔드에 등록해요. 변환 단계에서도 모델의 X와 패키지를 연결해요.':'CPU용 라이브러리를 등록했어요. HTP가 지원하는 연산 목록에는 X가 추가되지 않아요.',
      htp?'제약을 만족하면 세 연산을 HTP에 배치할 수 있어요. 실제 병합 여부와 속도는 프로파일로 검증해요.':'이 경로는 CPU에 X를 맡겨요. HTP 구현과 연결을 눌러 같은 그래프를 다시 보세요.'
    ][step]];
  }
};

export const partitionWidgets = Object.fromEntries(Object.entries({
  crossings:race(false), handoff, mapping:race(true), acyclic, encoder, opPackage,
}).map(([name, spec])=>[name, (host,scene)=>player(host,scene,spec)]));
