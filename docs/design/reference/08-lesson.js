<script>
/* ================= LESSON PREVIEW ================= */
const CHECK={q:'You ask “Is this memo ready to send?” and get: “Yes! It’s clear and compelling. A couple of small tweaks would make it even stronger.” What’s that worth?',
 o:['A lot. It read the whole memo','Some. A model wouldn’t call a weak memo compelling','Little. “Yes” to “is it ready?” is what models tend to say. Ask for the strongest objections instead','Nothing. Models can’t judge writing'],
 a:2,why:{0:'Reading it isn’t the same as challenging it. A yes/no question about your own work invites the agreeable answer.',1:'Models call weak work compelling all the time, especially when the person asking wrote it.',3:'They’re useful critics when asked in the right shape: a role, ranked objections, evidence, no praise.'},
 ex:'The question shapes the answer. Asking for ranked objections, each with the line and the evidence, turns an agreeable reviewer into a useful one.'};
function hdOrn(v){
 if(v==='c'){const seg=[];for(let i=0;i<6;i++){const a0=-90+i*60+4,a1=a0+52,r=15,p=a=>[19+r*Math.cos(a*Math.PI/180),19+r*Math.sin(a*Math.PI/180)].map(n=>n.toFixed(2)).join(' ');seg.push(`<path d="M${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}" fill="none" stroke="${i===0?'var(--teal)':i===1?'var(--cyan)':'var(--edge)'}" stroke-width="${i<2?3:1.5}"/>`)}return `<svg class="hd-ring" viewBox="0 0 38 38" aria-hidden="true">${seg.join('')}<circle cx="19" cy="19" r="3" fill="var(--cyan)"/></svg>`}
 if(v==='d'){const xs=[10,45,80,115,150];return `<svg class="hd-path" viewBox="0 0 170 26" aria-hidden="true"><path d="M10 13H80" stroke="var(--teal)" stroke-width="1.5"/><path d="M80 13H160" stroke="var(--edge)" stroke-dasharray="2 3"/>${xs.map((x,i)=>i===2?`<circle cx="${x}" cy="13" r="4" fill="var(--cyan)"/><circle cx="${x}" cy="13" r="8" fill="none" stroke="var(--cyan)"/>`:`<circle cx="${x}" cy="13" r="3" fill="${i===0?'var(--teal)':'var(--hull)'}" stroke="${i===0?'var(--teal)':'var(--edge)'}"/>`).join('')}</svg>`}
 return '';
}
function lessonHTML(v){
 const p='l'+v;
 const rail=`<aside class="lsn-rail" aria-label="Steps in this lesson"><h4>Steps</h4><ol>${STEPS.map((s,i)=>`<li class="${i<1?'done':''}"${i===1?' aria-current="step"':''}>${ico(i<1?'ok':i===1?'now':'ring','')}<span>${s}${i<1?'<span class="sr"> (done)</span>':''}</span></li>`).join('')}</ol></aside>`;
 const side=v==='b'?`<aside class="lsn-side" aria-label="About this lesson"><div><h4>Objective</h4><p class="v">Use an agent as drafter, critic and editor without accepting its agreement as evidence.</p><p style="margin-top:6px">${lvBar(0)} Not started</p></div><div><h4>Agent lab</h4><p><span class="chip t">${ico('term')}[T/C] either</span></p><p style="margin-top:8px">In step 3. About 15 min.</p></div><div><h4>Terms here</h4><p class="v">sycophancy</p></div></aside>`:'';
 return `<article class="lsn v-${v} ticks" aria-labelledby="${p}-h">
  <header class="lsn-hd gridtex">
   <h1 id="${p}-h"><span class="num">U2.3</span>Writing ${hdOrn(v)}</h1>
   <nav class="crumb" aria-label="Breadcrumb"><ol><li>Use</li><li>U2 Your work with agents</li><li aria-current="page">Writing</li></ol></nav>
   <div class="hd-r"><span>Step <span class="num">2</span> of <span class="num">6</span></span><span class="pips" aria-hidden="true"><i class="on"></i><i class="now"></i><i></i><i></i><i></i><i></i></span></div>
  </header>
  <div class="lsn-grid">${rail}
   <div class="plate-wrap"><div class="plate"><div class="prose">
    <span class="stepno">Step 2 of 6</span>
    <h4>Three jobs, three different briefs</h4>
    <p>An agent can do three different jobs on a document. Each needs a different brief.</p>
    <p><strong>Drafter.</strong> Fast at structure and first drafts. Give it the evidence and the reader, not just the topic. Watch for drafts that are longer and more confident than the evidence behind them.</p>
    <p><strong>Critic.</strong> The most useful job, and the one most often done badly. By default a model is a weak critic because of <button class="termb" type="button" aria-expanded="false" aria-controls="${p}-tp">sycophancy</button><span class="term-pop" id="${p}-tp" role="note" hidden><b>Sycophancy</b>A model’s tendency to agree with you, praise your work, or change a correct answer when you push back.</span>: it tends to agree with you, praise your work and back down when you push. You get real criticism by asking for it in a specific shape:</p>
    <ul>
     <li>Give it a <strong>role and a reader</strong>: “You’re the staff engineer who’ll check the estimate.”</li>
     <li>Ask for <strong>objections, ranked</strong>, each quoting the line and the evidence.</li>
     <li>Say <strong>no praise</strong>, and allow fewer: “if there are fewer than five real problems, list fewer.” Otherwise it pads.</li>
     <li>Use a <strong>fresh session</strong>, so it isn’t defending a draft it just wrote.</li>
    </ul>
    <p><strong>Editor.</strong> Good at cutting and restructuring. Constrain it: a word limit, the ask up front, and <strong>every number traceable to a source</strong>. Unconstrained, an edit tends to harden hedges (“may” becomes “will”) and add confident claims nobody checked.</p>
   </div>
   <form class="ck" id="${p}-ck" novalidate>
    <div class="ck-h" aria-hidden="true">Check <span class="w">Objective: writing with agents</span></div>
    <fieldset><legend><span class="sr">Check: </span>${CHECK.q}</legend>
     <div class="opts">${CHECK.o.map((o,i)=>`<label class="op"><input type="radio" name="${p}-ans" value="${i}" id="${p}-o${i}"><span class="key" aria-hidden="true">${'ABCD'[i]}</span><span>${o}</span></label>`).join('')}</div>
    </fieldset>
    <div class="ck-row">
     <fieldset class="conf"><legend>How sure are you?</legend><div class="seg">${['Guess','Unsure','Sure'].map((c,i)=>`<label><input type="radio" name="${p}-cf" value="${c}" id="${p}-c${i}"${i===1?' checked':''}><span>${c}</span></label>`).join('')}</div></fieldset>
     <button class="btn" type="submit">Check answer</button>
    </div>
    <div class="fb" id="${p}-fb" role="status" aria-live="polite"></div>
   </form>
   </div></div>${side}
  </div>
  <div class="stepbar">
   <button class="btn ghost back" type="button" data-msg="Back to step 1: The situation">${ico('back')}<span class="t">Back</span></button>
   <div class="mid"><span class="sp" aria-hidden="true"><i class="on"></i><i class="now"></i><i></i><i></i><i></i><i></i></span><span class="lbl">Step <b>2</b> of 6 · <b>Three jobs, three different briefs</b></span></div>
   <button class="btn solid fwd" type="button" data-msg="Step 3 of 6: Run it">Continue ${ico('go')}</button>
  </div>
 </article>`;
}
function wireLesson(root,v){
 const p='l'+v,f=$('#'+p+'-ck',root),fb=$('#'+p+'-fb',root);
 f.addEventListener('submit',e=>{e.preventDefault();
  const sel=f.querySelector(`input[name="${p}-ans"]:checked`);
  $$('.op',f).forEach(o=>o.classList.remove('right','wrong'));
  if(!sel){fb.className='fb err';fb.innerHTML='Pick an answer first, then check it.';return}
  fb.className='fb';
  const i=+sel.value,cf=f.querySelector(`input[name="${p}-cf"]:checked`).value,ok=i===CHECK.a;
  $$('.op',f)[CHECK.a].classList.add('right');if(!ok)$$('.op',f)[i].classList.add('wrong');
  fb.innerHTML=`<span class="res ${ok?'ok':'no'}">${ico(ok?'ok':'x','')}${ok?'Correct':'Not quite'}</span>${ok?CHECK.ex:CHECK.why[i]+' '+CHECK.ex}${!ok&&cf==='Sure'?'<span class="soon">You were sure, so this one comes back for review sooner.</span>':''}`;
  ok?SND.select():SND.blip(260,.12,.04,'triangle',180);
 });
 const tb=$('.termb',root),tp=$('.term-pop',root);
 const place=()=>{const r=tb.getBoundingClientRect(),pr=tb.closest('.plate').getBoundingClientRect();tp.style.left=Math.max(8,Math.min(r.left-pr.left,pr.width-350))+'px';tp.style.top=(r.bottom-pr.top+8)+'px'};
 tb.closest('.plate').style.position='relative';
 tb.addEventListener('click',()=>{const o=tp.hidden;tp.hidden=!o;tb.setAttribute('aria-expanded',o);if(o)place()});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tp.hidden){e.preventDefault();tp.hidden=true;tb.setAttribute('aria-expanded','false');tb.focus()}});
 $$('.stepbar .btn',root).forEach(b=>b.addEventListener('click',()=>charge(b,b.dataset.msg)));
}

</script>
