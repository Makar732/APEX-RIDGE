export const tests=[['Крейсерский ход',13,19,2.5],['Разгон',10,0,3.1],['Торможение',11,31,2.9],['Занос',12,22,1.9],['Прыжок',78,35,1.9]];
export function seed(v,n){let [,z,u]=tests[n];v.reset(z);v.speed=u;for(const w of v.wheels)w.omega=u/.384;}
export function stepCase(v,n,i){let t=i/120;
 const input=[{gas:v.speed<19},{gas:t>.25},{brake:t>.36&&v.speed>1},{gas:t<.7,hand:t>.36&&t<.95,left:t>.32&&t<.85,right:t>=.93&&t<1.48},{gas:true}][n];
 v.tick(input,n===3?1:2);
}
