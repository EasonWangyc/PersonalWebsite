import {library} from '../../notes/library';
import {markdown} from '../../notes/markdown';
export async function GET(){
  const {docs}=await library();
  const list=await Promise.all(docs.map(async d=>({
    title:d.title,topic:d.topic,group:d.group,url:d.url,sections:(await markdown(d,false)).sections
  })));
  return Response.json(list,{headers:{'Cache-Control':'no-store'}});
}
