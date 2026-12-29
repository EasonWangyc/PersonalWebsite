import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import FujiPrints from '../../components/journey/FujiPrints.astro';
import type { APIRoute } from 'astro';

export const getStaticPaths = () => ['0','1','2'].map(id => ({params:{id}}));

export const GET: APIRoute = async ({params}) => {
  const container = await AstroContainer.create();
  const svg = await container.renderToString(FujiPrints, {props:{id:Number(params.id)}});
  return new Response(svg, {headers:{'Content-Type':'image/svg+xml'}});
};
