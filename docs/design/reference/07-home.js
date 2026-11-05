<script>
/* ================= A · MAIN MENU ================= */
function buildHome(){
 const st=$('#stage-home');
 const MC={U0:[505,135],U1:[585,262],U2:[528,430],U3:[648,535],J1:[712,120],J2:[770,250],J3:[700,375],J4:[808,470],J5:[868,330],L1:[938,232],E1:[1005,118],E2:[1080,190],E3:[1150,110],P1:[1005,455],P2:[1080,395],P3:[1150,500],C:[1222,305]};
 const ORDER=['U0','U1','U2','U3','J1','J2','J3','J4','J5','L1','E1','E2','E3','C'], ORDER2=['L1','P1','P2','P3','C'];
 let seed=7;const rnd=()=>(seed=(seed*9301+49297)%233280)/233280;
 const MX=x=>+(445+(x-505)*.63).toFixed(1),MY=y=>+(96+(y-110)*.88).toFixed(1);Object.keys(MC).forEach(k=>MC[k]=[MX(MC[k][0]),MY(MC[k][1])]);
 const P={};
 BLOCKS.forEach(b=>b.mods.forEach(m=>{const [cx,cy]=MC[m.c],n=m.ls.length,r=n===1?0:15+n*4.6;
  m.ls.forEach((l,i)=>{const a=-Math.PI/2+i*2*Math.PI/n+(rnd()-.5)*.35, rr=r*(.85+rnd()*.3);P[m.c+'.'+(i+1)]=[+(cx+Math.cos(a)*rr).toFixed(1),+(cy+Math.sin(a)*rr).toFixed(1)]})}));
 const E=[];const add=(a,b,k)=>E.push([a,b,k]);
 BLOCKS.forEach(b=>b.mods.forEach(m=>{for(let i=1;i<m.ls.length;i++)add(m.c+'.'+i,m.c+'.'+(i+1),'seq')}));
 const lastOf=c=>{const m=BLOCKS.flatMap(b=>b.mods).find(x=>x.c===c);return c+'.'+m.ls.length};
 [ORDER,ORDER2].forEach(o=>{for(let i=1;i<o.length;i++)add(lastOf(o[i-1]),o[i]+'.1','mod')});
 const st_=id=>byId(id).st;
 const edgeCls=(a,b)=>{const sa=st_(a),sb=st_(b);return sa==='done'&&sb==='done'?'done':''};
 const curve=(a,b)=>{const [x1,y1]=P[a],[x2,y2]=P[b],mx=(x1+x2)/2,my=(y1+y2)/2,dx=x2-x1,dy=y2-y1,k=.12;return `M${x1} ${y1}Q${(mx-dy*k).toFixed(1)} ${(my+dx*k).toFixed(1)} ${x2} ${y2}`};
 // decorative synapses: each node to its nearest neighbour in another module
 const ids=Object.keys(P),syn=[];
 ids.forEach(a=>{let best=null,bd=1e9;ids.forEach(b=>{if(a.split('.')[0]===b.split('.')[0])return;const d=Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);if(d<bd){bd=d;best=b}});if(bd<150)syn.push([a,best])});
 // your route: done lessons in order, then the jump to the current one
 const route=LESSONS.filter(l=>l.st==='done').map(l=>l.id).concat([CUR]);
 const routeD='M'+route.map(id=>P[id].join(' ')).join('L');
 const TERMS=[['U1.1','agent loop'],['U2.3','sycophancy'],['U2.4','MCP'],['J1.2','RAG'],['J2.4','eval set'],['J5.1','prompt injection'],['U3.3','hooks'],['J4.1','cost per task']];
 const nodeSVG=l=>{const [x,y]=P[l.id];const cls=['nd',l.st,'m-'+l.m];if(l.lab)cls.push('lab');if(l.due)cls.push('due');if(l.id===NEXTLAB)cls.push('nextlab');
  const s=l.lab?`<path class="s" d="M${x} ${y-5}L${x+5} ${y}L${x} ${y+5}L${x-5} ${y}Z"/>`:`<circle class="s" cx="${x}" cy="${y}" r="3.6"/>`;
  let extra='';
  if(l.due)extra+=`<path class="dueM${l.id==='U1.5'?'':''}" d="M${x+9} ${y-13}l6 10h-12z"/>`;
  if(l.id===NEXTLAB)extra+=`<g class="lock2"><path class="lock" d="M${x-12} ${y-6}v-6h6M${x+12} ${y-6}v-6h-6M${x-12} ${y+6}v6h6M${x+12} ${y+6}v6h-6"/></g>`;
  if(l.st==='now')extra+=`<circle class="pulse amb" cx="${x}" cy="${y}" r="6"/><circle class="pulse p2 amb" cx="${x}" cy="${y}" r="6"/><g class="lit"><path class="lock" d="M${x-14} ${y-7}v-7h7M${x+14} ${y-7}v-7h-7M${x-14} ${y+7}v7h7M${x+14} ${y+7}v7h-7"/></g>`;
  return `<g class="${cls.join(' ')}" data-id="${l.id}">${l.st!=='ahead'?`<g class="lit">${s}</g>`:s}${extra}</g>`};
 const modLabels=BLOCKS.flatMap(b=>b.mods).map(m=>{const [cx,cy]=MC[m.c];const n=m.ls.length,r=n===1?0:15+n*4.6;if(m.c==='C')return '';return `<text class="ml${m.c==='U2'?' cur':''}" x="${cx}" y="${cy+r+22}" text-anchor="middle">${m.c}</text>`}).join('');
 const blockLabels=[['USE',560,58],['JUDGE',790,58],['LEAD',938,168],['ENGINEERING',1078,58],['PRODUCT',1078,520],['CAPSTONES',1222,372]].map(([t,x,y])=>[t,MX(x),y]).map(([t,x,y])=>`<text class="bl" x="${x}" y="${y}" text-anchor="middle">${t}</text>`).join('');
 const terms=TERMS.map(([id,t])=>{const [x,y]=P[id];return `<line class="termL" x1="${x}" y1="${y}" x2="${x+18}" y2="${y-22}"/><text class="term" x="${x+21}" y="${y-25}">${t}</text>`}).join('');
 const svg=`<svg class="a-net" viewBox="0 0 1248 640" preserveAspectRatio="xMinYMid meet" role="img" aria-labelledby="a-net-t">
  <title id="a-net-t">Course network: 74 lessons as nodes in six blocks. 9 done (all of U0 and U1, plus U2.1), U2.2 open, U2.3 in progress. Lab lessons are diamonds.</title>
  <g aria-hidden="true">
  <g class="bl2" style="--i:0">${blockLabels}</g>
  <g>${syn.map(([a,b])=>`<path class="syn" d="${curve(a,b)}"/>`).join('')}</g>
  <g>${E.map(([a,b],i)=>`<path class="ed bd ${edgeCls(a,b)}" style="--i:${i%14};--len:220" d="${curve(a,b)}"/>`).join('')}</g>
  <path class="ed route lit" d="M${P['U2.1'].join(' ')}L${P['U2.3'].join(' ')}"/>
  <g class="amb">${[0,3,6].map(d=>`<circle class="ptc" r="1.8" fill="var(--cyan)" style="offset-path:path('${routeD}');animation-delay:-${d}s"/>`).join('')}</g>
  <g>${LESSONS.map((l,i)=>`<g class="bl2" style="--i:${i%20}">${nodeSVG(l)}</g>`).join('')}</g>
  ${modLabels}${terms}
  <g class="amb"><g class="sweep"><line x1="40" y1="40" x2="40" y2="560" stroke="var(--cyan)" stroke-width="1" opacity=".35"/></g></g>
  <defs><linearGradient id="a-sw"><stop offset="0" stop-color="var(--cyan)" stop-opacity="0"/><stop offset=".6" stop-color="var(--cyan)" stop-opacity=".04"/><stop offset="1" stop-color="var(--cyan)" stop-opacity=".14"/></linearGradient></defs>
  </g></svg>`;
 const cur=byId(CUR), nl=byId(NEXTLAB);
 const items=[
  {k:'continue',l:'Continue',s:`<span class="num">U2.3</span> Writing · step 2 of 6`,go:'lesson'},
  {k:'missions',l:'Missions',s:`<span class="num">${NDONE}/${TOTAL}</span> lessons · course map`,go:'map'},
  {k:'labs',l:'Labs',s:`<span class="num">${LABSDONE}/${LABS.length}</span> done · next <span class="num">U2.4</span> ${ico('term')}<span class="num">[T]</span>`,go:'map',arg:'labs'},
  {k:'review',l:'Review',s:`<span class="chip due">${ico('tri')}3 due</span>`,go:'review'},
  {k:'codex',l:'Codex',s:`Glossary · <span class="num">76</span> terms`,msg:'The Codex isn’t part of this demo'},
  {k:'progress',l:'Progress',s:`U1 quiz <span class="num">9/10</span> · rhythm <span class="num">3/4</span>`,go:'progress'}];
 const read={
  continue:`<h3>Current mission</h3><p class="big">U2.3 Writing</p><p>The agent as drafter, critic and editor, and how to beat sycophancy.</p><div class="stepbar" aria-hidden="true">${[1,2,3,4,5,6].map(i=>`<i class="${i<2?'on':i===2?'now':''}"></i>`).join('')}</div><div class="row"><span>Step 2 of 6</span><span class="num">~10 min left</span></div><button class="btn solid chg" type="button" data-go="lesson">Resume ${ico('go')}</button>`,
  missions:`<h3>Missions</h3><p class="big"><span class="num">${NDONE}</span> of <span class="num">${TOTAL}</span> lessons</p><ul>${blockStats.map(b=>`<li><span>${b.name}</span><span class="num">${b.d}/${b.n}</span><span class="w">${b.d===0?'not started':b.d===b.n?'done':'in progress'}</span></li>`).join('')}</ul><button class="btn chg" type="button" data-go="map">Open course map</button>`,
  labs:`<h3>Next agent lab</h3><p class="big">U2.4 MCP in practice</p><p>Connect a read-only server, then a write tool, and see exactly what you granted.</p><div class="row"><span class="chip t">${ico('term')}[T] terminal</span><span class="num">${LABSDONE} of ${LABS.length} labs done</span></div><button class="btn chg" type="button" data-go="map" data-arg="labs">Show labs on the map</button>`,
  review:`<h3>Reviews due</h3><p class="big"><span class="num">3</span> cards, about 4 min</p><ul class="feed2">${REVIEWS.map(r=>`<li>${ico('tri','')}<span><span class="q">${esc(r.q)}</span><span class="w">${r.when} · from <span class="num">${r.from}</span></span></span></li>`).join('')}</ul><button class="btn solid chg" type="button" data-go="review">Start review</button>`,
  codex:`<h3>Codex</h3><p class="big"><span class="num">76</span> terms</p><p>Terms sit where they’re taught. The network now labels a few: sycophancy is introduced in the lesson you’re in. The Codex screen itself isn’t in this demo.</p>`,
  progress:`<h3>Progress</h3><p class="big">U1 quiz passed, <span class="num">9/10</span></p><p>Mastery rings and this week’s rhythm are in the instrument deck below the map.</p>`};
 st.innerHTML=`<div class="boot-ov" hidden aria-hidden="true"><div class="bl"><div class="bt">STARBOARD · LINKING COURSE NETWORK</div><div class="bar"></div><div class="bt">74 NODES · 27 LABS</div></div><button class="btn ghost skip" type="button" tabindex="-1">Skip</button></div><div class="a-st" id="a-st">
  ${svg}<div class="a-scrim" aria-hidden="true"></div>
  <nav class="a-menu" aria-label="Main menu" id="a-nav"><div class="sel" id="a-sel" aria-hidden="true"><i></i><b></b><i></i></div><ul id="a-list">
   ${items.map((it,i)=>`<li class="bp" style="--i:${i+1}"><button class="mi${i===0?' on primary':''}" type="button" data-k="${it.k}" data-msg="${esc(it.msg||'')}" data-go="${it.go||''}" data-arg="${it.arg||''}"><span class="ml">${it.l}</span><span class="ms">${it.s}</span></button></li>`).join('')}
  </ul></nav>
  <section class="a-read bp" style="--i:7" aria-label="Selected item detail"><div id="a-read">${read.continue}</div></section>
  <div class="a-legend" aria-hidden="true"><span style="color:var(--teal)"><svg><use href="#i-dot"/></svg>done</span><span style="color:var(--cyan)"><svg><use href="#i-now"/></svg>you</span><span style="color:var(--dim)"><svg><use href="#i-dia"/></svg>lab</span><span style="color:var(--dim)"><svg><use href="#i-ring"/></svg>ahead</span><span style="color:var(--amber)"><svg><use href="#i-tri"/></svg>review due</span></div>
  </div>${deckHTML()}`;
 const net=$('.a-net',st),sel=$('#a-sel'),list=$('#a-list'),rd=$('#a-read');
 const btns=$$('.mi',st);
 let active=0;
 const nav=$('#a-nav');function place(i){const b=btns[i],lr=nav.getBoundingClientRect(),r=b.getBoundingClientRect();sel.style.transform=`translateY(${r.top-lr.top}px)`;sel.style.left=(r.left-lr.left)+'px';sel.style.width=r.width+'px';sel.style.height=r.height+'px'}
 function setActive(i,sound){if(i===active&&sound!=='force'){place(i);return}active=i;btns.forEach((b,j)=>b.classList.toggle('on',j===i));place(i);const k=btns[i].dataset.k;net.dataset.hl=k;rd.innerHTML=read[k];wireChg(rd);if(sound)SND.hover()}
 btns.forEach((b,i)=>{b.addEventListener('pointerenter',()=>setActive(i,true));b.addEventListener('focus',()=>setActive(i,true));b.addEventListener('click',()=>{const g=b.dataset.go;charge(b,g?null:b.dataset.msg,g?()=>go(g,b.dataset.arg):null)});
  b.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=(i+(e.key==='ArrowDown'?1:-1)+btns.length)%btns.length;btns[n].focus()}})});
 net.dataset.hl='continue';
 wireDeck(st);
 const fitVB=()=>{net.setAttribute('viewBox',st.clientWidth<860?'405 22 560 610':'0 30 1248 560')};fitVB();new ResizeObserver(fitVB).observe(st);
 requestAnimationFrame(()=>place(0));
 new ResizeObserver(()=>place(active)).observe(list);
 document.fonts&&document.fonts.ready.then(()=>place(active));
 // pointer over a node: readout shows that lesson
 net.addEventListener('pointerover',e=>{const g=e.target.closest('.nd');if(!g)return;const l=byId(g.dataset.id);rd.innerHTML=`<h3>${l.id} · ${l.mod.n}</h3><p class="big">${esc(l.t)}</p><p>${l.st==='done'?'Done':l.st==='now'?'In progress, step 2 of 6':'Not started'}${l.lab?' · agent lab '+labTag(l):''}${l.due?' · review due':''}</p>`});
 net.addEventListener('pointerleave',()=>{rd.innerHTML=read[btns[active].dataset.k];wireChg(rd)});
 wireChg(rd);
}

