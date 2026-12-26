// Sample bindings only. Dimensions use the same units across the shelf.
export const albums = [
  { slug:'kyoto', title:'京都', name:'Kyoto', w:65,h:282, paper:'#b33724',ink:'#ffe4b3', design:'seal', tilt:3 },
  { slug:'osaka', title:'大阪', name:'Osaka', w:41,h:246, paper:'#ef8251',ink:'#321b17', design:'bold' },
  { slug:'nara', title:'奈良', name:'Nara', w:51,h:263, paper:'#efcf9c',ink:'#aa2d18', design:'rings' },
  { slug:'tokyo', title:'东京', name:'Tokyo', w:82,h:334, paper:'#e4482a',ink:'#fff3d6', design:'poster' },
  { slug:'kamakura', title:'镰仓', name:'Kamakura', w:42,h:316, paper:'#22272b',ink:'#e0c593', design:'classic' },
  { slug:'sapporo', title:'札幌', name:'Sapporo', w:69,h:377, paper:'#afcbd5',ink:'#153355', design:'snow' },
  { slug:'fuji', title:'富士', name:'Fuji', w:86,h:425, paper:'#f5e8ce',ink:'#1a304c', design:'peak' },
  { slug:'hakone', title:'箱根', name:'Hakone', w:56,h:402, paper:'#f1e5ca',ink:'#243e63', design:'ridge' },
  { slug:'seoul', title:'首尔', name:'Seoul', w:82,h:387, paper:'#214aab',ink:'#f6e8c7', design:'italic' },
  { slug:'busan', title:'釜山', name:'Busan', w:40,h:322, paper:'#84adc8',ink:'#142b4a', design:'bold' },
  { slug:'shanghai', title:'上海', name:'Shanghai', w:61,h:348, paper:'#e8d9b8',ink:'#212020', design:'seal' },
  { slug:'hong-kong', title:'香港', name:'Hong Kong', w:79,h:373, paper:'#242322',ink:'#f6c470', design:'neon' },
  { slug:'macau', title:'澳门', name:'Macau', w:36,h:300, paper:'#df5981',ink:'#361726', design:'classic' },
  { slug:'taipei', title:'台北', name:'Taipei', w:69,h:343, paper:'#20534e',ink:'#ece2bd', design:'leaf' },
  { slug:'dali', title:'大理', name:'Dali', w:55,h:297, paper:'#eadbbf',ink:'#244a7e', design:'rings' },
  { slug:'lisbon', title:'里斯本', name:'Lisbon', w:76,h:315, paper:'#b64424',ink:'#ffe0ab', design:'italic' }
] as const;
export type Album = typeof albums[number];
export const number = (i:number) => String(i+1).padStart(2,'0');
export const width = albums.reduce((sum,a)=>sum+a.w,0);
export const height = Math.max(...albums.map(a=>a.h));
