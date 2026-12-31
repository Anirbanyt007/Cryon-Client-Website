'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const header = $('header');
const toggle = $('#toggle');
const links = all('nav a');
function menu(open) {
  header.classList.toggle('open',open);
  toggle.setAttribute('aria-expanded',open);
}
toggle.addEventListener('click',()=>menu(!header.classList.contains('open')));
document.addEventListener('click',e=>{if(!toggle.contains(e.target)) menu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && header.classList.contains('open')) {menu(false);toggle.focus()}
});
function updateNav() {
  header.classList.toggle('solid',scrollY>30);
  const current = links.filter(a=>$(a.hash).getBoundingClientRect().top<=innerHeight*.32).pop();
  for(const a of links){
    if(a===current) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll',updateNav,{passive:true});
updateNav();
const theme=$('#theme');
theme.addEventListener('click',()=>{
  const light=document.body.classList.toggle('light');
  theme.setAttribute('aria-label',light?'Switch to dark theme':'Switch to light theme');
});
const drops=all('.drop');
function expand(drop,open){
 drop.classList.toggle('open',open);
 drop.querySelector('.arrow').setAttribute('aria-expanded',open);
}
for(const drop of drops){
 const arrow=drop.querySelector('.arrow');
 arrow.addEventListener('click',()=>expand(drop,!drop.classList.contains('open')));
 drop.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse')expand(drop,true)});
 drop.addEventListener('pointerleave',()=>{if(!drop.matches(':focus-within'))expand(drop,false)});
 drop.addEventListener('focusout',ev=>{if(!drop.contains(ev.relatedTarget))expand(drop,false)});
 document.addEventListener('click',ev=>{if(!arrow.contains(ev.target))expand(drop,false)});
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')drops.forEach(d=>expand(d,false))});
const captions=[
 ['Sleek','User Interface','Start a world or join a server directly from the Minecraft main menu.'],
 ['Fabric','Launcher','Pick a profile for your Minecraft version. Your active account and selected profile appear together on the Play screen.'],
 ['Custom','HUD Options','Choose from 60 modules and move them around your screen in the HUD editor.'],
 ['Your','Mod Settings','Search for mods, resource packs and shaders. Filter results by loader and release channel.'],
];
const tabs=all('.tabs button:not([disabled])');
function zoom(src){
 const shot=$('#zoom .shot');
 shot.className='shot '+src;
 shot.setAttribute('aria-label',src+' preview');
 $('#zoom').showModal();
}
$('.preview').addEventListener('click',()=>zoom('launcher'));
function carousel(el,featured){
 const track=el.querySelector('.track');
 const slides=[...track.children],dots=[...el.querySelectorAll('.dots button')];
 const n=slides.length;
 let active=0,start=null;
 function select(index){
   active=(index+n)%n;
   slides.forEach((slide,i)=>{
     let diff=(i-active+n)%n;
     if(diff>n/2)diff-=n;
     slide.style.setProperty('--offset',diff);
     slide.classList.toggle('current',diff===0);
     slide.classList.toggle('far',Math.abs(diff)>1);
     slide.tabIndex=diff===0?0:-1;
     slide.setAttribute('aria-hidden',diff!==0);
     dots[i].setAttribute('aria-pressed',diff===0);
     if(featured)tabs[i].setAttribute('aria-pressed',diff===0);
   });
   if(featured){
     const [title,word,body]=captions[active];
     $('.caption h2').firstChild.nodeValue=title+' ';
     $('.caption b').textContent=word;
     $('.caption p').textContent=body;
     if(!motion.matches)$('.caption').animate([{opacity:.1,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:350});
   }
 }
 slides.forEach((slide,i)=>{
   slide.addEventListener('click',()=>{if(i===active)zoom(slide.classList[1]);else select(i)});
   dots[i].addEventListener('click',()=>select(i));
   if(featured)tabs[i].addEventListener('click',()=>select(i));
 });
 el.querySelector('.prev').addEventListener('click',()=>select(active-1));
 el.querySelector('.next').addEventListener('click',()=>select(active+1));
 el.addEventListener('keydown',e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();select(active+(e.key==='ArrowLeft'?-1:1));slides[active].focus({preventScroll:true});
   }
 });
 track.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
 track.addEventListener('touchend',e=>{
   if(!start)return;
   const dx=e.changedTouches[0].clientX-start.clientX;
   if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY)){
     e.preventDefault();select(active+(dx>0?-1:1));
   }
   start=null;
 },{passive:false});
 select(0);
 return select;
}
carousel($('#gallery'),true);
carousel($('#launcher-gallery'),false);
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
     entry.target.classList.add('revealed');observer.unobserve(entry.target);
   }
 });
 all('article,.cta').forEach(el=>observer.observe(el));
}
all('dialog').forEach(d=>{
  d.querySelector('.close').addEventListener('click',()=>d.close());
  d.addEventListener('click',e=>{
    const rect=d.getBoundingClientRect();
    if(e.target===d && (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom))d.close();
  });
});

const file=$('#file'), statusEl=$('#check output'), expected=$('#check code').textContent;
let request=0;
all('.verify').forEach(btn=>btn.addEventListener('click',()=>$('#check').showModal()));
$('#check').addEventListener('close',()=>{request++;file.value='';statusEl.textContent=''});
file.addEventListener('change',async()=>{
  const selection=++request;
  const chosen=file.files[0];
  statusEl.textContent='';
  if(!chosen)return;
  statusEl.classList.add('error');
  if(chosen.size!==56763738){
    statusEl.textContent='Size mismatch. Do not run this file. Download the full v0.11.37 installer from GitHub.';
    return;
  }
  statusEl.classList.remove('error');
  statusEl.textContent='Checking SHA-256…';
  try{
    const data=await crypto.subtle.digest('SHA-256',await chosen.arrayBuffer());
    if(selection!==request)return;
    const digest=Array.from(new Uint8Array(data),n=>n.toString(16).padStart(2,'0')).join('');
    const match=digest===expected;
    statusEl.classList.toggle('error',!match);
    statusEl.textContent=match?'Checksum matches the full v0.11.37 release.':'Checksum mismatch. Do not run this file.';
  }catch{
    if(selection!==request)return;
    statusEl.classList.add('error');
    statusEl.textContent='Could not verify. Use a browser with Web Crypto over HTTPS or compare the checksum manually.';
  }
});
$('.help').addEventListener('click',()=>$('#support').showModal());
if(location.hash==='#support') $('#support').showModal();
