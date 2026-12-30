import type {Mode} from './layout';
export interface Photo {
  read:string;large?:string;width:number;height:number;alt:string;caption?:string;layout?:Mode;
}
export interface PhotoBook {
  slug:string;
  title:string;
  photos:Photo[];
}
