'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const root=new URL('.',document.currentScript.src);
const menu=$('#mobileNav'), burger=$('.tn-header__burger');
function toggle(open){
 menu.classList.toggle('is-off',!open);
 menu.classList.toggle('open',open);
 menu.setAttribute('aria-hidden',!open);
 burger.setAttribute('aria-expanded',open);
 burger.setAttribute('aria-label',open?'Close menu':'Open menu');
 document.body.style.overflow=open?'hidden':'';
}
burger.onclick=()=>toggle(!menu.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
window.addEventListener('pageshow',()=>toggle(false));
const topButton=$('.tn-totop');
if(topButton){
 topButton.onclick=()=>window.scrollTo(0,0);
 window.addEventListener('scroll',()=>topButton.toggleAttribute('data-on',scrollY>550))
}
all('.tn-acc__q').forEach(b=>b.onclick=()=>{
 const open=b.getAttribute('aria-expanded')!=='true';
 b.setAttribute('aria-expanded',open);
 b.closest('.tn-acc__item').dataset.open=open;
});
function jump(buttons,panels){
 all(buttons).forEach((b,i)=>b.onclick=()=>all(panels)[i]?.scrollIntoView())
}
jump('.fq-tile','.fq-group');jump('#contents button','.lg-part');
if($('#rot')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 let i=0;setInterval(()=>{$('#rot').textContent=['Bitcoin','Solana','Ethereum','XRP'][++i%4]},3200)
}
const names=['Core','Prime','Private','Elite','Sovereign'],limits=[100,500,1000,2500,10000],fees=[10,7,5,3,0];
const input=$('.pr-calc input'), presets=all('.tn-amount__presets button');
let plan=2;
function calc(){
 const n=Number(input.value.replace(/,/g,''));
 plan=limits.findLastIndex(v=>n>=v);
 $('.pr-calc__plan b').textContent=names[plan]||'Minimum $100';
 all('.pr-calc__facts dd').forEach((d,i)=>d.textContent=plan<0?'—':[(20+5*plan)+' min',[11,11,7,4,1][plan]+' h',[2,2,3,5,12][plan]+' sessions',fees[plan]+'%'][i]);
 presets.forEach((b,i)=>{b.classList.toggle('tn-btn--primary',i===plan);b.classList.toggle('tn-btn--secondary',i!==plan)});
 const badge=$('.tn-plan__head .tn-badge--solid');
 if(badge){badge.hidden=plan<0;if(plan>=0)all('.tn-plan__head')[plan].append(badge)}
 all('.pr-plans .tn-plan').forEach((a,i)=>{if(i===plan)a.dataset.featured='true';else delete a.dataset.featured});
 const c=$('.pr-calc__cta button');if(c)c.disabled=plan<0
}
if(input){
 input.oninput=calc;
 presets.forEach((b,i)=>b.onclick=()=>{input.value=limits[i];calc()});
 const i=names.findIndex(n=>location.hash==='#'+n.toLowerCase());
 if(i>=0)input.value=limits[i];calc()
}
all('button.tn-btn').forEach(b=>{
 if(b.id==='run'||presets.includes(b))return;
 b.onclick=()=>{
 const card=b.closest('.tn-plan'), k=card?all('.tn-plan').indexOf(card):b.closest('#compare')?all('#compare button').indexOf(b):plan;
 location.href=new URL('demo.html?plan='+encodeURIComponent(names[k]||'Private'),root)
 }
});
const coins=all('.bc-coinbtn');
coins.forEach((b,i)=>b.onclick=()=>{
 coins.forEach(a=>a.setAttribute('aria-checked',a===b));
 const net=$('.bc-nets__list');
 net.replaceChildren();const item=document.createElement('p');item.className='sample';
 item.textContent=b.textContent.trim()+' · Example network: '+['Tron','Ethereum','Bitcoin','Ethereum','Solana','BNB Smart Chain','XRP Ledger','Litecoin','Tron','Dogecoin'][i]+'. Preview only. Transfers are disabled.';
 net.append(item)
});
if($('#filters')){
 const rows=all('.hm-live__row');
 ['All',...rows.map(r=>r.querySelector('.hm-live__coin').textContent.trim())].forEach((name,i)=>{
 const b=document.createElement('button');b.className='tn-btn tn-btn--secondary';b.textContent=name;
 b.setAttribute('aria-pressed',i===0);$('#filters').append(b);
 b.onclick=()=>{all('#filters button').forEach(a=>a.setAttribute('aria-pressed',a===b));rows.forEach((r,k)=>r.hidden=!!i&&k!==i-1)}
 })
}
if($('#run')){
 const i=names.indexOf(new URLSearchParams(location.search).get('plan'));if(i>=0)plan=i;
 const balance=limits[plan], label=names[plan]+' · $'+balance.toLocaleString('en-US')+' virtual balance';
 const run=$('#run'),summary=$('#summary'),list=$('.tn-feed__list'),rows=all('.tn-feed__row');
 summary.textContent=label+' · 30 seconds of simulated trades.';
 const clock=$('.tn-timer__value'), pnl=$('.tn-session__big'),meta=all('.tn-session__meta b');
 const facts=all('.tn-session__facts dd');
 facts[0].textContent='$'+balance.toLocaleString('en-US');facts[1].textContent='30 sec';facts[2].textContent=fees[plan]+'%';facts[3].textContent='Demo';
 $('.tn-session__facts dt').textContent='Virtual funds';
 $('.tn-session__foot').textContent='Illustrative figures only. No orders are sent.';
 const title=$('.tn-session__head .tn-eyebrow');if(title)title.textContent=names[plan]+' · 30 sec';
 let timer,elapsed,count,total,best;
 function tick(){
 const left=30-elapsed;
 clock.textContent='00:'+String(left).padStart(2,'0');
 const arc=$('.tn-timer__arc');if(arc){arc.style.strokeDasharray=''+arc.getTotalLength();arc.style.strokeDashoffset=arc.getTotalLength()*elapsed/30}
 if(elapsed&&elapsed%3===0){
 const row=rows[count%rows.length].cloneNode(true),delta=row.querySelector('.tn-delta');
 const cents=Math.round(balance*[.12,-.18,.06,.09,-.16,.04,-.07,.08,-.02,.03][count]);
 total+=cents;count++;
 delta.textContent=(cents<0?'−':'+')+'$'+(Math.abs(cents)/100).toFixed(2);
 delta.className='tn-delta tn-delta--'+(cents<0?'down':'up');
 row.querySelector('.tn-feed__time').textContent='00:'+String(elapsed).padStart(2,'0');
 best=Math.max(best,parseFloat(row.querySelector('.tn-feed__spread').textContent));
 list.prepend(row);
 }
 pnl.textContent=(total<0?'−':total>0?'+':'')+'$'+(Math.abs(total)/100).toFixed(2);
 meta[0].textContent=count;meta[1].textContent=best.toFixed(2)+'%';
 if(!left){
 clearInterval(timer);timer=null;run.textContent='Replay demo';
 summary.textContent='Session complete · '+count+' simulated trades · Gross P&L '+pnl.textContent;
 $('.tn-session__head .tn-badge').textContent='Finished'
 }
 elapsed++
 }
 run.onclick=()=>{
 if(timer){clearInterval(timer);timer=null;run.textContent='Resume demo';return}
 if(run.textContent!=='Resume demo'){
 $('#waiting').hidden=true;$('#stage').hidden=false;list.replaceChildren();elapsed=count=total=best=0;
 $('.tn-session__head .tn-badge').textContent='Demo';summary.textContent=label+' · Simulated trades';tick()
 }
 run.textContent='Pause demo';timer=setInterval(tick,1000)
 }
}
if($('#session .hm-demo')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const frame=$('#session .hm-demo'), clock=frame.querySelector('.tn-timer__value'),arc=frame.querySelector('.tn-timer__arc'),feed=frame.querySelector('.tn-feed__list');
 let seconds=994;
 setInterval(()=>{
  if(document.hidden||frame.getBoundingClientRect().bottom<0||frame.getBoundingClientRect().top>innerHeight)return;
  seconds=seconds>1?seconds-1:994;
  clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  arc.style.strokeDashoffset=arc.getTotalLength()*(1-seconds/1800);
  if(seconds%5===0&&feed.lastElementChild){
   feed.prepend(feed.lastElementChild);
   feed.firstElementChild.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:450})
  }
 },1000)
}
