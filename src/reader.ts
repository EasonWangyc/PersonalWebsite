const get = <T extends HTMLElement=HTMLElement>(selector:string) => document.querySelector<T>(selector)!;
const reader=get<HTMLDialogElement>('#reader');
const zoom=get<HTMLDialogElement>('#zoom');
const stage=get('.stage');
const spread=get('.spread');
const volume=get('.volume');
const cover=get('.cover');
const openBook=get('#openBook');
const paging=get('#paging');
const closeBook=get('#closeBook');
const [prev,next]=paging.querySelectorAll('button');
let templates=get<HTMLTemplateElement>('#leaves').content.children;
const portrait=matchMedia('(max-aspect-ratio: 1/1)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let source:HTMLButtonElement;
let page=0;
let zoomedPage:number|null=null;
let zoomedArt:string|null=null;
let reading=false;
let busy=false;
let pending:'back'|'return'|null=null;

// Each index is a printed page. The panorama occupies two facing pages.
let layout:number[]=[];
const stops=()=>layout.map((_,i)=>i).filter(i=>portrait.matches?layout[i]!==layout[i-1]:i%2===0);
const position=()=>stops().indexOf(page);
function leaf(i:number){
  const node=templates[layout[i]].cloneNode(true) as HTMLElement;
  node.classList.toggle('leftPage',i%2===0);
  node.querySelectorAll<HTMLElement>('[data-art]').forEach(button=>button.onclick=()=>enlarge(button));
  return node;
}
function render(){
  if(!reading) return;
  if(!portrait.matches) page-=page%2;
  spread.replaceChildren(leaf(page));
  if(!portrait.matches) spread.append(leaf(page+1));
  prev.disabled=page===0;
  next.disabled=position()===stops().length-1;
  const pair=!portrait.matches||layout[page]===layout[page+1];
  if(!source.dataset.photo) get('.readerTop span').textContent='FUJI　 /　'+(spread.firstElementChild as HTMLElement).dataset.mode;
  get('#paging span').textContent=(page+1)+(pair?'–'+(page+2):'')+' / '+layout.length;
}
portrait.onchange=()=>{
  if(busy) return;
  // Preserve the illustrated page when the zoom layer hides a layout change.
  if(zoom.open && zoomedPage!==null)
    page=layout.indexOf(layout[zoomedPage]);
  render();
};
async function run(action:()=>Promise<void>){
  if(busy) return;
  busy=true;
  try {await action()} finally {
    busy=false;
    if(reading && (portrait.matches !== (spread.children.length===1))) render();
    const queued=pending;
    pending=null;
    if(queued && reader.open) back(queued==='return');
  }
}
async function motion(el:HTMLElement,frames:Keyframe[],duration:number){
  if(reduced.matches) return;
  await el.animate(frames,{duration,easing:'cubic-bezier(.38,.06,.18,1)'}).finished;
}
function flight(reverse=false){
  const from=source.getBoundingClientRect(), to=stage.getBoundingClientRect();
  const x=from.right-to.left, y=from.top+from.height/2-to.top-to.height/2;
  const scale=from.height/to.height;
  const frames=[
    {transform:`translate(${x}px,${y}px) scale(${scale}) perspective(1700px) rotateY(90deg)`},
    {transform:`translate(${x*.86}px,${y*.78-23}px) scale(${scale*1.15}) perspective(1700px) rotateY(81deg)`,offset:reverse ? .7 : .3},
    {transform:'translate(0,0) scale(1) perspective(1700px) rotateY(0deg)'}
  ];
  return motion(volume,reverse?frames.reverse():frames,760);
}
export function pullBook(book:HTMLButtonElement){
  if(reader.open||busy) return;
  source=book;
  const image=get<HTMLImageElement>('.cover img');
  const slug=book.dataset.photo;
  const template=get<HTMLTemplateElement>(slug?'#book-'+slug:'#leaves');
  templates=template.content.children;
  layout=Array.from(templates).flatMap((el,i)=>el.classList.contains('wide')?[i,i]:[i]);
  if(slug){
    const title=template.dataset.title!;
    const first=template.content.querySelector('img')!;
    image.src=first.src;
    image.alt=first.alt;
    image.width=first.width;
    image.height=first.height;
    cover.classList.add('photo-cover');
    get('.coverTitle small').textContent='VOL. '+template.dataset.volume;
    get('.coverTitle strong').textContent=title;
    get('.coverTitle i').textContent='';
    get('.readerTop span').textContent=title+'　/　摄影预览';
    reader.setAttribute('aria-label',title+'画册');
    cover.setAttribute('aria-label','翻开'+title+'画册');
  }else if(!image.src) image.src=image.dataset.src!;
  page=0;
  get('.binding').replaceChildren(book.querySelector('svg')!.cloneNode(true));
  reader.showModal();
  source.style.visibility='hidden';
  openBook.focus();
  run(()=>flight());
}

// The moving sheet has two independent faces. The next stationary page
// is exposed underneath it as it crosses the gutter.
async function flip(front:HTMLElement,backFace:HTMLElement,reverse:boolean,opening=false){
  const sheet=document.createElement('div');
  sheet.className='turn';
  for(const [i,node] of [front,backFace].entries()){
    const side=document.createElement('div');
    side.className=i?'face back':'face';
    side.append(node);
    sheet.append(side);
  }
  sheet.inert=true;
  stage.append(sheet);
  const single=portrait.matches;
  const frames=[0,.25,.5,.75,1].map(t=>{
    const shift=single?0:opening?50*t:50;
    return {transform:`translateX(${shift}%) perspective(1750px) rotateY(${-180*t}deg)`,
      filter:`brightness(${1-.21*Math.sin(Math.PI*t)})`};
  });
  // Filters flatten preserve-3d when applied to the sheet itself.
  for(const face of sheet.children) if(!reduced.matches)
    face.animate(frames.map(({filter})=>({filter})),{duration:600});
  if(opening&&!single) {
    spread.classList.add('folding');
    const positions=[{transform:'translateX(-25%)'},{transform:'translateX(0)'}];
    void motion(spread,reverse?positions.reverse():positions,600);
  }
  try {await motion(sheet, (reverse?frames.reverse():frames).map(({transform})=>({transform})),600)}
  finally {sheet.remove();spread.classList.remove('folding')}
}
function open(){
  if(reading) return;
  run(async()=>{
    reading=true;
    render();
    volume.hidden=true;
    openBook.hidden=true;
    paging.hidden=false;
    const left=spread.firstElementChild as HTMLElement;
    if(!portrait.matches) left.style.visibility='hidden';
    await flip(cover.cloneNode(true) as HTMLElement,leaf(page),false,true);
    left.style.visibility='';
    (next.disabled?closeBook:next).focus();
  });
}
function turn(delta:number){
  const target=stops()[position()+delta];
  if(!reading||target===undefined||zoom.open) return;
  run(async()=>{
    const old=page;
    page=target;
    render();
    const reverse=delta<0;
    const single=portrait.matches;
    if(!single){
      spread.children[reverse?1:0].replaceWith(leaf(old+(reverse?1:0)));
    } else if(reverse){
      spread.replaceChildren(leaf(old));
    }
    const right=(reverse?target:old)+(single?0:1);
    await flip(leaf(right),leaf(reverse?old:target),reverse);
    render();
    if(document.activeElement===document.body || document.activeElement===reader) (next.disabled?prev:next).focus();
  });
}
async function shut(){
  if(!reading) return;
  reading=false;
  if(!source.dataset.photo) get('.readerTop span').textContent='FUJI　 /　插画样书';
  const left=spread.firstElementChild as HTMLElement;
  if(!portrait.matches) left.style.visibility='hidden';
  await flip(cover.cloneNode(true) as HTMLElement,leaf(page),true,true);
  spread.replaceChildren();
  volume.hidden=false;
  paging.hidden=true;
  openBook.hidden=false;
  openBook.focus();
}
function back(all=false){
  if(zoom.open){zoom.close();return}
  if(busy){if(pending!=='return') pending=all?'return':'back';return}
  run(async()=>{
    const returnNow=all||!reading;
    await shut();
    if(!returnNow) return;
    await flight(true);
    source.style.visibility='';
    reader.close();
    source.focus({preventScroll:true});
  });
}
function enlarge(node:HTMLElement){
  if(zoom.open) return;
  if(busy) return;
  zoomedPage=page+Math.max(0,Array.from(spread.children).indexOf(node.closest('.leaf')!));
  zoomedArt=node.dataset.art??null;
  const art=node.querySelector('img')!.cloneNode(true) as HTMLImageElement;
  if(art.dataset.large){
    const fallback=art.src;
    art.onerror=()=>{art.onerror=null;art.src=fallback};
    art.src=art.dataset.large;
  }
  const frame=get('#zoom div');
  frame.style.setProperty('--fit',96*Number(art.getAttribute('width'))/Number(art.getAttribute('height'))+'dvh');
  frame.className='';
  frame.replaceChildren(art);
  zoom.showModal();
  zoom.scrollTo(0,0);
  frame.onclick=e=>{
    const box=frame.getBoundingClientRect();
    frame.classList.toggle('large');
    zoom.scrollTo((e.clientX-box.left)/box.width*frame.clientWidth-e.clientX,
      (e.clientY-box.top)/box.height*frame.clientHeight-e.clientY);
  };
}
get('#zoom button').onclick=()=>zoom.close();
zoom.onclick=e=>{if(e.target===zoom) zoom.close()};
zoom.oncancel=e=>{e.preventDefault();zoom.close()};
zoom.addEventListener('close',()=>{
  if(zoom.open) return;
  // A viewport change may have replaced the original focused print.
  if(reader.open && reading){
    const art=Array.from(spread.querySelectorAll<HTMLElement>('[data-art]'))
      .find(node=>node.dataset.art===zoomedArt);
    const fallback=next.disabled?(prev.disabled?closeBook:prev):next;
    (art??fallback).focus({preventScroll:true});
  }
  zoomedPage=null;
  zoomedArt=null;
});
cover.onclick=openBook.onclick=open;
get('#returnBook').onclick=()=>back(true);
closeBook.onclick=()=>back();
prev.onclick=()=>turn(-1);
next.onclick=()=>turn(1);
reader.oncancel=e=>{e.preventDefault();back()};
reader.onkeydown=e=>{
  if(zoom.open||e.altKey||e.ctrlKey||e.metaKey) return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();
    if(reading) turn(e.key==='ArrowRight'?1:-1);
    else if(e.key==='ArrowRight') open();
  }
};
let start: number[]|undefined;
let mouseX:number|undefined;
spread.onpointerdown=e=>{
  if(e.pointerType==='mouse' && e.button===0 && !busy) mouseX=e.clientX;
};
reader.onpointerup=e=>{
  if(mouseX===undefined || e.pointerType!=='mouse') return;
  const dx=e.clientX-mouseX;
  mouseX=undefined;
  if(Math.abs(dx)>48){
    // A drag ending on an illustration must not also open the zoom layer.
    reader.addEventListener('click',blockClick,{capture:true,once:true});
    setTimeout(()=>reader.removeEventListener('click',blockClick,true),0);
    turn(dx<0?1:-1);
  }
};
function blockClick(e:MouseEvent){e.stopPropagation()}
reader.onpointercancel=()=>{mouseX=undefined};
spread.addEventListener('touchstart',e=>{
  start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:undefined;
},{passive:true});
spread.addEventListener('touchend',e=>{
  if(!start) return;
  const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];
  start=undefined;
  if(Math.abs(dx)>Math.max(40,Math.abs(dy)*1.3)){
    if(e.cancelable) e.preventDefault();
    turn(dx<0?1:-1);
  }
},{passive:false});
