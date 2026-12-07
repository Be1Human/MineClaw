import * as T from 'three';
import { Parts } from './model.js';

function tailored(rings, pleats=0) {
  const n=32,pos=[],col=[];
  const vertex=(r,i)=>{
    const a=i*2*Math.PI/n, f=1+pleats*(i%2?.78:-.78);
    return [Math.sin(a)*r[1]*f,r[0],Math.cos(a)*r[2]*f+(r[3]||0)];
  };
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const a=vertex(rings[j-1],i),b=vertex(rings[j-1],i+1),c=vertex(rings[j],i),d=vertex(rings[j],i+1);
    pos.push(...a,...b,...c,...b,...d,...c);
    for(const k of [i,i+1,i,i+1,i+1,i]){
      const v=pleats?(k%2?.73:1.025):1;col.push(v,v,v);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.computeVertexNormals();return g;
}

export function buildOperator(root,material) {
  const person=new T.Group(); person.position.set(.46,.047,1.64);person.rotation.y=.43;root.add(person);
  const skin='#ccb193',brightSkin='#e1c5a4',hair='#252f2b',blue='#506e82',shirt='#e9ece1',shoe='#524d40';
  const legs=new Parts();
  for(const s of [-1,1]){
    const x=s*.104,z=s*.07;
    legs.bar([x,.91,z],[x*1.12,.49,z-.015],.081,brightSkin,.062,12);
    legs.orb([x*1.12,.48,z-.012],[.064,.070,.068],brightSkin);
    legs.bar([x*1.12,.49,z],[x*1.32,.16,z+.025],.064,skin,.043,12);
    legs.bar([x*1.32,.21,z+.025],[x*1.32,.122,z+.025],.049,'#bab7a1',.052,12);
    legs.round([x*1.32,.102,z-.033],[.128,.135,.255],shoe,[-.06,0,0]);
    legs.round([x*1.32,.052,z-.039],[.14,.048,.271],'#363a32');
  }
  const skirt=tailored([[.70,.295,.219],[.73,.292,.215],[.87,.238,.178],[1.09,.173,.135]],.093);
  legs.put(skirt,[0,0,0],[1,1,1],blue);skirt.dispose();person.add(legs.finish(material));
  const upper=new T.Group();person.add(upper);
  const b=new Parts();
  const bodice=tailored([[1.05,.171,.134],[1.12,.153,.132],[1.28,.18,.144,-.012],[1.40,.219,.14,-.025],[1.46,.171,.113,-.029],[1.48,.085,.082,-.019]]);
  b.put(bodice,[0,0,0],[1,1,1],shirt);bodice.dispose();
  const belt=tailored([[1.05,.177,.139],[1.105,.168,.141]]);
  b.put(belt,[0,0,0],[1,1,1],'#384b52');belt.dispose();
  b.bar([0,1.42,-.03],[0,1.56,-.038],.078,skin,.066,12);
  for(const s of [-1,1]){
    b.orb([s*.19,1.375,-.028],[.104,.103,.106],shirt,[0,0,-s*.17]);
    b.bar([s*.195,1.37,-.025],[s*.225,1.25,-.075],.089,shirt,.072,12);
    b.bar([s*.225,1.25,-.075],[s*.23,1.14,-.15],.063,brightSkin,.049,12);
    b.cable([[s*.139,1.11,.101],[s*.10,1.34,.123],[s*.151,1.456,.028],[s*.15,1.431,-.103],[s*.108,1.27,-.153]],.021,'#444a40');
  }
  // Canvas tool pack: leather flap, brass buckles, rolled fabric and a probe.
  b.round([0,1.24,.164],[.309,.325,.172],'#635747',[.09,0,0]);
  b.round([0,1.348,.207],[.315,.132,.113],'#806a4c',[.18,0,0]);
  b.round([-.043,1.183,.257],[.167,.121,.055],'#746047');
  for(const x of [-.101,.095]){b.box([x,1.267,.257],[.027,.129,.021],'#4d4c40');b.box([x,1.254,.268],[.046,.034,.013],'#b49a67');}
  b.bar([.145,1.19,.196],[.26,1.63,.169],.018,'#746650',.014,8);
  b.bar([.24,1.56,.175],[.28,1.72,.164],.026,'#9d8a68',.012,8);
  upper.add(b.finish(material));
  const head=new T.Group();head.position.set(0,1.49,-.028);upper.add(head);
  const h=new Parts();
  h.orb([0,.118,-.034],[.131,.159,.12],brightSkin);
  h.orb([0,.147,.006],[.151,.166,.137],hair,[.04,0,0]);
  h.orb([-.014,.164,-.052],[.148,.119,.107],hair,[-.2,.11,.12]);
  for(const s of [-1,1]){
    h.orb([s*.114,.104,-.03],[.049,.124,.091],'#30352f',[.03,0,s*.13]);
    h.orb([s*.086,.083,.056],[.064,.119,.064],hair,[.12,0,-s*.08]);
    h.orb([s*.07,.117,-.133],[.021,.010,.008],'#3b3a31');
  }
  for(let i=0;i<8;i++){
    const a=(i-3.5)*.29, x=Math.sin(a)*.125,z=.021+Math.cos(a)*.093;
    h.cable([[x*.43,.286,z*.42],[x*.85,.218,z],[x,.101,z+.007],[x*.94,.043,z-.009]],.006,i%2?'#3f4438':'#45493d',4);
  }
  h.orb([0,.091,-.144],[.023,.030,.021],skin);
  head.add(h.finish(material));
  const arms=[];
  for(const sign of [-1,1]){
    const arm=new T.Group();arm.position.set(sign*.23,1.15,-.145);
    const fore=new Parts();
    fore.bar([0,0,0],[-sign*.032,-.057,-.193],.050,brightSkin,.035,12);
    fore.orb([-sign*.035,-.055,-.221],[.05,.031,.072],brightSkin,[.15,0,0]);
    for(let j=0;j<4;j++)fore.bar([-sign*.040+(j-1.5)*.017,-.053,-.244],[-sign*.040+(j-1.5)*.017,-.071,-.291+.006*Math.abs(j-1)],.009,brightSkin,.007,6);
    arm.add(fore.finish(material));upper.add(arm);arms.push(arm);
  }
  let faceLift=0;
  return (time,dt,state)=>{
    const linked=state.phase==='linked';
    faceLift=T.MathUtils.damp(faceLift,linked?1:0,4,dt);
    head.rotation.x=-.12+faceLift*.31+.016*Math.sin(time*1.18);
    head.rotation.y=.11+faceLift*.54+.024*Math.sin(time*.81);
    upper.position.y=Math.sin(time*1.75)*.007;
    upper.rotation.x=-.028+.008*Math.sin(time*1.21);
    arms.forEach((arm,i)=>{arm.rotation.x=(1-faceLift)*(.061*Math.sin(time*(state.phase==='tuning'?6.3:3.9)+i*2.4))-.12*faceLift;});
  };
}
