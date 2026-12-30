import type {PhotoBook} from './photos';
import type {Mode} from './layout';
function print(id:number,width:number,height:number,alt:string,caption:string,layout:Mode='auto'){
  return {read:'/prints/'+id+'.svg',width,height,alt,caption,layout};
}
export const fuji:PhotoBook={slug:'fuji',title:'富士',photos:[
  print(0,750,1000,'晨光中的雪顶与帆船','湖上初晴　 /　 First Light','portrait'),
  print(3,800,1200,'樱花掩映下的朱红五重塔','花时　 /　 Blossom'),
  print(4,800,1200,'湖中的鸟居与远山','水镜　 /　 Reflection'),
  print(5,800,1200,'电线与屋瓦之间的雪山','山下小町　 /　 Town'),
  print(6,1200,900,'湖岸驶过的橘色列车','途中　 /　 In Transit'),
  print(7,1200,900,'夕照里掠过芦苇的飞鸟','归鸟'),
  print(1,1500,1000,'夕阳下的富士山与湖面','落日'),
  print(8,2400,900,'群星下绵延的山脊和湖岸灯火','星河彼岸　 /　 Across the Lake'),
  print(2,1000,1000,'月夜的湖岸松林','月出松间　 /　 After Dusk')
]};
