import * as T from 'three';
import { seeded } from './model.js';

function leavesGeometry(rng) {
  const positions=[], colors=[];
  function tri(a,b,c,shade) { positions.push(...a,...b,...c); for(let i=0;i<3;i++)colors.push(shade*.96,shade,shade*.81); }
  for (let k=0;k<12;k++) {
    const az=k*2.4, dist=.06+rng()*.22;
    const x=Math.cos(az)*dist,y=rng()*.22,z=Math.sin(az)*dist;
    const dx=Math.cos(az),dz=Math.sin(az),l=.13+rng()*.14,w=l*(.22+rng()*.14);
    const a=[x,y,z],b=[x+dx*l*.52-dz*w,y+.025,z+dz*l*.52+dx*w],c=[x+dx*l,y-.018+rng()*.09,z+dz*l];
    const d=[x+dx*l*.52+dz*w,y+.025,z+dz*l*.52-dx*w],ridge=[x+dx*l*.48,y+.072,z+dz*l*.48];
    const s=.66+.32*rng();
    tri(a,b,ridge,s);tri(b,c,ridge,s*.96);tri(c,d,ridge,s*.8);tri(d,a,ridge,s*.83);
  }
  return geometry(positions,colors);
}

function grassGeometry(rng) {
  const positions=[], colors=[];
  for(let i=0;i<14;i++){
    const angle=rng()*Math.PI*2, x=(rng()-.5)*.25,z=(rng()-.5)*.25;
    const dx=Math.cos(angle),dz=Math.sin(angle),h=.23+.36*rng(),lean=h*(.13+.42*rng()),w=.009+.021*rng();
    const base=[x-w*dz,0,z+w*dx],r=[x+w*dz,0,z-w*dx];
    const lmid=[x+lean*.28*dx-w*.64*dz,h*.62,z+lean*.28*dz+w*.64*dx];
    const rmid=[x+lean*.28*dx+w*.64*dz,h*.62,z+lean*.28*dz-w*.64*dx],tip=[x+lean*dx,h,z+lean*dz];
    positions.push(...base,...r,...lmid,...r,...rmid,...lmid,...lmid,...rmid,...tip);
    const tone=.73+rng()*.25;
    for(const f of [.3,.32,.83,.32,.79,.83,.83,.79,1.12]) colors.push(tone*f,tone*f,tone*f*.90);
  }
  return geometry(positions,colors);
}

function geometry(positions,colors){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals(); return g;
}

function foliageMaterial(clock, grass) {
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile = shader => {
    shader.uniforms.uWind=clock;
    shader.vertexShader='uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'vec3 root = instanceMatrix[3].xyz;',
      'float gust=sin(uWind*1.35+root.x*1.6+root.z*.7)+.48*sin(uWind*2.2+root.z*2.1);',
      grass ? 'transformed.x+=gust*position.y*position.y*.21;' : 'transformed.y+=gust*.017*(length(position.xz)+.2);'
    ].join('\n'));
  };
  mat.customProgramCacheKey=()=>grass?'relay-grass':'relay-leaf';
  return mat;
}

function instances(g,m,items,shadows) {
  const mesh=new T.InstancedMesh(g,m,items.length), tmp=new T.Object3D(), color=new T.Color();
  items.forEach(([x,y,z,s,yaw,tilt,tint],i)=>{
    tmp.position.set(x,y,z); tmp.rotation.set(tilt,yaw,0); tmp.scale.setScalar(s);tmp.updateMatrix();
    mesh.setMatrixAt(i,tmp.matrix); mesh.setColorAt(i,color.set(tint));
  });
  mesh.castShadow=shadows;mesh.receiveShadow=true;mesh.computeBoundingSphere();return mesh;
}

