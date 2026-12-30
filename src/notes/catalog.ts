export const categories = [
  ['Languages','编程语言'], ['CS','计算机基础'], ['Tools','系统与工具'], ['AI','人工智能']
] as const;
export interface Entry {
  slug:string;
  title:string;
  group:typeof categories[number][0];
  topic:string;
  file:string;
  published?:boolean;
  date?:string;
}

// Markdown paths here are relative to src/content/articles/. Drafts stay out of builds.
export const articles:Entry[]=[];
