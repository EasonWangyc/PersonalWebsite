import {pullBook} from './reader';
import {albums} from './content/albums';
const sampleIndex=albums.findIndex(a=>a.slug==='fuji');
const sample=document.querySelector<HTMLButtonElement>('#sample')!;
const books = Array.from(document.querySelectorAll<HTMLButtonElement>('.spine'));
const entries = Array.from(document.querySelectorAll<HTMLButtonElement>('.list button'));
const track = document.querySelector<HTMLElement>('.track')!;
const list = document.querySelector<HTMLElement>('.list')!;
const toggle = document.querySelector<HTMLButtonElement>('#toggle')!;
const output = document.querySelector('output')!;
const dialog = document.querySelector('dialog')!;
let current = -1;
function show(i:number) {
  output.hidden=i<0||i===sampleIndex;
  sample.hidden=!output.hidden;
  output.value = i < 0 ? '选择一本画册' : books[i].getAttribute('aria-label')!.replace(' ', '   /   ');
}
function select(i:number, scroll = true) {
  current = i;
  books.forEach((el,j)=> {
    el.setAttribute('aria-pressed',String(i===j));
    entries[j].setAttribute('aria-pressed',String(i===j));
  });
  show(i);
  if (scroll && i>=0) (list.hidden ? books : entries)[i].scrollIntoView({block:'nearest',inline:'center'});
}
function changeView(directory:boolean) {
  track.hidden=directory;
  list.hidden=!directory;
  toggle.setAttribute('aria-pressed', String(directory));
  if (!directory) select(current);
}
toggle.onclick=()=>changeView(list.hidden);
document.querySelector('#reader')!.addEventListener('close',()=>select(-1,false));
function activate(i:number){
  select(i,i!==sampleIndex);
  if(i===sampleIndex) pullBook(books[i]);
}
sample.onclick=()=>{
  if(!list.hidden) changeView(false);
  select(sampleIndex);
  activate(sampleIndex);
};
books.forEach((el,i)=>{
  el.onpointerenter=e=>{if(e.pointerType==='mouse') show(i)};
  el.onpointerleave=()=>show(current);
  el.onfocus=()=>{if(el.matches(':focus-visible')) show(i)};
  el.onblur=()=>show(current);
  el.onclick=()=>activate(i);
  entries[i].onclick=()=>{
    changeView(false);
    select(i);
    el.focus({preventScroll:true});
    if(i===sampleIndex) activate(i);
  };
});
function step(delta:number) {
  const next=current<0 ? (delta>0?0:books.length-1) : (current+delta+books.length)%books.length;
  select(next);
}
document.querySelectorAll<HTMLButtonElement>('.controls button:not(#sample)').forEach((el,i)=>{
  el.onclick=()=>step(i?1:-1);
});
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  if(e.key==='Escape'){
    if(list.hidden) select(-1);
    else {changeView(false); toggle.focus()}
  }
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    const group=list.hidden?books:entries;
    const focused=group.indexOf(document.activeElement as HTMLButtonElement);
    if(focused>=0) current=focused;
    step(e.key==='ArrowLeft'?-1:1);
    group[current].focus({preventScroll:true});
  }
});
document.querySelectorAll<HTMLButtonElement>('nav button').forEach((el,i)=>{
  el.onclick=()=>{
    dialog.querySelector('p')!.textContent=i?'Collection · 影音收藏筹备中':'Notes · 学习笔记筹备中';
    dialog.showModal();
  };
});
dialog.querySelector('button')!.onclick=()=>dialog.close();
