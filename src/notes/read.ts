export {};
const get=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!;
const body=document.body;
const focus=get('#focus');
function closePanels(){delete body.dataset.panel}
focus.onclick=()=>{
  closePanels();
  const on=body.classList.toggle('focused');
  focus.textContent=on?'退出专注':'专注阅读';
  focus.setAttribute('aria-pressed',String(on));
};
document.querySelectorAll<HTMLElement>('[data-panel]').forEach(btn=>btn.onclick=()=>{
  if(body.dataset.panel===btn.dataset.panel)closePanels();
  else body.dataset.panel=btn.dataset.panel;
});
document.addEventListener('click',e=>{if(!(e.target as Element).closest('aside,[data-panel]')||(e.target as Element).closest('aside a'))closePanels()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
    if(body.dataset.panel)closePanels();
    else if(body.classList.contains('focused'))focus.click();
  }
});
for(const el of document.querySelectorAll<HTMLDetailsElement>('[data-name]')){
  const key='notes-tree-'+el.dataset.name;
  try{
    if(!el.querySelector('[aria-current]')&&localStorage.getItem(key)==='true')el.open=true;
    el.ontoggle=()=>localStorage.setItem(key,String(el.open));
  }catch{}
}
const links=[...document.querySelectorAll<HTMLAnchorElement>('#outline a[href^="#section"]')];
function scroll(){
  const max=document.documentElement.scrollHeight-innerHeight;
  get('#progress').style.width=(max>0?scrollY/max*100:100)+'%';
  const current=max>0&&scrollY>=max-2?links.at(-1):links.filter(a=>get(a.hash).getBoundingClientRect().top<=115).pop();
  links.forEach(a=>a.classList.toggle('current',a===current));
}
window.addEventListener('scroll',scroll,{passive:true});
window.addEventListener('resize',scroll);
scroll();
document.querySelectorAll<HTMLElement>('pre[data-lang]').forEach(pre=>{
  const wrap=document.createElement('div');
  wrap.className='codebox';
  pre.before(wrap);
  const btn=document.createElement('button');
  btn.textContent='复制';
  btn.onclick=async()=>{
    try{await navigator.clipboard.writeText(pre.textContent||'');btn.textContent='已复制'}
    catch{btn.textContent='请手动复制'}
    setTimeout(()=>btn.textContent='复制',1600);
  };
  const bar=document.createElement('div');
  bar.append(pre.dataset.lang!,btn);
  wrap.append(bar,pre);
});
const picture=get<HTMLDialogElement>('#picture');
document.querySelectorAll<HTMLImageElement>('.markdown img').forEach(img=>{
  img.onerror=()=>img.replaceWith(document.createTextNode(img.alt+'（图片暂不可用）'));
  img.onclick=()=>{const big=get<HTMLImageElement>('#picture img');big.src=img.src;big.alt=img.alt;picture.showModal()};
  img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();img.click()}};
});
picture.onclick=()=>picture.close();
const flow=get('.markdown').dataset.flow;
if(flow){
  const script=document.createElement('script');
  script.src=flow;
  script.onload=async()=>{
    const mermaid=(window as any).mermaid;
    mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'neutral'});
    for(const [i,pre] of document.querySelectorAll('pre.flow').entries()){
      try{
        const {svg}=await mermaid.render('flow'+i,pre.textContent);
        const figure=document.createElement('figure');
        figure.innerHTML=svg;
        pre.replaceWith(figure);
      }catch{/* Keep the source diagram readable. */}
    }
  };
  document.head.append(script);
}