function gauge(o){const arc=(cx,cy,r,a0,a1)=>{const p=a=>[cx+r*Math.cos(a*Math.PI/180),cy+r*Math.sin(a*Math.PI/180)].map(n=>n.toFixed(2)).join(' ');return `M${p(a0)}A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${p(a1)}`};
 let segs='';for(let i=0;i<4;i++){const a0=135+i*67.5+3,a1=a0+61.5;segs+=`<path class="seg${i<o.lv?' on':''}" d="${arc(50,50,38,a0,a1)}"/>`}
 let tk='';for(let a=135;a<=405;a+=13.5){const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180),r2=a%67.5===0?50:48;tk+=`<line class="tk" x1="${(50+c*46).toFixed(1)}" y1="${(50+s*46).toFixed(1)}" x2="${(50+c*r2).toFixed(1)}" y2="${(50+s*r2).toFixed(1)}"/>`}
 return `<div class="gauge${o.lv===4?' m4':''}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring" cx="50" cy="50" r="28"/>${tk}${segs}<text class="cv" x="50" y="55" text-anchor="middle">${o.lv}/4</text></svg><span class="gt">${o.s}</span><span class="gl">${LV[o.lv]}</span></div>`}
function waveSVG(){const W=300,H=118,base=78,x0=22,dx=(W-44)/6,mx=22;let d=`M4 ${base}`;
 WEEK.forEach((w,i)=>{const x=x0+i*dx,h=w.m?14+w.m/mx*48:0;if(h)d+=` L${x-12} ${base} L${x-6} ${base+4} L${x-2} ${base-h} L${x+3} ${base+8} L${x+8} ${base-6} L${x+12} ${base}`;else d+=` L${x-6} ${base} L${x-3} ${base-1.5} L${x} ${base+1} L${x+3} ${base}`});d+=` L${W-4} ${base}`;
 return `<svg class="wave" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="wv-t"><title id="wv-t">This week: Monday 14 minutes, Tuesday 22, Thursday (today) 11. No session Wednesday.</title><defs><linearGradient id="wf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--cyan)" stop-opacity=".28"/><stop offset="1" stop-color="var(--cyan)" stop-opacity="0"/></linearGradient></defs><g aria-hidden="true"><line class="base" x1="4" y1="${base}" x2="${W-4}" y2="${base}"/><path d="${d} L${W-4} ${H-20} L4 ${H-20}Z" fill="url(#wf)" opacity=".6"/><path class="tr" d="${d}"/>${WEEK.map((w,i)=>`<text class="dl${w.today?' td':''}" x="${x0+i*dx}" y="${H-4}" text-anchor="middle">${w.d}</text>${w.m?`<text class="mv" x="${x0+i*dx}" y="${base-(14+w.m/mx*48)-6}" text-anchor="middle">${w.m}m</text>`:''}`).join('')}<g class="amb"><circle class="scan" cx="${x0}" cy="${base}" r="2.4" fill="var(--cyan)"/></g></g></svg>`}
