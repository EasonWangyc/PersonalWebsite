import {assets,notesRoot,safePath} from '../../../notes/library';
import type {APIRoute} from 'astro';
export const getStaticPaths=()=>assets.map((_,i)=>({params:{id:String(i)}}));
export const GET:APIRoute=async({params})=>{
  try{
    const path=await safePath(notesRoot,assets[Number(params.id)]);
    const {default:sharp}=await import('sharp');
    const data=await sharp(path).rotate().resize({width:2200,withoutEnlargement:true}).webp({quality:92}).toBuffer();
    return new Response(new Uint8Array(data),{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-cache'}});
  }catch{return new Response(null,{status:404})}
};
