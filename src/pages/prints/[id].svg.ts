import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import FujiPrints from '../../components/journey/FujiPrints.astro';
import Scenes from '../../components/journey/Scenes.astro';
import {fuji} from '../../content/fuji';
import type { APIRoute } from 'astro';

export const getStaticPaths = () => fuji.photos.map(photo => ({
  params:{id:photo.read.split('/').pop()!.split('.')[0]},props:photo
}));

export const GET: APIRoute = async ({params,props}) => {
  const container = await AstroContainer.create();
  const id=Number(params.id);
  const svg = await container.renderToString(id<3?FujiPrints:Scenes, {props:{...props,id}});
  return new Response(svg, {headers:{'Content-Type':'image/svg+xml'}});
};
