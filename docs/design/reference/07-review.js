<script>
/* ================= REVIEW: FSRS card in the same instrument language ================= */
const RV={i:0,shown:false,done:[]};
const RATE=[['Again','<10 min'],['Hard','1 day'],['Good','3 days'],['Easy','8 days']];
function buildReview(){
 const st=$('#stage-review');
 st.innerHTML=`<div class="rv-st"><div class="rv-head"><h1 id="h-review" tabindex="-1">Review</h1><p id="rv-count"></p><span class="rv-pips" aria-hidden="true" id="rv-pips"></span></div><div id="rv-card"></div></div>`;
 drawCard();
}
function drawCard(anim){
 const st=$('#stage-review'),c=$('#rv-card',st);
 $('#rv-pips',st).innerHTML=REVIEWS.map((_,i)=>`<i class="${RV.done.includes(i)?'on':i===RV.i?'now':''}"></i>`).join('');
 const left=REVIEWS.length-RV.done.length;
 $('#rv-count',st).textContent=left?`Card ${RV.done.length+1} of ${REVIEWS.length} · about ${left+1} min left`:'Queue clear';
 if(!left){c.innerHTML=`<section class="rv-card ticks rv-clear" aria-labelledby="rv-q"><h2 id="rv-q">All three cards reviewed</h2><p>Next card due Saturday. Your weekly rhythm counts this as part of today’s session.</p><div class="rv-acts"><button class="btn solid chg" type="button" data-go="home">Back to Starboard</button><button class="btn ghost" type="button" id="rv-again">Run the demo queue again</button></div></section>`;
  wireChg(c);$('#rv-again',c).addEventListener('click',()=>{RV.i=0;RV.done=[];RV.shown=false;drawCard(true)});return}
 const r=REVIEWS[RV.i],l=byId(r.from);
 c.innerHTML=`<section class="rv-card ticks${anim?' rv-in':''}" aria-labelledby="rv-q">
  <p class="rv-src"><span class="chip ${r.when.startsWith('Overdue')?'due':'t'}">${ico('tri')}${r.when}</span><span>From <span class="num">${r.from}</span> ${esc(l.t)} · objective: ${r.obj}</span></p>
  ${r.note?`<p class="rv-note">${r.note}.</p>`:''}
  <h2 id="rv-q">${esc(r.q)}</h2>
  <div class="rv-ans" id="rv-ans" ${RV.shown?'':'hidden'}><p class="k">Answer</p><p>${ANSWERS[RV.i]}</p></div>
  <div class="rv-acts">${RV.shown?`<fieldset class="rv-rate"><legend>How well did you recall it?</legend><div>${RATE.map(([t,n],k)=>`<button class="btn${k===2?' solid':' ghost'} rt" type="button" data-k="${k}"><span>${t}</span><span class="nx">${n}</span></button>`).join('')}</div></fieldset>`:`<button class="btn solid" type="button" id="rv-show">Show answer</button><span class="rv-tip">Answer it in your head first.</span>`}</div>
 </section>`;
 const sh=$('#rv-show',c);
 if(sh)sh.addEventListener('click',()=>{charge(sh,null,()=>{RV.shown=true;drawCard();const a=$('#rv-ans');a&&a.setAttribute('tabindex','-1');a&&a.focus()})});
 $$('.rt',c).forEach(b=>b.addEventListener('click',()=>charge(b,null,()=>{RV.done.push(RV.i);RV.i=REVIEWS.findIndex((_,k)=>!RV.done.includes(k));if(RV.i<0)RV.i=0;RV.shown=false;drawCard(true);say(`Rated ${RATE[b.dataset.k][0]}. Next in ${RATE[b.dataset.k][1]}.`);const q=$('#rv-q');q&&(q.tabIndex=-1,q.focus())})));
}
</script>
<style>
.rv-st{max-width:860px;margin:0 auto}
.rv-head{display:flex;align-items:baseline;gap:8px 18px;flex-wrap:wrap;margin:4px 0 14px}
.rv-head h1{margin:0;font-family:var(--f-wide);font-stretch:118%;font-weight:300;font-size:clamp(26px,3vw,34px);letter-spacing:.05em;color:var(--fg);text-shadow:0 0 14px var(--glow-2);outline:none}
.rv-head p{margin:0;font-family:var(--f-read);font-size:15px;color:var(--dim)}
.rv-pips{display:flex;gap:6px;margin-left:auto}
.rv-pips i{width:34px;height:6px;border:1px solid var(--edge);transform:skewX(-24deg)}
.rv-pips i.on{background:var(--teal);border-color:var(--teal)}
.rv-pips i.now{background:var(--cyan);border-color:var(--cyan);box-shadow:0 0 8px var(--glow)}
.rv-card{position:relative;border:1px solid var(--line);background:var(--plate);padding:clamp(18px,3vw,34px)}
.rv-in{animation:rise .42s var(--ease)}
.rv-src{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 6px;font-family:var(--f-read);font-size:14.5px;color:var(--dim)}
.rv-note{margin:0 0 4px;font-family:var(--f-read);font-size:14.5px;color:var(--amber)}
.rv-card h2{font-family:var(--f-read);font-weight:700;font-size:clamp(20px,2.4vw,26px);line-height:1.35;color:var(--ink);margin:14px 0 18px;max-width:46ch;outline:none;text-wrap:balance}
.rv-ans{border-top:1px solid var(--line);padding-top:14px;margin-bottom:16px;outline:none}
.rv-ans .k{margin:0 0 4px;font-family:var(--f-ui);font-weight:700;font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--cyan)}
.rv-ans p{font-family:var(--f-read);font-size:18px;line-height:1.6;color:var(--ink);margin:0;max-width:62ch}
.rv-acts{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.rv-tip{font-family:var(--f-read);font-size:14.5px;color:var(--dim)}
.rv-rate{border:0;margin:0;padding:0;min-width:0;width:100%}
.rv-rate legend{padding:0;margin-bottom:8px;font-family:var(--f-read);font-size:15px;color:var(--dim)}
.rv-rate div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.rv-rate .btn{flex-direction:column;gap:2px;min-height:56px;padding:8px 6px}
.rv-rate .nx{font-family:var(--f-data);font-size:12px;letter-spacing:0;text-transform:none;opacity:.85}
.rv-clear p{font-family:var(--f-read);font-size:17px;color:var(--ink);margin:0 0 16px}
@media (max-width:520px){.rv-rate div{grid-template-columns:repeat(2,minmax(0,1fr))}.rv-pips{margin-left:0}}
@media (prefers-reduced-motion:reduce){.rv-in{animation:none}}
html[data-motion="off"] .rv-in{animation:none}
</style>
