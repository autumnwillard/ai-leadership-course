<script>
"use strict";
document.documentElement.lang=document.documentElement.lang||"en";
/* ---- the real course (docs/TOC.md v2): 6 blocks, 16 module groups, 74 lessons, 27 labs ---- */
const L=(t,lab)=>({t,lab:lab||null});
const BLOCKS=[
 {id:'use',name:'Use',mods:[
  {c:'U0',n:'Start here',ls:[L('What changed in the last 6 months'),L('Diagnostic')]},
  {c:'U1',n:'Agent craft',ls:[L('The agent loop, felt','T'),L('Goal + a way to check it','T'),L('Context that persists','T'),L('Plan first, then execute','T'),L('Off the rails','T'),L('Review output fast','T')]},
  {c:'U2',n:'Your work with agents',ls:[L('Research and synthesis','T'),L('Data analysis','T'),L('Writing','T/C'),L('MCP in practice','T'),L('Package it','T')]},
  {c:'U3',n:'Scaling yourself',ls:[L('The trust ladder'),L('Two agents at once','T'),L('Hooks','T'),L('The overnight contract, small','T'),L('Debug a bad session','T')]}]},
 {id:'judge',name:'Judge',mods:[
  {c:'J1',n:'Concepts that drive decisions',ls:[L('Tiers, effort and the dial'),L('The four levers'),L('Decode the meeting')]},
  {c:'J2',n:'Tools, vendors and hype',ls:[L('Reading claims'),L('Agent washing'),L('The vendor call'),L('Your personal eval set','T'),L('Tool sprawl')]},
  {c:'J3',n:'Should this be AI?',ls:[L('AI / not AI / AI + human'),L('The autonomy spectrum'),L('When your team proposes X'),L('What a credible plan contains'),L('Build, compose or buy')]},
  {c:'J4',n:'Cost and impact',ls:[L('Why the bill rose'),L('Metrics that resist gaming'),L('The misleading dashboard','T'),L('Budgets, caps and tier defaults'),L('Exec Q&A')]},
  {c:'J5',n:'Risk and governance',ls:[L('Inject your own agent','T'),L('Permissions and sandboxing'),L('Data and shadow AI'),L('Regulation (Nov 2026)'),L('A one-page AI policy')]}]},
 {id:'lead',name:'Lead',mods:[
  {c:'L1',n:'Leading adoption',ls:[L('Adoption is social'),L('Show your session'),L('Ship the shared asset','T'),L('Hard conversations','C'),L('Hiring and roles'),L('Staying current')]}]},
 {id:'eng',name:'Engineering',mods:[
  {c:'E1',n:'Piloting coding agents',ls:[L('Pair, delegate, automate'),L('Designing a fair bake-off'),L('Making the call'),L('Case: the budget blown in 4 months')]},
  {c:'E2',n:'Team workflows that work',ls:[L('Same ticket, twice','T'),L('The repo is the interface','T'),L('Task fit at team scale'),L('Practices that transfer')]},
  {c:'E3',n:'Review, quality and security',ls:[L('When PR volume triples'),L('Compile a review comment','T'),L('Risk-classified review lanes'),L('Agent security controls'),L('Postmortem')]}]},
 {id:'prod',name:'Product',mods:[
  {c:'P1',n:'Prototyping to learn',ls:[L('Prototype or write?'),L('Build one','T/C'),L('The prototype escaped')]},
  {c:'P2',n:'Specs agents can execute',ls:[L('A PRD slice with acceptance checks','T')]},
  {c:'P3',n:'Shipping AI features',ls:[L('How much autonomy?'),L('Defining “good”'),L('Read the outputs'),L('A 20-case eval with an agent grader','T'),L('When it’s wrong, and launch-or-not')]}]},
 {id:'cap',name:'Capstones',mods:[
  {c:'C',n:'Capstones',ls:[L('Agent-run workflow','T'),L('The PR flood'),L('The “mostly fine” feature'),L('Vendor bake-off'),L('The CEO “10x” memo')]}]}
];
/* learner state: U0 + U1 done, U2.1 done, U2.2 open, in U2.3 at step 2 of 6 */
const DONE=new Set(['U0.1','U0.2','U1.1','U1.2','U1.3','U1.4','U1.5','U1.6','U2.1']);
const CUR='U2.3', NEXTLAB='U2.4';
const DUE={'U1.2':'u1.brief','U1.5':'u1.recover','U2.1':'u2.research'};
const LESSONS=[];
BLOCKS.forEach((b,bi)=>b.mods.forEach((m,mi)=>m.ls.forEach((l,li)=>{
 const id=m.c+'.'+(li+1);
 LESSONS.push(Object.assign(l,{id,b:b.id,bi,m:m.c,mi,li,mod:m,st:DONE.has(id)?'done':id===CUR?'now':'ahead',due:!!DUE[id]}));
})));
const TOTAL=LESSONS.length, NDONE=DONE.size, LABS=LESSONS.filter(l=>l.lab), LABSDONE=LABS.filter(l=>l.st==='done').length;
const blockStats=BLOCKS.map(b=>{const ls=LESSONS.filter(l=>l.b===b.id);return{id:b.id,name:b.name,n:ls.length,d:ls.filter(l=>l.st==='done').length}});
const MASTERY=[ // U1 objectives, level 0..4
 {id:'u1.loop',s:'Loop',t:'Describe a session as a loop of reading, acting and checking',lv:4},
 {id:'u1.brief',s:'Brief',t:'Write a brief with a goal and a way to check it',lv:3},
 {id:'u1.context',s:'Context',t:'Use CLAUDE.md for rules you’d otherwise repeat',lv:3},
 {id:'u1.plan',s:'Plan',t:'Get a plan approved before execution',lv:2},
 {id:'u1.recover',s:'Recover',t:'Notice a session going off the rails and recover',lv:1},
 {id:'u1.review',s:'Review',t:'Review output by demanding evidence and reading diffs',lv:2}];
