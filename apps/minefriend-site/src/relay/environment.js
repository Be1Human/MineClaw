import * as T from 'three';
import { Parts, seeded, canvasMap, sign, softMap } from './model.js';
import { growFoliage } from './foliage.js';
import { paintScope } from './scope.js';

const olive='#717866', ivory='#b0ae92', shade='#334037', iron='#57564a', rust='#805940', black='#2c3531';

function wear(parent,at,size,rotation,seed) {
  const rng=seeded(seed);
  const {texture}=canvasMap(192,160,(c,w,h)=>{
    for(let i=0;i<740;i++){
      const x=rng()*w, y=rng()*h,edge=Math.min(x,w-x,y,h-y)/40;
      if(rng()<Math.min(.88,edge))continue;
      c.fillStyle=i%5?'rgba(55,53,40,.46)':'rgba(209,205,172,.64)';
      c.fillRect(x,y,.6+rng()*3,.6+rng()*2);
    }
    for(let i=0;i<22;i++){
      const x=rng()*w,y=rng()*h*.35,len=4+rng()*37;
      const g=c.createLinearGradient(0,y,0,y+len);
      g.addColorStop(0,'rgba(62,58,38,.29)');g.addColorStop(1,'rgba(62,58,38,0)');
      c.fillStyle=g;c.fillRect(x,y,.7+rng()*2.1,len);
    }
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(...size),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  mesh.position.fromArray(at);mesh.rotation.y=rotation;parent.add(mesh);
}

function earthAndRails(root,p) {
  const rng=seeded(8837), rnd=(a,b)=>a+(b-a)*rng();
  p.round([0,-.38,.02],[10.95,.78,7.66],'#534e3e');
  p.box([0,-.07,.02],[10.84,.15,7.56],'#66664e');
  for(let i=0;i<630;i++){
    const x=rnd(-5.38,5.38),z=rnd(-3.65,3.74),track=z>2.13;
    const scale=rnd(.027,track?.118:.14);
    p.rock([x,.019,z],[scale*rnd(1,2),scale*rnd(.24,.70),scale],['#9b9a7e','#6b7262','#807c65','#4d5b4f','#80715b'][i%5],[rng(),rng()*6,rng()]);
  }
  for(let i=0;i<68;i++){
    const x=rnd(-5.3,5.3),z=rnd(-3.5,3.6),s=rnd(.14,.48);
    p.rock([x,-.017,z],[s,.04,s*rnd(.5,1.5)],i%3?'#787761':'#605f4b',[0,rng()*6,0]);
  }
  for(let i=0;i<90;i++){
    const x=rnd(-5.37,5.37),z=3.79+rnd(-.018,.016);
    p.rock([x,rnd(-.60,-.12),z],[rnd(.055,.3),rnd(.025,.08),.03],i%3?'#6a6553':'#3c4136',[0,0,rnd(-.32,.32)]);
  }
  // The ballast, ties, rail feet, webs and shiny running surfaces sit at distinct heights.
  p.box([0,.025,2.94],[10.82,.07,1.58],'#66685b');
  for(let i=0;i<1090;i++){
    const x=rnd(-5.36,5.36),z=rnd(2.12,3.75),r=rnd(.018,.062);
    p.rock([x,.066,z],[r*1.35,r*.68,r],['#777a6d','#9b9980','#535e55','#898571'][i%4],[rng(),rng()*6,rng()]);
  }
  const tieG=new T.BoxGeometry(.23,.12,1.61);
  const wood=canvasMap(64,128,(c,w,h)=>{
    c.fillStyle='#b8b2a2';c.fillRect(0,0,w,h);
    for(let i=0;i<220;i++){c.fillStyle=i%4?'rgba(49,44,38,.20)':'rgba(222,218,196,.5)';c.fillRect(rng()*w,rng()*h,1,3+rng()*45);}
  }).texture;
  const ties=new T.InstancedMesh(tieG,new T.MeshStandardMaterial({map:wood,roughness:1}),26);
  const o=new T.Object3D(),col=new T.Color();
  for(let i=0;i<26;i++) {
    const x=-5.22+i*.418;o.position.set(x,.12,2.95);o.rotation.y=rnd(-.028,.028);o.updateMatrix();
    ties.setMatrixAt(i,o.matrix);ties.setColorAt(i,col.set(['#715d48','#584f3e','#817058','#615a47'][i%4]));
    for(const z of [2.54,3.36]){
      p.box([x,.192,z],[.2,.028,.23],'#5b5345'); p.box([x-.052,.212,z+.08],[.049,.037,.04],'#635d4c');
    }
  }
  ties.receiveShadow=ties.castShadow=true;root.add(ties);
  for(const z of [2.54,3.36]){
    p.box([0,.219,z],[10.88,.031,.143],rust);
    p.box([0,.275,z],[10.88,.109,.051],'#77543e');
    p.round([0,.341,z],[10.91,.045,.087],'#b0a68b');
  }
  for(const x of [-4.8,-1.6,1.6,4.8])for(const z of [2.54,3.36]){
    p.box([x,.281,z+.039],[.25,.065,.022],'#514d41');
    for(const dx of [-.065,.065])p.box([x+dx,.281,z+.058],[.026,.028,.024],'#a1987e');
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(14,11),new T.MeshBasicMaterial({map:softMap(),transparent:true,opacity:.72,color:'#070f0d',depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.79;root.add(shadow);
}

function backdrop(root,p) {
  const rng=seeded(5567),rnd=(a,b)=>a+(b-a)*rng();
  for(let i=0;i<8;i++){
    const x=-4.76+i*1.36;
    p.round([x,2.06,-3.77],[1.32,4.18,.23],['#62705f','#657061','#596b61','#657468'][i%4]);
    p.box([x,1.20,-3.634],[1.28,.023,.014],'#849080');
    for(let j=0;j<25;j++){
      const dx=rnd(-.61,.61),h=rnd(.08,1.03),y=rnd(.6,4.04);
      p.box([x+dx,y-h/2,-3.642],[rnd(.007,.052),h,.022],j%3?'#536454':'#79816d');
    }
  }
  for(let i=0;i<4;i++){
    const z=-3.5+i*1.27;
    p.box([5.39,1.94,z],[.18,3.94,1.24],i%2?'#52645a':'#5c6c62');
    for(const y of [.31,1.84,3.35])p.box([5.286,y,z],[.042,.035,1.24],'#778274');
    for(let k=0;k<15;k++)p.box([5.29,rnd(.5,3.65),z+rnd(-.58,.58)],[.019,rnd(.08,.85),rnd(.01,.04)],'#4e6051');
  }
  for(let i=0;i<21;i++){
    const x=-3.52+i*.142;
    p.box([x,1.85,-3.34],[.085,3.55,.19],i%3?'#37473e':'#4a5647');
  }
  for(const z of [-1.43,-1.28]){
    p.bar([5.13,.3,z],[5.13,3.65,z],.042,'#525c50',.042,10);
    p.cable([[5.13,3.62,z],[5.08,3.82,z],[4.85,3.94,z+.03]],.043,iron);
  }
  // Riveted gantry, hanging service wires and old ceramic insulators.
  for(const [x,z,h] of [[-4.8,-.18,5.12],[-3.92,-3.16,5.2],[.92,-2.98,5.0],[3.13,-2.92,5.19],[5.0,-.92,4.66]]){
    p.box([x,.10,z],[.46,.18,.43],'#646856');
    p.box([x,h*.5,z],[.12,h,.22],rust);
    for(const dz of [-.105,.105])p.box([x,h*.5,z+dz],[.22,h,.032],'#775b43');
    p.box([x,h-.27,z+.12],[.36,.32,.042],iron);
    p.bar([x,h-.65,z],[x+.42,h-.1,z],.044,iron,.041,6);
    for(const y of [.32,.51,2.25,h-.25])p.box([x-.054,y,z+.14],[.036,.036,.022],'#b29a72');
    p.box([x,h,z],[.69,.11,.22],'#7f7257');
    for(const dx of [-.21,.21]){
      p.bar([x+dx,h,z],[x+dx,h+.23,z],.027,black,.023,6);
      for(let s=0;s<3;s++)p.orb([x+dx,h+.085+.045*s,z],[.064,.029,.062],ivory);
    }
  }
  for(const z of [-3.07,-2.83])p.box([.58,4.94,z],[9.22,.13,.12],'#74674f');
  for(let k=0;k<3;k++){
    const z=-3.02+k*.15;
    p.cable([[-4.75,5.12,z],[-2.3,4.65-k*.08,z+.1],[.90,5.1,z],[2.05,4.86,z],[3.1,5.31,z],[5,4.79,z+.15]],.014,black,5);
  }
  p.cable([[-4.82,5.2,-.15],[-4.68,4.68,-1.51],[-3.9,5.27,-3.16]],.029,'#393c32',6);
  // Service fence behind the sunlit grass.
  for(const x of [2.72,3.6,4.48,5.31])p.bar([x,0,-1.3],[x,1.53,-1.3],.039,iron,.035,8);
  for(const y of [.24,.86,1.4])p.bar([2.7,y,-1.3],[5.35,y,-1.3],.021,iron,.021,6);
  for(let i=0;i<30;i++){
    const x=2.72+i*.089;
    p.bar([x,.25,-1.30],[Math.min(5.34,x+.47),.25+Math.min(.47,5.34-x)*2.4,-1.30],.006,'#7c8170',.006,4);
  }
  sign(root,[3.55,1.04,-1.26],[.52,.22],['R-07','RELAY LINE'],{background:'#8a7955',ink:'#282e24'});
}

function machine(root,p) {
  const machine=new T.Group();machine.position.set(-1.58,0,-1.52);machine.rotation.y=-.12;root.add(machine);
  const b=new Parts();
  // A heavy armature, several generations of repair plates, two service pods.
  b.round([0,.23,-.08],[1.62,.42,1.12],'#4f5447');
  for(const x of [-.57,.57]){
    b.bar([x,.31,.06],[x*.72,1.28,-.08],.17,'#586251',.19,10);
    b.bar([x,.37,.2],[x*.69,1.38,.12],.071,'#9d9c80',.069,10);
    b.orb([x*.72,1.22,-.04],[.30,.28,.29],shade);
  }
  b.round([0,1.49,-.15],[1.28,.84,1.1],'#59614f',[.08,0,-.03]);
  for(let i=0;i<6;i++)b.round([0,1.24+i*.105,.431],[.92-i*.04,.041,.045],'#343d34',[0,0,-.04]);
  b.round([0,2.10,-.12],[1.50,.65,1.10],olive,[.16,0,-.09]);
  b.round([.05,2.07,.40],[.91,.61,.19],ivory,[.19,0,-.10]);
  b.round([-.47,2.04,.43],[.19,.49,.13],'#7f8670',[.19,0,-.10]);
  b.bar([0,2.30,-.07],[0,2.58,.04],.25,shade,.3,12);
  for(const x of [-.37,.42])b.bar([x,2.19,.08],[x*.63,2.67,.19],.071,'#a9a58a',.067,12);
  b.round([-.03,2.81,-.015],[1.44,.74,1.21],'#959b83',[.14,-.03,-.12]);
  b.round([-.04,3.065,-.035],[1.31,.27,1.04],'#a9ab91',[.14,-.03,-.11]);
  b.round([-.12,3.173,-.12],[.86,.09,.81],'#9aa48e',[.125,-.035,-.12]);
  b.round([.37,3.096,.103],[.31,.115,.58],'#677664',[.17,-.02,-.28]);
  b.round([-.47,3.104,.05],[.27,.12,.70],'#808f77',[.15,-.02,.21]);
  for(let i=0;i<6;i++)b.box([-.28+i*.09,3.247,-.26],[.048,.023,.24],'#535f50',[.13,-.03,-.11]);
  for(const s of [-1,1]){
    b.round([s*.523,2.66,.44],[.225,.24,.29],'#73816e',[.22,s*.23,-.13+s*.21]);
    b.cable([[s*.53,2.99,.32],[s*.63,2.83,.43],[s*.57,2.62,.46],[s*.40,2.54,.34]],.026,'#505c4e');
    b.box([s*.45,2.61,.52],[.061,.075,.045],'#989579',[.12,0,-.12]);
  }
  b.round([-.11,2.79,.568],[1.10,.315,.14],'#3a443c',[.1,-.03,-.10]);
  b.round([-.10,2.80,.647],[.90,.17,.05],'#202d28',[.10,0,-.10]);
  for(const x of [-.67,.64]) {
    b.orb([x,2.81,-.03],[.18,.26,.30],olive);
    b.bar([x,2.81,.02],[x*1.16,2.81,.02],.16,iron,.155,12);
  }
  for(let j=0;j<9;j++)b.box([.55,2.86-.036*j,.46],[.115,.016,.08],'#4b5649',[.17,0,-.12]);
  for(const [x,y,z] of [[-.54,3.16,.18],[.37,3.13,.22],[.29,2.29,.52],[-.39,2.23,.48]])b.orb([x,y,z],[.040,.03,.028],'#6b6752');
  // The articulated left pod has a light, concentric rings and a ribbed coupling.
  for(const [side,height] of [[-1,1.49],[1,1.88]]){
    const x=side*1.00;
    b.bar([side*.56,2.10,-.16],[x,height+.1,0],.23,shade,.20,12);
    b.orb([x,height+.12,-.04],[.37,.33,.39],iron);
    b.round([x*1.14,height+.07,.09],[.71,.48,.93],'#828978',[.14,0,side*.16]);
    b.bar([x*1.14,height+.02,.38],[x*1.15,height-.02,.65],.218,'#505b50',.197,14);
    b.bar([x*1.15,height-.02,.62],[x*1.15,height-.026,.69],.145,'#292f28',.14,12);
    b.cable([[side*.68,2.03,.13],[side*.90,1.64,.38],[x*1.1,height-.08,.55]],.052,black);
  }
  machine.add(b.finish(p));
  const eyeMat=new T.MeshBasicMaterial({color:'#ff9451'}),eyeGroup=new T.Group();eyeGroup.rotation.z=-.10;eyeGroup.position.set(-.10,2.806,.681);
  for(let i=0;i<6;i++){const slit=new T.Mesh(new T.BoxGeometry(.085,.055+(i%3)*.021,.026),eyeMat);slit.position.x=-.32+i*.134;eyeGroup.add(slit);}
  machine.add(eyeGroup);
  const glow=new T.Sprite(new T.SpriteMaterial({map:softMap(),color:'#70f897',transparent:true,opacity:.38,blending:T.AdditiveBlending,depthWrite:false}));
  glow.position.set(-.11,2.81,.72);glow.scale.set(1.08,.38,1);machine.add(glow);
  const pods=[];
  for(const [x,y] of [[-1.15,1.467],[1.15,1.855]]){
    const lens=new T.Mesh(new T.SphereGeometry(.08,12,8),new T.MeshBasicMaterial({color:'#e38d55'}));lens.scale.set(1,.73,.42);lens.position.set(x,y,.708);machine.add(lens);pods.push(lens);
  }
  sign(machine,[.02,2.15,.517],[.38,.15],['07','SERVICE'],{background:'#b5b39a',ink:'#484b3d'});
  return { eyeMat,pods,glow, vent: new T.Vector3(-.54,2.75,-.93) };
}

function terminals(root,p) {
  const x=.02,z=.54;
  // A service desk stands on four legs; side vents and the tube's deep bezel remain visible in profile.
  for(const dx of [-.46,.45])for(const dz of [-.26,.27]){
    p.box([x+dx,.55,z+dz],[.065,1.07,.073],'#585d50');
    p.box([x+dx,.065,z+dz],[.12,.085,.13],iron);
  }
  p.round([x,1.08,z+.09],[1.13,.13,.87],olive);
  p.round([x,1.61,z],[1.17,.91,.86],'#a9ad97');
  p.round([x,1.64,z-.37],[.92,.72,.47],'#899581',[-.09,0,0]);
  p.round([x,1.65,z+.411],[1.09,.79,.073],'#b9bca4');
  p.round([x-.026,1.66,z+.454],[.891,.61,.058],'#4b584b');
  p.round([x-.026,1.66,z+.477],[.829,.554,.042],'#25392e');
  p.box([x,1.23,z+.453],[.93,.026,.014],'#777f6f');
  for(let i=0;i<9;i++)p.box([x-.587,1.68,z-.29+i*.062],[.011,.32,.025],'#47584c');
  for(let i=0;i<5;i++)p.box([x+.49,1.42+i*.061,z+.46],[.06,.023,.023],'#606954');
  wear(root,[x-.587,1.615,z+.015],[.59,.65],-Math.PI/2,913);
  for(const dx of [-.45,.43])p.box([x+dx,1.294,z+.454],[.036,.033,.018],'#655f50');
  sign(root,[x+.21,1.317,z+.466],[.22,.066],['R/07','FIELD CRT'],{background:'#8e957f',ink:'#475146'});
  p.round([x,1.075,z+.59],[1.07,.092,.48],ivory,[.09,0,0]);
  for(let row=0;row<4;row++)for(let col=0;col<12;col++)
    p.round([x-.423+col*.075,1.132-row*.007,z+.421+row*.072],[.065,.033,.054],row===3&&col>2&&col<9?'#9b9e87':'#657060',[.1,0,0]);
  const screenMap=canvasMap(192,128);screenMap.texture.minFilter=T.LinearMipmapLinearFilter;screenMap.texture.generateMipmaps=true;
  const screen=new T.Mesh(new T.PlaneGeometry(.785,.515),new T.MeshBasicMaterial({map:screenMap.texture,toneMapped:false}));
  screen.position.set(x-.026,1.664,z+.501);root.add(screen);
  const area=new T.Mesh(new T.BoxGeometry(1.16,1.08,1.05),new T.MeshBasicMaterial({visible:false}));
  area.position.set(x,1.55,z+.12);root.add(area);
  const cx=1.62,cz=-.25;
  p.round([cx,1.01,cz],[.95,1.98,.80],'#aaab8f');
  p.round([cx,1.05,cz+.408],[.86,1.68,.045],'#b7b49a');
  p.round([cx,2.29,cz-.09],[.84,.66,.68],ivory);
  p.round([cx+.024,2.34,cz+.257],[.55,.37,.05],'#545d4e');
  p.box([cx,2.72,cz-.04],[.98,.066,.82],'#c3bda1');
  wear(root,[cx,1.05,cz+.439],[.78,1.57],0,9284);
  wear(root,[cx-.479,1.02,cz],[.68,1.74],-Math.PI/2,1644);
  for(let j=0;j<3;j++){
    p.bar([cx-.17+j*.17,2.32,cz+.284],[cx-.17+j*.17,2.32,cz+.317],.049,'#879480',.050,12);
    p.box([cx-.17+j*.17,2.24,cz+.290],[.050,.017,.03],'#8b907d');
  }
  for(let i=0;i<11;i++)p.box([cx,.75+i*.062,cz+.443],[.67,.026,.034],'#6e7360');
  p.round([cx+.26,1.47,cz+.45],[.06,.21,.043],iron);
  sign(root,[cx,1.75,cz+.44],[.56,.19],['R / 07','EASTERN RAIL'],{background:'#a69d79',ink:'#424a3c'});
  for(let i=0;i<5;i++){
    const a=-1.61+(i-2)*.19;
    p.cable([[a,1.57+i*.16,-.98],[a+.09,1.22,-.64],[a+.26,.45,-.19],[a+.61,.15,.20],[-.48+i*.105,.28,.36],[-.40+i*.14,1.15,.41]],i<2?.041:.025,i%2?'#43483b':'#373f35');
  }
  for(let k=0;k<2;k++)p.cable([[-2.70,1.44,-.82],[-2.72,.95,-.48],[-2.48,.32,.13],[-1.9,.13,.64],[-1.16,.16,.79],[-.41,.90,.84]],.035+k*.009,k?'#635e48':'#43483c');
  p.cable([[-1.25,2.49,-1.19],[-.78,1.91,-.81],[-.48,.78,-.30],[.34,.32,-.22],[1.47,1.02,-.54]],.044,'#4c5043');
  p.round([-3.61,.52,1.02],[.68,.98,.58],'#858e78');p.box([-3.61,.64,1.327],[.49,.52,.023],'#5c685a');
  for(let k=0;k<5;k++)p.box([-3.61,.47+k*.069,1.343],[.37,.025,.014],shade);
  return { screenMap, pick:area };
}

export function buildEnvironment(root, material, clock) {
  const p=new Parts();
  earthAndRails(root,p);backdrop(root,p);
  const device=machine(root,material), term=terminals(root,p);
  growFoliage(root,p,clock);root.add(p.finish(material));
  const contactMaterial=new T.MeshBasicMaterial({map:softMap(),color:'#151d13',transparent:true,opacity:.64,depthWrite:false});
  for(const [x,z,w,d] of [[0,.52,2,1.65],[1.60,-.22,1.48,1.32],[-1.63,-1.38,2.4,1.72],[.60,1.60,.95,.59]]){
    const m=new T.Mesh(new T.PlaneGeometry(w,d),contactMaterial);m.rotation.x=-Math.PI/2;m.position.set(x,.078,z);root.add(m);
  }
  function update(state) {
    const {ctx,texture}=term.screenMap;
    if(state.phase==='tuning'){
      paintScope(ctx,192,128,state,true);
      if(state.report==='mismatch'){ctx.fillStyle='#ffe8b8';ctx.font='bold 13px monospace';ctx.fillText('RECHECK',5,16);}
    }else{
      const linked=state.phase==='linked';
      ctx.fillStyle=linked?'#214e39':'#0d2e25';ctx.fillRect(0,0,192,128);
      ctx.fillStyle='#b4f3bc';ctx.font='bold 15px monospace';ctx.fillText(linked?'RX / ACK':'RELAY / 07',9,25);
      ctx.fillRect(9,33,165,2);ctx.font='13px monospace';ctx.fillText(linked?'LINK ESTABLISHED':'CARRIER SEARCH',9,55);
      ctx.fillText(linked?'MESSAGE RECEIVED':'> STAND BY _',9,79);
      for(let j=0;j<11;j++)ctx.fillRect(10+j*13,113-(j*7%16),7,4+j*7%16);
    }
    ctx.fillStyle='rgba(5,18,25,.18)';for(let y=1;y<128;y+=3)ctx.fillRect(0,y,192,1);
    texture.needsUpdate=true;
    device.eyeMat.color.set(state.phase==='linked'?'#a3ff96':state.report==='mismatch'?'#ff9a5b':'#6fe596');
    device.glow.material.color.copy(device.eyeMat.color);device.glow.material.opacity=state.phase==='linked'?.64:.37;
    device.pods.forEach((m,i)=>m.material.color.set(state.phase==='linked'||(state.phase==='tuning'&&state.dials[i]===state.target[i])?'#93ff9c':'#e98048'));
  }
  return { update, pick:term.pick, vent:device.vent };
}
