import {readFile,realpath,stat} from 'node:fs/promises';
import {resolve,relative,sep,isAbsolute,posix} from 'node:path';
import {articles,type Entry} from './catalog';
import manifest from './sources.json';

export async function safePath(root:string,file:string){
  const base=await realpath(root);
  const path=await realpath(resolve(base,file));
  const rel=relative(base,path);
  if(!rel||rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel)) throw Error('Invalid source path');
  return path;
}
export const notesRoot=resolve(process.env.LEARNING_NOTES_DIR||'../LearningNotes');

export const assets=import.meta.env.DEV?manifest.assets:[];
const sources:Entry[]=import.meta.env.DEV?manifest.docs as Entry[]:[];
export function target(doc:Doc,href:string,image=false){
  if(doc.article||/^(?:[a-z]+:|[/\\])/i.test(href))return;
  try{
    const path=posix.join(posix.dirname(doc.file),decodeURIComponent(href.split('#')[0]));
    if(image){
      const i=assets.indexOf(path);
      return i>=0?'/notes/assets/'+i+'.webp':undefined;
    }
    const linked=sources.find(d=>d.file===path);
    if(linked)return '/notes/'+linked.slug+'/';
  }catch{/* Malformed URLs remain plain text. */}
}

type Cell={cell_type:string;source:string|string[]};
function notebook(raw:string){
  const cells:Cell[]=JSON.parse(raw).cells;
  return cells.map(cell=>{
    const text=Array.isArray(cell.source)?cell.source.join(''):cell.source;
    if(!text.trim())return '';
    if(cell.cell_type==='markdown')return text;
    if(cell.cell_type!=='code')return '';
    const fence='~'.repeat(Math.max(3,...(text.match(/~+/g)||[]).map(s=>s.length+1)));
    return fence+'python\n'+text+'\n'+fence;
  }).join('\n\n');
}

function clean(text:string){
  if(/-----BEGIN [^-\n]*PRIVATE KEY-----|\b(?:ghp_|github_pat_|sk-|AKIA)[a-z0-9_-]{15,}/i.test(text))
    throw Error('Review required');
  return text.replace(/(\b(?:[a-z_]*token|[a-z_]*api_key|password|secret)\s*=\s*)(["'])[\w.-]{4,}\2/gi,'$1"[hidden]"')
    .replace(/(\b(?:[A-Z_]*TOKEN|[A-Z_]*API_KEY|PASSWORD|SECRET)=)[\w.-]{4,}/g,'$1[hidden]')
    .replace(/([?&](?:token|key|auth|xsec_token|signature)=)[^&\s)]+/gi,'$1[hidden]')
    .replace(/(?:[a-z]:[\\/]Users[\\/]|\/home\/|\/Users\/)[^\\/\s]+/gi,'~')
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,s=>s.endsWith('example.com')||s==='git@github.com'?s:'user@example.com');
}
export type Doc=Entry & {article:boolean;body:string;date:string;url:string};
export async function library(){
  const skipped:string[]=[];
  const slugs=new Set<string>();
  const entries=[...sources,...articles.filter(a=>import.meta.env.DEV||a.published===true)];
  const rows=await Promise.all(entries.map(async e=>{
    const article=articles.includes(e);
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.slug)||slugs.has(e.slug))throw Error('Invalid or duplicate note slug');
    slugs.add(e.slug);
    try{
      const ipynb=!article&&e.file.endsWith('.ipynb');
      if(!ipynb&&!e.file.endsWith('.md'))throw Error('Unknown format');
      const path=await safePath(article?'src/content/articles':notesRoot,e.file);
      const raw=await readFile(path,'utf8');
      const body=clean((ipynb?notebook(raw):raw).replace(/\r\n/g,'\n').trim());
      if(!body)throw Error('Empty document');
      const time=(await stat(path)).mtime;
      const date=e.date||[time.getFullYear(),String(time.getMonth()+1).padStart(2,'0'),String(time.getDate()).padStart(2,'0')].join('-');
      return {...e,article,body,date,url:'/notes/'+e.slug+'/'};
    }catch{skipped.push(e.title)}
  }));
  const docs=rows.filter((d):d is NonNullable<typeof d>=>!!d).sort((a,b)=>b.date.localeCompare(a.date));
  return {docs,skipped};
}