const LV=['Not started','Attempted','Familiar','Proficient','Mastered'];
const REVIEWS=[
 {from:'U1.5',obj:'Recover',q:'The agent has edited the same test file four times and the tests now pass. What do you check first?',when:'Overdue 1 day',note:'You answered Sure and missed, so it came back early'},
 {from:'U1.2',obj:'Brief',q:'Before a 40-minute run, what do you ask the agent to restate?',when:'Due today'},
 {from:'U2.1',obj:'Research',q:'A synthesis quotes a customer you can’t find in any transcript. What next?',when:'Due today'}];
const WEEK=[{d:'Mon',m:14},{d:'Tue',m:22},{d:'Wed',m:0},{d:'Thu',m:11,today:true},{d:'Fri',m:0},{d:'Sat',m:0},{d:'Sun',m:0}];
const RHYTHM={done:3,goal:4,mins:47};
const QUIZ={mod:'U1',score:9,of:10,pass:8};
const STEPS=['The situation','Three jobs, three different briefs','Run it','Sycophancy: the tells','Check yourself','Take this with you'];
const byId=id=>LESSONS.find(l=>l.id===id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg';
const ico=(id,cls='ico')=>`<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${id}"/></svg>`;
const labTag=l=>l.lab==='C'?'[C] chat':l.lab==='T/C'?'[T/C] either':'[T] terminal';
const lvBar=lv=>`<span class="lvl${lv===4?' m4':''}" aria-hidden="true">${[1,2,3,4].map(i=>`<i class="${i<=lv?'on':''}"></i>`).join('')}</span>`;

/* ---- sound: off by default, tiny synthesized blips ---- */
const SND={on:false,ctx:null,
 init(){if(!this.ctx){try{this.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){this.ctx=null}}},
 blip(f=1900,d=.035,g=.035,type='sine',f2){if(!this.on||!this.ctx)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),a=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.005);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(this.ctx.destination);o.start(t);o.stop(t+d+.02)},
 hover(){this.blip(2300,.03,.02)},
 select(){this.blip(320,.22,.05,'triangle',1250);setTimeout(()=>this.blip(1650,.06,.03),210)},
 boot(){this.blip(140,.5,.04,'sine',880)}};

const motionOK=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.documentElement.dataset.motion!=='off';
let toastT;
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600)}
/* charge then confirm: the shared "select" ritual */
function charge(el,msg,then){
 SND.select();
 el.classList.remove('charging','charged');void el.offsetWidth;
 el.classList.add('charging');
 const done=()=>{el.classList.remove('charging');el.classList.add('charged');setTimeout(()=>el.classList.remove('charged'),520);if(msg)toast(msg);if(then)then()};
 if(motionOK())setTimeout(done,430);else done();
}
const MINS={U0:10,U1:15,U2:15,U3:10,J1:15,J2:10,J3:10,J4:10,J5:10,L1:15,E1:15,E2:15,E3:10,P1:15,P2:25,P3:15,C:25};
LESSONS.forEach(l=>l.min=MINS[l.m]);
/* latest diagnostic reading (U0.2 is done; these readings are sample values) */
const DIAG={U2:'start',J4:'prioritize',J5:'prioritize',J1:'skip'};
const MODM={U0:{t:'No objectives',lv:null},U1:{t:'3 of 6 Proficient or better',lv:3},U2:{t:'1 of 5 started',lv:1}};
const modMastery=c=>MODM[c]||{t:'Not started',lv:0};
const ANSWERS=['Whether it changed the tests to make them pass. Read the test file’s diff before you trust the green run. Rewriting the check is test-gaming.','The goal and how it will check the result. “Restate the brief: what are you doing, and how will you know it worked?”','Treat the quote as fabricated until you find its source. Ask for the file and line, then open the transcript yourself.'];
function wireChg(root){$$('.chg',root).forEach(b=>{if(b._w)return;b._w=1;b.addEventListener('click',()=>{const to=b.dataset.go;charge(b,to?null:b.dataset.msg,to?()=>go(to,b.dataset.arg):null)})})}
const diagChip=c=>DIAG[c]==='start'?`<span class="chip dg st">${ico('flag')}Start here</span>`:DIAG[c]==='prioritize'?`<span class="chip dg pr">${ico('flag')}Prioritize</span>`:DIAG[c]==='skip'?`<span class="chip dg sk">${ico('skip')}Suggested skip</span>`:'';
</script>