export function growFoliage(group, parts, clock) {
  const rng=seeded(14593),rnd=(a,b)=>a+(b-a)*rng(), pick=a=>a[Math.floor(rng()*a.length)];
  const leaves=[],grass=[];
  const palette=['#415643','#566849','#718259','#7b8554','#485d48','#93935e'];
  function crown(x,y,z,r,count) {
    for(let i=0;i<count;i++){
      const a=rng()*Math.PI*2,v=rnd(-1,1),d=r*Math.cbrt(rng()),h=Math.sqrt(1-v*v);
      leaves.push([x+Math.cos(a)*h*d, y+v*d*.66,z+Math.sin(a)*h*d,rnd(.64,1.25),rnd(0,6.28),rnd(-.45,.45),pick(palette)]);
    }
  }
  function tree(x,z,height,spread) {
    const bark=pick(['#4c5040','#514c3b','#555643']),bend=rnd(-.35,.35);
    parts.bar([x,0,z],[x+bend*.4,height*.44,z+.07],height*.05,bark,height*.032,9);
    parts.bar([x+bend*.4,height*.44,z+.07],[x+bend,height,z-.18],height*.033,bark,.055,9);
    for(let k=0;k<9;k++){
      const a=k*2.39+rng()*.6,start=height*rnd(.38,.81),r=spread*rnd(.64,1.25);
      const end=[x+Math.cos(a)*r,height*rnd(.78,1.05),z+Math.sin(a)*r];
      const mid=[x+Math.cos(a)*r*.58,start+.45,z+Math.sin(a)*r*.58];
      parts.bar([x+bend*.4,start,z],mid,.078,bark,.052,7);
      parts.bar(mid,end,.054,bark,.014,7);
      crown(...end,rnd(.68,1.10),Math.round(21*spread));
    }
    crown(x+bend,height+.1,z-.18,spread*.9,82);
  }
  tree(-4.25,-2.6,4.9,1.55);tree(-2.2,-3.65,5.22,1.45);tree(.5,-3.7,4.95,1.25);
  tree(3.4,-3.55,5.36,1.47);tree(5,-1.4,4.7,.97);tree(-5.15,.04,4.70,.71);
  // Ivy hangs in narrow trails, leaving the center of the machine readable.
  for (let strand=0;strand<39;strand++) {
    const x=rnd(-5,5),z=rnd(-3.4,-2.4),top=rnd(3.8,5.1),len=rnd(.7,2.35);
    const points=[[x,top,z],[x+.09,top-len*.35,z+.08],[x-.13,top-len*.72,z+.16],[x-.05,top-len,z+.25]];
    parts.cable(points,.014,'#55593a',4);
    for(let j=0;j<10;j++){
      const t=j/10;leaves.push([x+Math.sin(t*6)*.09,top-len*t,z+.25*t,rnd(.29,.52),rnd(0,6),rnd(-.5,.5),pick(palette)]);
    }
  }
  // Mosses and fern banks climb the wall and culvert.
  for(const [x,y,z,r] of [[-3.7,.32,-.14,.95],[-2.8,.45,-2.1,.9],[3.8,.36,-1.8,.95],[-4.7,.22,2.35,.65],[4.9,.53,-2.5,.75],[-1.5,2.83,-2.35,.65]]) crown(x,y,z,r,65);
  const shadowGrass=['#536b46','#65794a','#72834f','#8a8b54','#5a7248'];
  const sunGrass=['#a2a066','#afb279','#bab178','#999b5c','#d1bf83','#8c975f'];
  for(let i=0;i<6100;i++){
    const x=rnd(-5.34,5.32),z=rnd(-3.60,3.68);
    const underFoot = x>-.75 && x<1.55 && z>-.12 && z<2.06;
    const underCab = x>1.22 && x<2.35 && z>-.67 && z<.48;
    const walk = Math.abs(z-(.65-.11*x))<.68 && rng()<.78;
    const track=z>2.25 && z<3.55;
    if(underFoot||underCab||walk||(track&&rng()<.92))continue;
    const light=x+z*.18>1.05;
    const clumps=.5+.5*Math.sin(2.2*x)*Math.cos(2.9*z);
    const s=(light?.85:.66)*rnd(.4,1.35)*(.6+.55*clumps)*(track?.45:1);
    grass.push([x,.03,z,s,rnd(0,6.28),rnd(-.09,.09),pick(light?sunGrass:shadowGrass)]);
  }
  for(let i=0;i<160;i++){
    const x=rnd(1.55,5.1),z=rnd(-1.95,2.05);
    if(x<2.5&&z<.60) continue;
    const h=rnd(.34,.82), dx=rnd(-.1,.12);
    parts.bar([x,.04,z],[x+dx,h,z+.035],.006,'#a6a56c',.003,4);
    parts.bar([x+dx,h-.06,z+.035],[x+dx+.035,h+.07,z+.05],.014,pick(['#c5b67c','#caba84','#aba36c']),.004,5);
  }
  group.add(instances(grassGeometry(rng),foliageMaterial(clock,true),grass,false));
  group.add(instances(leavesGeometry(rng),foliageMaterial(clock,false),leaves,true));
}
