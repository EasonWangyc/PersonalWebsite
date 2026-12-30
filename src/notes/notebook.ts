export {};
const el=<T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)!;
const pad=el<HTMLDialogElement>('#notepad');
const lid=el('.lid');
const sheets=el('.sheets');
const list=el('#rows');
const tabs=[...pad.querySelectorAll<HTMLButtonElement>('[data-kind]:is(button)')];
const [prev,next]=pad.querySelectorAll<HTMLButtonElement>('.pagination button');
const covers=[...document.querySelectorAll<HTMLButtonElement>('.notebook')];
const links=[...list.querySelectorAll('a')];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const single=matchMedia('(max-width:760px) and (orientation:portrait), (max-width:760px) and (min-height:546px)');
const size=7;
let source:HTMLElement, group='', kind='notes', page=0, busy=false, closing=false;
function render(){
  const entries=links.filter(a=>!group||a.dataset.group===group);
  const visible=entries.filter(a=>a.dataset.kind===kind);
  const count=Math.max(1,Math.ceil(visible.length/size));
  page=Math.max(0,Math.min(count-1,page));
  tabs.forEach(t=>{
    t.setAttribute('aria-pressed',String(t.dataset.kind===kind));
    t.querySelector('sup')!.textContent=String(entries.filter(a=>a.dataset.kind===t.dataset.kind).length);
  });
  links.forEach(a=>a.hidden=true);
  visible.slice(page*size,(page+1)*size).forEach((a,i)=>{
    a.hidden=false;
    a.querySelector('small')!.textContent=String(page*size+i+1).padStart(2,'0');
  });
  el('#empty').hidden=!!visible.length;
  el('#empty').textContent=kind==='articles'?'这一册还没有技术文章。':'这一册还没有笔记。';
  prev.disabled=page===0;
  next.disabled=page===count-1;
  el('.pagination span').textContent=(page+1)+' / '+count;
  list.scrollTop=0;
  history.replaceState(null,'','#'+(group||'all')+'/'+kind+'/'+(page+1));
}
function copyPage(){
  const copy=el('.contents').cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
  copy.querySelectorAll('.rows [hidden]').forEach(node=>node.remove());
  copy.querySelector('[aria-live]')?.removeAttribute('aria-live');
  return copy;
}
function step(n:number){
  if(busy || sheets.querySelector('.turn') || (n>0?next:prev).disabled)return;
  const old=reduce.matches?null:copyPage();
  const scroll=list.scrollTop;
  const focused=document.activeElement;
  page+=n;
  render();
  if(focused?.matches(':disabled') || !pad.contains(document.activeElement) || list.contains(focused)){
    (next.disabled?prev:next).focus({preventScroll:true});
  }
  if(!old)return;

  // Going back, the previous directory lands on top of the current one.
  const turn=document.createElement('div');
  turn.className='turn';
  turn.inert=true;
  turn.setAttribute('aria-hidden','true');
  const front=n>0?old:copyPage();
  const back=el('.flyleaf').cloneNode(true) as HTMLElement;
  if(n<0)turn.append(old);
  turn.append(front,back);
  sheets.append(turn);
  old.querySelector('.rows')!.scrollTop=scroll;
  const mobile=single.matches;
  const opts:KeyframeAnimationOptions={
    duration:mobile?390:590, easing:'cubic-bezier(.4,.05,.25,1)',
    direction:n>0?'normal':'reverse',fill:'both'
  };
  function rotate(face:HTMLElement,start:number,end:number){
    face.classList.add('moving');
    return face.animate([start,(start+end)/2,end].map((angle,i)=>({
      transform:`perspective(2700px) rotateY(${angle}deg)`,
      filter:i===1?'brightness(.91)':'brightness(1)',
      boxShadow:i===1?'0 3px 12px #35220c24':'0 0 0 #35220c00'
    })),opts);
  }
  if(!mobile)rotate(back,180,0);
  const motion=rotate(front,0,mobile?-95:-180);
  motion.onfinish=motion.oncancel=()=>turn.remove();
}
prev.onclick=()=>step(-1);
next.onclick=()=>step(1);
tabs.forEach(t=>t.onclick=()=>{
  sheets.querySelector('.turn')?.remove();
  kind=t.dataset.kind!;page=0;render();
});
async function swing(reverse:boolean){
  if(reduce.matches||!group)return;
  const a=source.getBoundingClientRect(),b=el('.contents').getBoundingClientRect();
  const offset=single.matches?0:-b.width/2;
  const frames=[
    {transform:`translate(${a.left-b.left}px,${a.top-b.top+(a.height-b.height)/2}px) scale(${a.width/b.width},${a.height/b.height})`,opacity:1},
    {transform:`translateX(${offset}px) scale(1)`,offset:reverse ? .61 : .39,opacity:1},
    {transform:'perspective(1600px) rotateY(-179deg)',opacity:1}
  ];
  const opts={duration:780,easing:'cubic-bezier(.36,.02,.23,1)'};
  lid.hidden=false;
  const paper=[{opacity:0,transform:`translateX(${offset}px)`},{opacity:0,offset:reverse ? .6 : .4,transform:`translateX(${offset}px)`},{opacity:1,transform:'none'}];
  for(const p of sheets.querySelectorAll<HTMLElement>('.contents,.flyleaf'))p.animate(reverse?[...paper].reverse():paper,opts);
  await lid.animate(reverse?frames.reverse():frames,opts).finished;
  lid.hidden=true;
}
async function openBook(book:HTMLElement,restore=false){
  if(pad.open||busy)return;
  source=book;
  group=book.dataset.group||'';
  const [,type,num]=location.hash.split('/');
  kind=restore&&type==='articles'?'articles':'notes';
  page=restore?Number(num||1)-1:0;
  if(!Number.isSafeInteger(page))page=0;
  pad.dataset.group=group;
  el('.flyleaf strong').textContent=group||'Index';
  el('.flyleaf span').textContent=book.querySelector('.case>span')?.textContent||'全部索引';
  lid.hidden=true;
  if(group)lid.replaceChildren(book.querySelector('.case')!.cloneNode(true));
  render();
  pad.showModal();
  busy=true;
  if(group)source.style.visibility='hidden';
  if(!restore)await swing(false);
  busy=false;
  if(closing)closeBook();
}
async function closeBook(){
  if(busy){closing=true;return}
  sheets.querySelector('.turn')?.remove();
  busy=true;
  await swing(true);
  source.style.visibility='';
  pad.close();
  source.focus({preventScroll:true});
  history.replaceState(null,'',location.pathname+location.search);
  busy=closing=false;
}
pad.oncancel=e=>{e.preventDefault();closeBook()};
el('.putback').onclick=closeBook;
pad.onkeydown=e=>{
  if(e.key==='ArrowRight'&&!next.disabled)step(1);
  if(e.key==='ArrowLeft'&&!prev.disabled)step(-1);
};
const all=el('#all');
for(const book of [...covers,all])book.onclick=e=>{e.preventDefault();openBook(book)};
const id=location.hash.slice(1).split('/')[0];
const last=id==='all'?all:covers.find(b=>b.dataset.group===id);
if(last)openBook(last,true);
