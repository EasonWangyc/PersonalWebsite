// Allow tsc to resolve the Astro component used by the static SVG endpoint.
declare module '*.astro' {
  const component: Parameters<import('astro/container').experimental_AstroContainer['renderToString']>[0];
  export default component;
}
