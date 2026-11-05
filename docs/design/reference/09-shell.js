<script>
/* ================= SHELL: screens, transitions, back, Esc ================= */
const SCR={home:{c:[]},map:{c:[['Course map']]},lesson:{c:[['Course map','map'],['U2.3 Writing']]},review:{c:[['Review']]}};
const BUILT={},STACK=[],RET={};let CUR_S=null,BUSY=false;
const BUILD={home:()=>buildHome(),map:()=>buildMap(),review:()=>buildReview(),lesson:()=>{const s=$('#stage-lesson');s.innerHTML=lessonHTML('a');wireLesson(s,'a');const h=$('#la-h');h.tabIndex=-1}};
function ensureS(n){if(!BUILT[n]){BUILT[n]=1;BUILD[n]()}}
function crumbs(n){const c=SCR[n].c;$('#crumbs').innerHTML=(c.length?`<li><a href="#home" data-nav="home">Starboard</a></li>`:`<li><span aria-current="page">Starboard</span></li>`)+c.map((x,i)=>i<c.length-1?`<li><a href="#${x[1]}" data-nav="${x[1]}">${x[0]}</a></li>`:`<li><span aria-current="page">${x[0]}</span></li>`).join('');
 $$('#crumbs [data-nav]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const t=a.dataset.nav,i=STACK.lastIndexOf(t);if(i>=0)STACK.length=i;go(t,null,true)}));$('#back').hidden=n==='home'}
function focusScreen(n){const t=RET[n]&&document.body.contains(RET[n])?RET[n]:n==='home'?$('.mi.on'):n==='map'?$('.blk[aria-pressed="true"]')||$('#h-map'):n==='review'?$('#h-review'):$('#la-h');t&&t.focus({preventScroll:true})}
function swap(from,to,n,arg,fwd){
 const show=()=>{if(from)from.hidden=true;to.hidden=false;scrollTo(0,0);if(n==='map'&&arg==='labs'){MAP.labs=true;window.setLabs&&setLabs()}if(from)focusScreen(n);if(n==='home')bootHome()};
 if(!motionOK()||!from){show();if(from&&!motionOK()){to.animate([{opacity:0},{opacity:1}],{duration:140})}BUSY=false;return}
 const w=$('#wipe i');
 w.animate([{transform:'scaleX(0)',opacity:1},{transform:'scaleX(1)',opacity:1,offset:.45},{transform:'scaleX(1)',opacity:0}],{duration:560,easing:'cubic-bezier(.16,1,.3,1)'});
 const out=from.animate([{clipPath:'inset(0 0 0 0)',opacity:1},{clipPath:'inset(50% 0 50% 0)',opacity:.4}],{duration:180,easing:'ease-in'});
 out.onfinish=()=>{show();to.animate([{clipPath:'inset(50% 0 50% 0)',filter:'brightness(1.8)'},{clipPath:'inset(0 0 0 0)',filter:'brightness(1)'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)'});BUSY=false};
}
function go(n,arg,isBack){
 if(n==='progress'){if(CUR_S!=='home')go('home');setTimeout(()=>{const d=$('#deck');d.scrollIntoView({behavior:motionOK()?'smooth':'auto',block:'center'});d.classList.add('lit');d.focus({preventScroll:true});setTimeout(()=>d.classList.remove('lit'),1800)},motionOK()?620:0);return}
 if(!SCR[n]||BUSY)return;
 if(n===CUR_S){if(n==='map'&&arg==='labs'){MAP.labs=true;setLabs()}return}
 ensureS(n);BUSY=true;
 const from=CUR_S?$('#s-'+CUR_S):null,to=$('#s-'+n);
 if(CUR_S&&!isBack){STACK.push(CUR_S);RET[CUR_S]=document.activeElement}
 CUR_S=n;crumbs(n);
 try{history.replaceState(null,'','#'+n)}catch(e){}
 swap(from,to,n,arg,!isBack);
 SND.blip(isBack?900:1400,.05,.025);
}
function back(){if(CUR_S==='home')return;const p=STACK.pop()||'home';go(p,null,true)}
$('#back').addEventListener('click',back);
$('.brand').addEventListener('click',e=>{e.preventDefault();STACK.length=0;go('home',null,true)});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;if(document.querySelector('.boot-ov:not([hidden])'))return;back()});
function bootHome(){boot('home')}
function boot(id,force){
 const st=$('#stage-'+id),ov=st&&$('.boot-ov',st);if(!ov)return;
 let seen=false;try{seen=sessionStorage.getItem('sb5-boot')==='1'}catch(e){}
 if((seen&&!force)||!motionOK())return;
 try{sessionStorage.setItem('sb5-boot','1')}catch(e){}
 const host=ov.parentElement;ov.hidden=false;ov.removeAttribute('aria-hidden');$('.bl',ov).setAttribute('aria-hidden','true');
 host.classList.remove('booting');void host.offsetWidth;host.classList.add('booting');SND.boot();
 const skip=$('.skip',ov);skip.tabIndex=0;
 let t;const end=()=>{clearTimeout(t);host.classList.remove('booting');ov.hidden=true;ov.setAttribute('aria-hidden','true');skip.tabIndex=-1;document.removeEventListener('keydown',onKey,true);ov.removeEventListener('click',end)};
 const onKey=e=>{if(e.key==='Tab')return;e.key==='Escape'&&e.preventDefault();end()};
 document.addEventListener('keydown',onKey,true);ov.addEventListener('click',end);t=setTimeout(end,1500);
}
function setTog(b,on){b.setAttribute('aria-pressed',on)}
$('#tg-sound').addEventListener('click',e=>{SND.on=!SND.on;if(SND.on){SND.init();SND.ctx&&SND.ctx.resume&&SND.ctx.resume();SND.hover()}setTog(e.currentTarget,SND.on)});
$('#tg-motion').addEventListener('click',e=>{const off=document.documentElement.dataset.motion==='off';document.documentElement.dataset.motion=off?'on':'off';setTog(e.currentTarget,off)});
if(matchMedia('(prefers-reduced-motion: reduce)').matches){const b=$('#tg-motion');setTog(b,false);b.disabled=true;b.title='Your system asks for reduced motion'}
$('#tg-day').addEventListener('click',e=>{const on=!document.documentElement.classList.contains('day');document.documentElement.classList.toggle('day',on);setTog(e.currentTarget,on);SND.hover()});
document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('paused',document.hidden));
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(SCR[h]&&h!==CUR_S)go(h)});
const h0=(location.hash||'').slice(1);
ensureS('home');
if(SCR[h0]&&h0!=='home'){try{sessionStorage.setItem('sb5-boot','1')}catch(e){}CUR_S='home';$('#s-home').hidden=true;STACK.push('home');CUR_S=null;go(h0)}else go('home');
</script>
