import {readdir, realpath, readFile, writeFile, mkdir, mkdtemp, copyFile, lstat} from 'node:fs/promises';
import {resolve, relative, isAbsolute, join, dirname, sep} from 'node:path';
import {homedir, tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const supported = /\.(jpe?g|png|webp|tiff?|avif)$/i;
const date = /^\d{4}[-_.年]?\d{2}[-_.月]?\d{2}日?(?:[\s_.-]+|$)/u;
function within(root,file) {
  const rel=relative(root,file);
  return !isAbsolute(rel) && rel!=='..' && !rel.startsWith('..'+sep);
}

export function place(file) {
  const folders=file.split('/').slice(0,-1);
  for(const folder of folders){
    const label=folder.replace(date,'').trim();
    if(label && !/^[\d ._-]+$/.test(label)) return label;
  }
  return '';
}

export async function scan(root) {
  root=await realpath(root);
  const groups=new Map();
  let skipped=0;
  async function walk(dir){
    const entries=await readdir(dir,{withFileTypes:true});
    entries.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
    for(const entry of entries){
      if(entry.isSymbolicLink() || entry.name.startsWith('.')) continue;
      const path=join(dir,entry.name);
      if(entry.isDirectory()){await walk(path);continue}
      if(!entry.isFile() || !supported.test(entry.name)){skipped++;continue}
      const file=relative(root,path).split(sep).join('/');
      const title=place(file);
      if(!groups.has(title)){
        const slug='album-'+createHash('sha256').update(title).digest('hex').slice(0,12);
        groups.set(title,{slug,title,photos:[]});
      }
      groups.get(title).photos.push({file,include:false,alt:'',layout:'auto'});
    }
  }
  await walk(root);
  return {root,albums:[...groups.values()],skipped};
}

async function source(root,file){
  if(typeof file!=='string'||file.split('/').some(s=>!s||s==='.'||s==='..'||/[\\:]/.test(s))||!supported.test(file))
    throw Error('无效照片路径');
  let path=root;
  for(const segment of file.split('/')){
    path=join(path,segment);
    if((await lstat(path)).isSymbolicLink()) throw Error('不允许照片链接');
  }
  const real=await realpath(path);
  if(!within(root,real)||!(await lstat(real)).isFile()) throw Error('照片不在指定目录内');
  return real;
}

function label(value){
  if(typeof value!=='string'||!value.trim()||/[\/\\\x00-\x1f]/.test(value)) throw Error('请确认地点和替代文字');
  return value.trim();
}

export async function prepare(manifest,out){
  const root=await realpath(manifest.root);
  const result=[];
  const slugs=new Set();
  for(const album of manifest.albums){
    const selected=album.photos.filter(p=>p.include===true);
    if(!selected.length) continue;
    const {slug}=album;
    if(typeof slug!=='string'||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||slugs.has(slug)) throw Error('画册 slug 无效或重复');
    slugs.add(slug);
    const title=label(album.title);
    const photos=[];
    for(const item of selected){
      const alt=label(item.alt);
      const path=await source(root,item.file);
      const base=slug+'-'+(photos.length+1);
      const layout=item.layout??'auto';
      if(!['auto','portrait','pair','mixed','square','landscape','spread','panorama'].includes(layout))
        throw Error('未知照片版式');
      const photo={alt,layout};
      // Auto-orient before stripping metadata. Never copy the input file.
      for(const [key,size,quality] of [['read',1600,84],['large',3200,91]]){
        const name=base+'-'+key+'.webp';
        const target=join(out,name);
        const info=await sharp(path).rotate().resize(size,size,{fit:'inside',withoutEnlargement:true})
          .webp({quality}).toFile(target);
        const meta=await sharp(target).metadata();
        if(meta.exif||meta.xmp||meta.iptc||meta.icc) throw Error('衍生图元数据检查未通过');
        photo[key]='/'+name;
        if(key==='read') Object.assign(photo,{width:info.width,height:info.height});
      }
      photos.push(photo);
    }
    result.push({slug,title,photos});
  }
  if(!result.length) throw Error('未选择照片。请确认清单中的地点、include 和 alt。');
  return result;
}

async function main([action,arg,output]){
  const defaultFile=join(homedir(),'.personalwebsite','photos.json');
  if(action==='scan' && arg){
    const dest=resolve(output||defaultFile);
    if(within(process.cwd(),dest)) throw Error('清单须放在网站项目以外');
    const manifest=await scan(arg);
    if(within(manifest.root,dest)) throw Error('清单须放在原片目录以外');
    await mkdir(dirname(dest),{recursive:true});
    await writeFile(dest,JSON.stringify(manifest,null,2),{flag:'wx',mode:0o600});
    console.table(manifest.albums.map(a=>({地点:a.title||'待确认',数量:a.photos.length})));
    console.log('跳过非支持文件',manifest.skipped,'清单已保存',dest);
  }else if(action==='dev'){
    const manifest=JSON.parse((await readFile(arg||defaultFile,'utf8')).replace(/^\uFEFF/,''));
    const dir=await mkdtemp(join(tmpdir(),'journey-preview-'));
    const albums=await prepare(manifest,dir);
    await copyFile('public/grain.svg',join(dir,'grain.svg'));
    const catalog=join(dir,'books.json');
    await writeFile(catalog,JSON.stringify(albums));
    process.env.JOURNEY_PREVIEW=catalog;
    const {dev}=await import('astro');
    console.log('本次预览缓存',dir);
    await dev({publicDir:dir,server:{host:'127.0.0.1',port:4322}});
  }else throw Error('用法：npm run photos:scan -- "照片根目录" 或 npm run photos:dev');
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1});
