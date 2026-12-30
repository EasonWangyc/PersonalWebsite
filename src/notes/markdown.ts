import {unified} from 'unified';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import math from 'remark-math';
import toHast from 'remark-rehype';
import katex from 'rehype-katex';
import stringify from 'rehype-stringify';
import {visit} from 'unist-util-visit';
import {toText} from 'hast-util-to-text';
import {codeToHast} from 'shiki';
import type {Element} from 'hast';
import {target,type Doc} from './library';

const processor=unified().use(parse).use(gfm).use(math).use(toHast);
export async function markdown(doc:Doc,render=true){
  // Convert only image references. Raw HTML and event attributes are never rendered.
  const source=doc.body.split(/(^[ \t]*(?:```|~~~)[^\n]*\n[\s\S]*?^[ \t]*(?:```|~~~)[ \t]*$)/gm)
    .map((part,i)=>i%2?part:part.replace(/<\/?p(?:\s+align=["']center["'])?>/gi,'\n')
    .replace(/<img\b[^>]+>/gi,tag=>{
      const src=tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
      const alt=tag.match(/\balt\s*=\s*["']([^"']+)["']/i)?.[1]||src?.split('/').pop()||'插图';
      if(!src||!target(doc,src,true))return '［插图未导入］';
      return '\n\n!['+alt.replace(/[\[\]\\]/g,'')+']('+encodeURI(src)+')\n\n';
    })
    .replace(/\$\$([^$]+?)\$\$/g,(_,formula)=>'\n\n$$\n'+formula.trim()+'\n$$\n\n'))
    .join('')
    .replace(/\n---\s*$/,'');
  const tree=await processor.run(processor.parse(source));
  const first=tree.children[0];
  if(first?.type==='element'&&/^h[12]$/.test(first.tagName)&&toText(first).replace(/^\d+\.\s*/,'')===doc.title)
    tree.children.shift();
  const toc:{id:string;title:string;depth:number}[]=[];
  const sections=[{id:'top',title:doc.title,text:''}];
  const tasks:Promise<void>[]=[];
  visit(tree,'element',el=>{
    if(/^h[1-6]$/.test(el.tagName)){
      const id='section-'+(toc.length+1);
      const title=toText(el);
      el.properties.id=id;
      toc.push({id,title,depth:Number(el.tagName[1])});
      sections.push({id,title,text:''});
    }
    if(el.tagName==='a'&&!String(el.properties.href).startsWith('#')){
      const link=target(doc,String(el.properties.href));
      if(link)el.properties={href:link};
      else {el.tagName='span';el.properties={}}
    }
    if(el.tagName==='img'){
      const src=target(doc,String(el.properties.src),true);
      const alt=String(el.properties.alt||'插图');
      if(src&&render)el.properties={src,alt,loading:'lazy',tabIndex:0,role:'button'};
      else {el.tagName='span';el.properties={};el.children=[{type:'text',value:alt}]}
    }
    if(el.tagName==='pre'&&render){
      const code=el.children[0] as Element;
      if(code.tagName!=='code')return;
      const lang=String(code.properties.className||'').split(/[ ,]/)[0].replace('language-','');
      if(lang==='math')return;
      if(lang==='mermaid'&&!doc.article){el.properties.className=['flow'];return}
      const value=code.children.map(child=>child.type==='text'?child.value:'').join('').replace(/\n$/,'');
      const safeLang=['cpp','python','bash','c','js','ts','json','toml','powershell','css','sql','rust','java'].includes(lang)?lang:'text';
      tasks.push(codeToHast(value,{lang:safeLang,theme:'github-dark'}).then(result=>{
        const pre=result.children[0] as Element;
        el.properties={...pre.properties,dataLang:safeLang};el.children=pre.children;
      }));
    }
  });
  let section=0;
  for(const node of tree.children){
    if(node.type==='element'&&/^h[1-6]$/.test(node.tagName)) section++;
    else sections[section].text+=' '+toText(node);
  }
  await Promise.all(tasks);
  if(render)await unified().use(katex,{trust:false,strict:'ignore',maxExpand:500}).run(tree);
  return {toc,sections,html:render?unified().use(stringify).stringify(tree):''};
}
