<script>
/* ================= COURSE MAP: holo-ring drill-down ================= */
const MAP={b:0,m:'U2',l:'U2.3',labs:false};
function buildMap(){
 const st=$('#stage-map'),C=300,R=a=>a*Math.PI/180;
 const pt=(r,a)=>[(C+r*Math.cos(R(a))).toFixed(2),(C+r*Math.sin(R(a))).toFixed(2)];
 const arc=(r,a0,a1)=>{const [x0,y0]=pt(r,a0),[x1,y1]=pt(r,a1);return `M${x0} ${y0}A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1} ${y1}`};
 const GAP=4,SPAN=(360-GAP*6)/TOTAL;let a=-90+GAP/2;const ANG={},BANG=[];
 BLOCKS.forEach(b=>{const a0=a;LESSONS.filter(l=>l.b===b.id).forEach(l=>{ANG[l.id]=a+SPAN/2;a+=SPAN});BANG.push([a0,a]);a+=GAP});
 let s=`<defs><radialGradient id="m-coreg"><stop offset="0" stop-color="var(--cyan)" stop-opacity=".2"/><stop offset=".6" stop-color="var(--cyan)" stop-opacity=".04"/><stop offset="1" stop-color="var(--cyan)" stop-opacity="0"/></radialGradient></defs>`;
 s+=`<g aria-hidden="true"><circle class="orb" cx="300" cy="300" r="290"/>`;
 for(let d=0;d<360;d+=3){const [x1,y1]=pt(290,d),[x2,y2]=pt(d%30===0?300:295,d);s+=`<line class="dec" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" opacity="${d%30===0?.9:.4}"/>`}
 LESSONS.forEach(l=>{const an=ANG[l.id],r1=l.st==='now'?276:l.lab?266:258;const [x1,y1]=pt(244,an),[x2,y2]=pt(r1,an);s+=`<line class="tick ${l.st}${l.lab?' lab':''}${l.st!=='ahead'?' glw':''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;if(l.due){const [x,y]=pt(230,an);s+=`<path d="M${x} ${(+y-5).toFixed(1)}l4.5 8h-9z" fill="none" stroke="var(--amber)" stroke-width="1.3"/>`}});
 s+=`</g><g class="ring-b" role="group" aria-label="Blocks">`;
 BLOCKS.forEach((b,bi)=>{const [a0,a1]=BANG[bi],mid=(a0+a1)/2,bs=blockStats[bi];const [lx,ly]=pt(318,mid);const c=Math.cos(R(mid));const anc=Math.abs(c)<.25?'middle':c>0?'start':'end';const dy=Math.sin(R(mid))>.5?14:Math.sin(R(mid))<-.5?-14:0;
  s+=`<g class="sel-g blk" role="button" tabindex="-1" data-bi="${bi}" aria-pressed="false" aria-labelledby="mb-l${bi}"><path class="hit" stroke-width="44" d="${arc(256,a0,a1)}"/><path class="barc" d="${arc(238,a0,a1)}"/><path class="hl" d="${arc(238,a0,a1)}"/><path class="fr" d="${arc(283,a0,a1)}"/><text class="bl" id="mb-l${bi}" x="${lx}" y="${(+ly+dy).toFixed(1)}" text-anchor="${anc}">${b.name} <tspan class="bv" x="${lx}" dy="17">${bs.d}/${bs.n}</tspan></text></g>`});
 s+=`</g><g class="ring-m" role="group" aria-label="Modules"></g><g class="ring-l" role="group" aria-label="Lessons"></g>`;
 s+=`<g aria-hidden="true"><g class="amb"><g class="rot"><circle cx="300" cy="300" r="160" fill="none" stroke="var(--azure)" stroke-width="1" stroke-dasharray="2 6" opacity=".5"/></g><g class="rot2"><path d="${arc(108,-90,-40)}" fill="none" stroke="var(--cyan)" stroke-width="1.2" opacity=".6"/></g></g><circle class="core-bg" cx="300" cy="300" r="100"/><circle cx="300" cy="300" r="100" fill="none" stroke="var(--line)"/></g>`;
 st.innerHTML=`<div class="m-head"><h1 id="h-map" tabindex="-1">Course map</h1><p><span class="num">${NDONE}</span> of ${TOTAL} lessons · <span class="num">${LABSDONE}</span> of ${LABS.length} labs · nothing is locked</p>
  <button class="tog" id="m-labs" type="button" aria-pressed="false"><span class="sw" aria-hidden="true"></span>Labs only</button></div>
  <div class="m-st">
   <aside class="m-pan ticks m-left" aria-label="Block and modules" id="m-left"></aside>
   <div class="m-mid"><div class="m-ringbox"><svg class="m-ring" viewBox="-160 -60 920 720" role="group" aria-label="Course ring">${s}</svg>
    <div class="m-core" aria-hidden="true" id="m-core"></div></div>
    <p class="m-hint"><span id="m-lv" class="m-lv">Blocks › Modules › Lessons</span><br><kbd>←</kbd><kbd>→</kbd> move · <kbd>Enter</kbd> go inward · <kbd>Esc</kbd> go outward</p></div>
   <aside class="m-pan ticks m-right" aria-label="Lesson detail" id="m-det"></aside>
  </div>`;
 const svg=$('.m-ring',st),gm=$('.ring-m',svg),gl=$('.ring-l',svg),blks=$$('.blk',svg);
 const modsOf=bi=>BLOCKS[bi].mods, lesOf=c=>LESSONS.filter(l=>l.m===c);
 const modDone=m=>lesOf(m.c).filter(l=>l.st==='done').length;
 function drawMods(anim){const ms=modsOf(MAP.b),n=ms.reduce((t,m)=>t+m.ls.length,0),g=ms.length>1?3:0;let a=-90+g/2,o='';
  ms.forEach(m=>{const sp=(360-g*ms.length)*m.ls.length/n,d=modDone(m),a1=a+sp-.01,mid=a+sp/2;const [lx,ly]=pt(214,mid);
   o+=`<g class="sel-g mod" role="button" tabindex="-1" data-m="${m.c}" aria-pressed="${m.c===MAP.m}" aria-label="${m.c} ${esc(m.n)}"><path class="hit" stroke-width="34" d="${arc(186,a,a1)}"/><path class="mbg" d="${arc(186,a,a1)}"/>${d?`<path class="mfg glw" d="${arc(186,a,a+(sp-.01)*d/m.ls.length)}"/>`:''}<path class="hl" d="${arc(198,a,a1)}"/><path class="fr" d="${arc(203,a,a1)}"/><text class="mlab" x="${lx}" y="${(+ly+5).toFixed(1)}" text-anchor="middle" aria-hidden="true">${m.c}</text></g>`;a+=sp+g});
  gm.innerHTML=o;if(anim)gm.classList.add('swap');setTimeout(()=>gm.classList.remove('swap'),450);wireRing(gm,'.mod')}
 function drawLes(anim){const ls=lesOf(MAP.m),n=ls.length,g=n>1?4:0;let o='';
  ls.forEach((l,i)=>{const a0=-90+i*(360/n)+g/2,a1=a0+360/n-g-.01,mid=(a0+a1)/2;
   o+=`<g class="sel-g les" role="button" tabindex="-1" data-l="${l.id}"${l.lab?' data-lab="1"':''} aria-pressed="${l.id===MAP.l}" aria-label="${l.id} ${esc(l.t)}, ${l.st==='done'?'done':l.st==='now'?'in progress':'not started'}"><path class="hit" stroke-width="30" d="${arc(130,a0,a1)}"/><path class="lseg ${l.st}${l.st!=='ahead'?' glw':''}" d="${arc(130,a0,a1)}"/>${l.st==='ahead'?`<path class="lout" d="${arc(136,a0,a1)}"/><path class="lout" d="${arc(124,a0,a1)}"/>`:''}<path class="hl" d="${arc(143,a0,a1)}"/><path class="fr" d="${arc(147,a0,a1)}"/>${l.lab?`<path class="ldia" aria-hidden="true" transform="translate(${pt(150,mid).join(' ')})" d="M0 -4L4 0L0 4L-4 0Z"/>`:''}</g>`});
  gl.innerHTML=o;if(anim)gl.classList.add('swap');setTimeout(()=>gl.classList.remove('swap'),450);wireRing(gl,'.les')}
 function panels(){
  const b=BLOCKS[MAP.b],bs=blockStats[MAP.b];
  $('#m-left',st).innerHTML=`<p class="k">Block</p><h2>${b.name}</h2><p><b class="num">${bs.d}</b> of ${bs.n} lessons done</p>
   <h3>Modules</h3><ul class="mlist">${b.mods.map(m=>{const d=modDone(m),mm=modMastery(m.c);return `<li><button class="mbtn" type="button" data-m="${m.c}"${lesOf(m.c).some(l=>l.lab)?'':' data-nolab="1"'} aria-pressed="${m.c===MAP.m}"><span class="c">${m.c}</span><span class="n">${esc(m.n)}</span><span class="s"><span>${d}/${m.ls.length} done</span>${mm.lv!==null?`<span>${lvBar(mm.lv)} ${mm.t}</span>`:`<span>${mm.t}</span>`}</span><span class="s">${diagChip(m.c)}</span><span class="bar2" aria-hidden="true" style="grid-column:2">${lesOf(m.c).map(l=>`<i class="${l.st==='done'?'on':l.st==='now'?'now':''}"></i>`).join('')}</span></button></li>`}).join('')}</ul>
   <h3>All blocks</h3><ul class="mlist" style="grid-template-columns:1fr 1fr">${BLOCKS.map((x,bi)=>`<li><button class="mbtn bsw" type="button" data-bi="${bi}" aria-pressed="${bi===MAP.b}" style="grid-template-columns:1fr;padding:6px 10px"><span class="n" style="font-size:14px">${x.name}</span><span class="s">${blockStats[bi].d}/${blockStats[bi].n}</span></button></li>`).join('')}</ul>`;
  $$('#m-left .mbtn[data-m]',st).forEach(x=>x.addEventListener('click',()=>{pickMod(x.dataset.m);refocus(`#m-left .mbtn[data-m="${x.dataset.m}"]`)}));
  $$('#m-left .bsw',st).forEach(x=>x.addEventListener('click',()=>{pickBlock(+x.dataset.bi);refocus(`#m-left .bsw[data-bi="${x.dataset.bi}"]`)}));
  const l=byId(MAP.l),m=l.mod;
  const stt=l.st==='done'?['ok','Done']:l.st==='now'?['now','In progress, step 2 of 6']:['ring','Not started'];
  const act=l.st==='now'?`<button class="btn solid chg" type="button" data-go="lesson">Continue ${ico('go')}</button>`:l.due?`<button class="btn chg" type="button" data-go="review">Review its card</button>`:l.st==='done'?`<button class="btn chg" type="button" data-msg="Only U2.3 opens in this demo">Open again</button>`:`<button class="btn chg" type="button" data-msg="Only U2.3 opens in this demo">Start lesson</button>`;
  $('#m-det',st).innerHTML=`<p class="k">Lesson</p><h2><span class="num" style="color:var(--cyan);font-size:16px;margin-right:8px">${l.id}</span>${esc(l.t)}</h2>
   <p class="det-st ${l.st}">${ico(stt[0],'')}${stt[1]}${l.due?` <span class="chip due">${ico('tri')}Review due</span>`:''}</p>
   <dl><dt>Module</dt><dd>${m.c} ${esc(m.n)}</dd><dt>Time</dt><dd>${l.min} min</dd><dt>Agent lab</dt><dd>${l.lab?`<span class="chip t">${ico(l.lab==='C'?'chat':'term')}${labTag(l)}</span>`:'None'}</dd>${DIAG[m.c]?`<dt>Diagnostic</dt><dd>${diagChip(m.c)}</dd>`:''}</dl>
   ${act}<h3>Lessons in ${m.c}</h3><ul class="llist">${lesOf(m.c).map(x=>`<li><button class="lbtn" type="button" data-l="${x.id}"${x.lab?' data-lab="1"':''} aria-pressed="${x.id===MAP.l}">${ico(x.st==='done'?'ok':x.st==='now'?'now':'ring',x.st)}<span class="num">${x.id}</span><span>${esc(x.t)}${x.lab?' · lab':''}</span></button></li>`).join('')}</ul>`;
  wireChg($('#m-det',st));$$('#m-det .lbtn',st).forEach(x=>x.addEventListener('click',()=>{pickLes(x.dataset.l);refocus(`#m-det .lbtn[data-l="${x.dataset.l}"]`)}));
  $('#m-core',st).innerHTML=`<span class="cd">${l.id}</span><span class="tt">${esc(l.t)}</span><span class="st">${stt[1]}</span>`;
  blks.forEach((g,bi)=>{g.setAttribute('aria-pressed',bi===MAP.b);g.tabIndex=bi===MAP.b?0:-1});
  $$('.mod',gm).forEach(g=>{g.setAttribute('aria-pressed',g.dataset.m===MAP.m);g.tabIndex=g.dataset.m===MAP.m?0:-1});
  $$('.les',gl).forEach(g=>{g.setAttribute('aria-pressed',g.dataset.l===MAP.l);g.tabIndex=g.dataset.l===MAP.l?0:-1});
 }
 function pickBlock(bi,keep){if(bi===MAP.b&&keep)return;MAP.b=bi;const ms=modsOf(bi);const cur=ms.find(m=>lesOf(m.c).some(l=>l.st==='now'));MAP.m=(cur||ms[0]).c;MAP.l=defLes(MAP.m);drawMods(true);drawLes(true);panels();SND.hover();say(`${BLOCKS[bi].name}: ${blockStats[bi].d} of ${blockStats[bi].n} lessons done`)}
 const defLes=c=>{const ls=lesOf(c);return (ls.find(l=>l.st==='now')||ls.find(l=>l.st!=='done')||ls[0]).id};
 function pickMod(c){MAP.m=c;MAP.l=defLes(c);drawLes(true);panels();SND.hover();const m=lesOf(c)[0].mod;say(`${c} ${m.n}: ${modDone(m)} of ${m.ls.length} done`)}
 function pickLes(id){MAP.l=id;panels();SND.hover()}
 function wireRing(g,sel){$$(sel,g).forEach((el,i,all)=>{
  el.addEventListener('click',()=>{if(sel==='.mod')pickMod(el.dataset.m);else pickLes(el.dataset.l);focusSel(sel)});
  el.addEventListener('keydown',e=>ringKey(e,sel))})}
 const refocus=q=>{const e=$(q,st);e&&e.focus()};
 const LV_={'.blk':'b','.mod':'m','.les':'l'},LVN={b:'Blocks',m:'Modules',l:'Lessons'};
 function setLevel(l){svg.dataset.level=l;$('#m-lv',st).innerHTML=['b','m','l'].map(k=>k===l?`<b>${LVN[k]}</b>`:LVN[k]).join(' › ')}
 function focusSel(sel){const g=$(sel+'[aria-pressed="true"]',svg);g&&g.focus();setLevel(LV_[sel])}
 svg.addEventListener('focusin',e=>{const g=e.target.closest('.sel-g');if(g)setLevel(g.classList.contains('blk')?'b':g.classList.contains('mod')?'m':'l')});
 st.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;const t=e.target;let to=null;
  if(t.closest('#m-det'))to='.les';else if(t.matches('#m-left .mbtn[data-m]'))to='.mod';else if(t.matches('.bsw'))to='.blk';
  if(to){e.preventDefault();e.stopPropagation();focusSel(to)}});
 function ringKey(e,sel){const all=$$(sel,svg),i=all.indexOf(e.currentTarget),d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
  if(d){e.preventDefault();const n=(i+d+all.length)%all.length;const t=all[n];
   if(sel==='.blk')pickBlock(+t.dataset.bi);else if(sel==='.mod')pickMod(t.dataset.m);else pickLes(t.dataset.l);focusSel(sel);return}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();SND.select();
   if(sel==='.blk')focusSel('.mod');else if(sel==='.mod')focusSel('.les');else{const b=$('#m-det .btn',st);b&&b.focus()}return}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(sel==='.les')focusSel('.mod');else if(sel==='.mod')focusSel('.blk');else back()}}
 blks.forEach(el=>{el.addEventListener('click',()=>{pickBlock(+el.dataset.bi);focusSel('.blk')});el.addEventListener('keydown',e=>ringKey(e,'.blk'))});
 $('#m-labs',st).addEventListener('click',e=>{MAP.labs=!MAP.labs;setLabs()});
 window.setLabs=()=>{svg.classList.toggle('labs',MAP.labs);$('.m-st',st).classList.toggle('labs',MAP.labs);const b=$('#m-labs',st);b.setAttribute('aria-pressed',MAP.labs)};
 MAP.b=0;drawMods();drawLes();panels();
 const box=$('.m-ringbox',st);new ResizeObserver(()=>{const n=box.clientWidth<500;svg.setAttribute('viewBox',n?'-36 -36 672 672':'-160 -60 920 720');box.classList.toggle('narrow',n)}).observe(box);
}
function say(t){const a=$('#announce');a.textContent='';setTimeout(()=>a.textContent=t,30)}
</script>