function sumRing(){const C=68,R=54,arc=(a0,a1)=>{const p=a=>[C+R*Math.cos(a*Math.PI/180),C+R*Math.sin(a*Math.PI/180)].map(n=>n.toFixed(2)).join(' ');return `M${p(a0)}A${R} ${R} 0 0 1 ${p(a1)}`};
 let o='';MASTERY.forEach((m,i)=>{const a0=-90+i*60+3,a1=a0+54;o+=`<path class="sg" d="${arc(a0,a1)}"/>`;if(m.lv)o+=`<path class="sf${m.lv===4?' m4':''}" d="${arc(a0,a0+54*m.lv/4)}"/>`});
 const pp=MASTERY.filter(m=>m.lv>=3).length;
 return `<div class="sumring"><svg viewBox="0 0 136 136" role="img" aria-label="U1 summary: ${pp} of 6 objectives at Proficient or better">${o}<text class="big" x="68" y="70" text-anchor="middle">${pp}/6</text><text class="sm" x="68" y="88" text-anchor="middle">Proficient+</text></svg><p>U1 quiz <b class="num">9/10</b>, passed</p></div>`}
function deckHTML(){return `<section class="deck bp" id="deck" tabindex="-1" style="--i:9" aria-labelledby="deck-h">
 <svg class="deck-rail" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 1000 18"><path d="M0 1H1000" stroke="var(--line)" stroke-width="1" vector-effect="non-scaling-stroke"/>${[...Array(41)].map((_,i)=>`<path d="M${i*25} 1v${i%5?4:9}" stroke="var(--line)" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}<path d="M0 1H140" stroke="var(--cyan)" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>
 <div class="deck-m"><h2 id="deck-h" style="grid-column:1/-1">U1 Agent craft mastery <span>Not started → Attempted → Familiar → Proficient → Mastered</span></h2>${sumRing()}<div class="gauges">${MASTERY.map(gauge).join('')}</div></div>
 <div class="deck-r"><h2>Weekly rhythm</h2><p class="big"><b>3</b> of 4 sessions</p><p class="s"><span class="num">47</span> min this week · goal 4 sessions, no streaks</p>${waveSVG()}</div>
</section>`}
function wireDeck(st){}
</script>
