import type {Photo} from './photos';

type Kind = 'portrait'|'square'|'landscape'|'spread'|'panorama';
export type Mode = Kind|'auto'|'pair'|'mixed';
export const labels = {
  portrait:'单页竖幅', pair:'双竖幅', mixed:'横竖混排', spread:'横幅跨页',
  panorama:'全景跨页', square:'方形留白', landscape:'横幅留白'
};
export function kind({width,height}:Photo):Kind {
  const ratio=width/height;
  return ratio<.9?'portrait':ratio<=1.1?'square':ratio<1.4?'landscape':ratio<=1.9?'spread':'panorama';
}
export type Leaf = {mode:Exclude<Mode,'auto'>; images:number[]; wide?:boolean};
export function paginate(photos:Photo[]):Leaf[]{
  const pages:Leaf[]=[];
  for(let i=0;i<photos.length;){
    const free=(j:number)=>photos[j] && (!photos[j].layout || photos[j].layout==='auto');
    const shortWide=(j:number)=>free(j) && ['landscape','spread'].includes(kind(photos[j]));
    let mode=free(i)?kind(photos[i]):photos[i].layout!;
    if(free(i) && mode==='portrait'){
      if(shortWide(i+1)&&shortWide(i+2)) mode='mixed';
      else if(free(i+1)&&kind(photos[i+1])==='portrait') mode='pair';
    }
    if(mode==='auto') throw Error('Unresolved layout');
    if(mode==='spread'||mode==='panorama'){
      pages.push({mode,images:[i++],wide:true});
    }else if(mode==='mixed'||mode==='pair'){
      const count=mode==='mixed'?3:2;
      if(i+count>photos.length || !free(i+1) || (count===3&&!free(i+2)))
        throw Error('第 '+(i+1)+' 张的组合版式需要连续 '+count+' 张，后续图片须设为 auto');
      pages.push({mode,images:[i]}, {mode,images:count===3?[i+1,i+2]:[i+1]});
      i+=count;
    }else{
      const photo={mode,images:[i++]}, text={mode,images:[]};
      if(mode==='square') pages.push(photo,text);
      else pages.push(text,photo);
    }
  }
  return pages;
}
