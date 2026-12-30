export {};
const get=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!;
const finder=get<HTMLDialogElement>('#finder');
const input=get<HTMLInputElement>('#finder input');
const hits=get('#hits');
const root=document.documentElement;
get('#theme').onclick=()=>{
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('notes-theme',root.dataset.theme)}catch{}
};
get('#collection').onclick=()=>get<HTMLDialogElement>('#soon').showModal();
document.querySelectorAll<HTMLElement>('[data-close]').forEach(el=>el.onclick=()=>el.closest('dialog')?.close());

type Result={title:string;topic:string;group:string;url:string;sections:{title:string;id:string;text:string}[]};
let index:Result[]=[];
let active=0;
function highlight(i:number){
  const links=hits.querySelectorAll('a');
  if(!links.length)return;
  active=(i+links.length)%links.length;
  links.forEach((a,j)=>a.classList.toggle('active',j===active));
  links[active].scrollIntoView({block:'nearest'});
}
function search(){
  const q=input.value.toLowerCase().trim();
  hits.replaceChildren();
  for(const doc of index){
    for(const section of doc.sections){
      if(hits.childElementCount>=60)break;
      const offset=section.text.toLowerCase().indexOf(q);
      const label=section.id==='top'?doc.title:doc.title+' / '+section.title;
      if(!q&&section.id!=='top')continue;
      const title=section.id==='top'?section.title+' '+doc.topic+' '+doc.group:section.title;
      if(offset<0&&!title.toLowerCase().includes(q))continue;
      const link=document.createElement('a');
      link.href=doc.url+'#'+section.id;
      link.textContent=label;
      const desc=document.createElement('small');
      desc.textContent=q&&offset>=0?section.text.slice(Math.max(0,offset-18),offset+54):doc.topic;
      link.append(desc);
      link.onclick=()=>finder.close();
      hits.append(link);
      if(!q)break;
    }
  }
  if(!hits.childElementCount)hits.textContent='没有匹配的内容';
  highlight(0);
}
async function open(){
  if(finder.open||get<HTMLDialogElement>('#soon').open)return;
  finder.showModal();input.focus();input.select();
  hits.textContent='正在加载索引…';
  try{
    if(!index.length)index=await (await fetch('/notes/search.json')).json();
    search();
  }catch{hits.textContent='索引加载失败，请重新打开搜索。'}
}
get('[data-find]').onclick=open;
input.oninput=search;
input.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Enter')hits.querySelectorAll('a')[active]?.click();
  if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();highlight(active+(e.key==='ArrowUp'?-1:1))}
};
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open()}
});
