import * as T from './vendor/three.js'
const v=(...args)=>new T.Vector3(...args), up=v(0,1,0)
const cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,16)
const edges=new T.EdgesGeometry(cube).attributes.position
const solid=new T.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})
const batches=new Map(), dummy=new T.Object3D()
export const model=new T.Group(), groups={},flows=[]
function group(name,parent=model){
 const g=new T.Group();parent.add(g);groups[name]=g
 batches.set(g,{boxes:[],rods:[],lines:[]});return g
}
const site=group('Site'),shell=group('Envelope'),roof=group('Roof'),frame=group('Structure'),supports=group('Supports',frame),floor=group('Deck'),yard=group('Heat rejection'),racks=group('Compute'),power=group('Electrical'),cool=group('Cooling'),net=group('Network'),tray=group('Sled',racks),door=group('Entry',shell)
function line(g,...p){const list=batches.get(g).lines;for(let i=1;i<p.length;i++)list.push(...p[i-1],...p[i])}
function shape(g,x,y,z,w,h,d,c,rot,edge){
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d)
 if(rot?.isQuaternion)dummy.quaternion.copy(rot)
 else dummy.rotation.set(...(rot||[0,0,0]))
 dummy.updateMatrix()
 const mat=dummy.matrix.clone(),b=batches.get(g)
 if(edge===null)b.rods.push([mat,c])
 else b.boxes.push([mat,c])
 if(edge)for(let i=0;i<edges.count;i++)b.lines.push(...v().fromBufferAttribute(edges,i).applyMatrix4(mat).toArray())
}
function box(g,x,y,z,w,h,d,c=238,edge=true,rot){shape(g,x,y,z,w,h,d,c,rot,edge)}
function beam(g,p,q,r,c=80,square=false,edge=false){
 const a=v(...p),b=v(...q),dir=b.clone().sub(a),mid=a.lerp(b,.5)
 shape(g,...mid.toArray(),r,dir.length(),r,c,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),square?edge:null)
}
function pipe(g,p,r,c,flow=0){
 for(let i=1;i<p.length;i++)beam(g,p[i-1],p[i],r,c)
 if(flow){
 if(flow<0)p=[...p].reverse()
 const path=new T.CurvePath()
 for(let i=1;i<p.length;i++)path.add(new T.LineCurve3(v(...p[i-1]),v(...p[i])))
 const mesh=new T.InstancedMesh(new T.SphereGeometry(r*1.48,8,6),new T.MeshBasicMaterial({color:flow>0?0xffffff:0x181818}),Math.ceil(path.getLength()/Math.max(12*r,.29)))
 mesh.frustumCulled=false;g.add(mesh);flows.push({path,mesh,speed:Math.abs(flow),g})
 }
}
function sign(g,text,x,y,z,w,h,side=0,bg=null,ink='#15181b'){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256
 const ctx=canvas.getContext('2d')
 if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,1024,256)}
 ctx.fillStyle=ink;ctx.font='bold 210px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.scale(980/ctx.measureText(text).width,1.35);ctx.fillText(text,512/(980/ctx.measureText(text).width),103)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 o.position.set(x,y,z);o.rotation.y=side;g.add(o)
}
function contact(g,x,y,z,w,d,alpha){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d');ctx.filter='blur(7px)';ctx.fillRect(16,16,96,96)
 const o=new T.Mesh(new T.PlaneGeometry(w*1.33,d*1.33),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),color:0,opacity:alpha,transparent:true,depthWrite:false}))
 o.position.set(x,y,z);o.rotation.x=-Math.PI/2;g.add(o)
}
let seed=456
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const pi=Math.PI
// Site benchmark is the finished floor. Context is illustrative high desert terrain.
box(site,0,-.66,0,300,.10,300,255,false)
for(let i=-80;i<=80;i+=2){
 line(site,[-80,-.602,i],[80,-.602,i]);line(site,[i,-.602,-80],[i,-.602,80])
}
for(let i=-50;i<=50;i+=10)for(let j=-50;j<=50;j+=10){
 line(site,[i-.28,-.596,j],[i+.28,-.596,j]);line(site,[i,-.596,j-.28],[i,-.596,j+.28])
}
for(let s of [-1,1]){
 for(let k=0;k<65;k++){
 let last
 for(let x=-80;x<80;x+=.6){
 const z=s*(13+k*.55+Math.sin(x*.31+k*.1)*1.1+Math.sin(x*.63-k*.14)*.26)
 const p=[x,-.59+Math.pow(k/65,1.5)*(3+1.8*Math.sin(x*.215)+1.2*Math.cos(k*.19+x*.09)+random()*.23),z]
 if(last)line(site,last,p);last=p
 }
 }
}
const trees=group('Trees',site)
function pine(x,z,h){
 const y=-.6
 line(trees,[x,y,z],[x,y+h,z])
 for(let i=0;i<220;i++){
 const t=random()*.83+.15,a=random()*pi*2,l=(1-t)*(.05+.21*random()),dx=h*l*Math.cos(a),dz=h*l*Math.sin(a)
 const by=y+t*h
 line(trees,[x,by,z],[x+dx*.8,by-l*h*.55,z+dz*.8],[x+dx,by-l*h*.4,z+dz])
 for(let j=0;j<3;j++){
 const f=.4+random()*.6
 line(trees,[x+dx*f,by-l*h*.5*f,z+dz*f],[x+dx*f*1.18,by-l*h*.55*f+random()*h*.06,z+dz*f*1.18])
 }
 }
}
for(let i=0;i<48;i++)pine(random()*66-32,-14-random()*12,2+random()*6)
for(let i=0;i<23;i++)pine(22+random()*12,random()*29-11,2+random()*5)
for(let [x,z,h] of [[-24,6,4],[-24,8,3],[-18,-10,4.8],[-20,-9,3],[14,17,4],[16,15,5],[18,16,3],[-13,21,3]])pine(x,z,h)
box(floor,0,-.57,0,35,.1,16,240)
for(let i=-17;i<=17;i+=2)line(floor,[i,-.514,-8],[i,-.514,8])
for(let s of [-1,1]){
 for(let x=-19;x<=19;x+=2)box(site,x,-.599,10*s,1,.005,.065,162,false)
 for(let z of [8.4,11.6,11.8])box(site,0,-.6,z*s,46,.01,.034,163,false)
 for(let x=-16;x<=16;x+=4){
 beam(floor,[x,-.52,s*7.5],[x,.27,s*7.5],.07,52)
 beam(floor,[x,.11,s*7.5],[x,.21,s*7.5],.071,244)
 }
}
contact(site,0,-.593,0,35,16,.45);contact(floor,0,-.506,0,32,13.5,.53)
box(floor,0,-.28,0,30.6,.46,12.6,168)
box(floor,0,-.09,0,30.4,.18,12.4,245)
for(let i=-14;i<=14;i++)line(floor,[i,.004,-6],[i,.004,6])
for(let i=-6;i<=6;i++)line(floor,[-15,.004,i],[15,.004,i])
// Five 6 m primary bays with built-up beams and bolted base plates.
for(let i=-15;i<=15;i+=6){
 for(let s of [-1,1]){
 const z=s*5.8
 box(frame,i,2.96,z,.13,5.92,.26,149)
 for(let d of [-1,1]){
 box(frame,i+d*.125,2.96,z,.035,5.92,.34,220)
 for(let q of [-1,1])beam(frame,[i+d*.19,0,z+q*.19],[i+d*.19,.13,z+q*.19],.024,55)
 }
 box(frame,i,.034,z,.52,.068,.54,115)
 beam(frame,[i,4.6,z],[i,5.82,z-s*1.35],.16,205,true,true)
 }
 box(frame,i,5.78,0,.16,.36,12,160)
 for(let y of [5.58,5.99])box(frame,i,y,0,.38,.05,12,235)
}
for(let z=-6;z<=6;z+=1.5)box(frame,0,5.98,z,30,.21,.14,192)
for(let s of [-1,1]){
 const z=6*s
 box(shell,0,3,z,30,5.94,.1,66)
 for(let y of [.23,.47,5.55,5.85])box(shell,0,y,z+s*.1,30.3,.14,.18,210)
 for(let i=0;i<10;i++){
 const x=-13.5+i*3
 box(shell,x,2.86,z+s*.089,2.95,4.52,.135,245)
 for(let j=0;j<23;j++)box(shell,x-1.38+j*.125,2.88,z+s*.171,.028,4.46,.032,201,false)
 for(let j=0;j<6;j++)box(shell,x,5.16+j*.055,z+s*.16,2.91,.02,.07,163,false)
 for(let j=0;j<5;j++)box(shell,x,.035+j*.035,z+s*.13,2.9,.015,.05,175,false)
 if(i%3===1){
 box(shell,x,1.52,z+s*.21,2.52,1.72,.11,54)
 for(let j=0;j<19;j++)box(shell,x,.74+j*.085,z+s*.30,2.43,.035,.14,183,false,[.25*s,0,0])
 }
 }
 for(let x=-15;x<=15;x+=3){
 box(shell,x,2.98,z+s*.22,.17,5.72,.21,226)
 for(let y of [.42,2.85,5.48])box(shell,x,y,z+s*.34,.21,.31,.04,150)
 }
 for(let x of [-12,6])for(let t of [-1,1])beam(shell,[x-2.88*t,.54,z+s*(.47+t*.07)],[x+2.88*t,5.46,z+s*(.47+t*.07)],.112,212,true,true)
 for(let x of [-14.5,-6.5,2.5,11.5]){
 box(shell,x,4.62,z+s*.26,.42,.14,.2,45)
 box(shell,x,4.56,z+s*.32,.38,.04,.22,255)
 }
}
// West portal and identification wall
for(let j=-5;j<=5;j++)box(shell,14.91,3,j*1.1,.062,5.96,1.09,232)
box(shell,14.75,1.32,0,.2,2.64,2.12,65)
for(let s of [-1,1])box(shell,14.62,1.28,s*.503,.12,2.54,.99,171)
sign(shell,'NX-1',14.86,3.82,0,2.1,.8,-pi/2)
box(shell,15.01,3,0,.16,6,12,223)
for(let s of [-1,1]){
 box(shell,-15,3,3.66*s,.24,6,4.68,243)
 for(let i=0;i<4;i++)line(shell,[-15.125,0,s*(1.38+i*1.15)],[-15.125,6,s*(1.38+i*1.15)])
 for(let i=1;i<5;i++)line(shell,[-15.125,i*1.2,1.32*s],[-15.125,i*1.2,6*s])
 box(shell,-15.21,3,5.85*s,.19,6,.19,120)
 box(shell,-15.16,1.42,1.4*s,.42,2.84,.23,48)
 box(door,-15,1.4,s*.66,.08,2.8,1.31,54)
 box(door,-15.06,1.56,s*.66,.04,1.9,1.08,99)
 box(door,-15.13,1.26,s*.16,.06,.68,.038,230)
 for(let i=0;i<5;i++)box(shell,-15.18,.16+i*.065,s*3.62,.1,.03,4.32,92,false)
}
box(shell,-15,4.45,0,.24,3.1,2.66,245)
box(shell,-15.1,2.9,0,.3,.26,2.84,42)
box(shell,-16,3.1,0,2.56,.16,4,60)
box(shell,-16,3.19,0,2.6,.045,4.1)
for(let s of [-1,1])beam(shell,[-17.05,3.2,s*1.8],[-15.15,4.3,s*1.8],.028,70)
sign(shell,'NX-1',-15.134,4.23,3.59,3.48,1.36,-pi/2)
sign(shell,'F L E X N O D E',-15.138,3.41,3.53,3.21,.26,-pi/2)
for(let i=0;i<26;i++)box(shell,-15.18,2.97,-5.48+i*.147,.16,4.83,.045,127,false)
box(shell,-15.23,1.32,1.93,.17,.45,.23,42)
box(floor,-16.05,-.26,0,2.1,.52,3.7)
for(let i=0;i<4;i++)box(floor,-17.27-i*.34,-.31-.065*i,0,.34,.62-.13*i,3.7,215)
for(let s of [-1,1]){
 const z=s*1.69
 for(let [x,y] of [[-15.5,0],[-17,0],[-18.3,-.5]])beam(floor,[x,y,z],[x,y+.95,z],.036,70)
 for(let y of [.5,.96])pipe(floor,[[-15.4,y,z],[-17,y,z],[-18.4,y-.52,z]],.032,65)
}
// Doubly curved standing seam roof. Maximum rise 0.55 m.
const crown=(x,z)=>6.15+.55*(1-.24*(x/15.4)**2-.76*(z/6.5)**2)
for(let j=0;j<40;j++){
 const x=-15.4+j*.77
 for(let i=0;i<26;i++){
 const z=-6.5+i*.5,a=crown(x,z),b=crown(x,z+.5)
 box(roof,x+.385,crown(x+.385,z+.25)-.062,z+.25,.774,.13,.504,249,false,[Math.atan((a-b)*2),0,(crown(x+.77,z)-a)/.77])
 line(roof,[x,a+.024,z],[x,b+.024,z+.5])
 }
}
for(let s of [-1,1]){
 for(let z=-6.5;z<6.5;z+=.5){
 const x=s*15.4
 box(roof,x,crown(x,z+.25)-.15,z+.25,.09,.31,.505,220,false,[Math.atan(2*(crown(x,z)-crown(x,z+.5))),0,0])
 for(let h of [0,-.3])line(roof,[x,crown(x,z)+h,z],[x,crown(x,z+.5)+h,z+.5])
 }
 box(roof,0,6.04,s*6.5,30.93,.34,.12,226)
 box(roof,0,5.83,s*6.46,30.85,.076,.14,64)
 box(roof,0,6.24,s*6.5,30.95,.056,.17,238)
}
// Roof plant on a continuous secondary steel grillage
for(let z of [-4.8,-2.4])box(yard,1,6.75,z,25.2,.26,.18,76)
for(let k=0;k<4;k++){
 const x=-8+k*6
 box(yard,x,7.42,-3.6,5.78,1.04,2.86,218)
 box(yard,x,7.98,-3.6,5.92,.14,2.96,245)
 for(let s of [-1,1]){
 box(yard,x,7.45,-3.6+s*1.44,5.68,.82,.06,61)
 for(let j=0;j<11;j++)box(yard,x,7.09+j*.07,-3.6+s*1.49,5.68,.024,.06,168,false)
 for(let j=-2;j<=2;j++)box(yard,x+j*1.4,7.44,-3.6+s*1.53,.083,.98,.074)
 for(let j=-1;j<=1;j++)box(yard,x+s*2.91,7.44,-3.6+j*.93,.06,.92,.88,220)
 }
 for(let i=-1;i<=1;i++){
 const a=x+i*1.89
 beam(yard,[a,8,-3.6],[a,8.21,-3.6],.86,82)
 beam(yard,[a,8.21,-3.6],[a,8.27,-3.6],.19,225)
 for(let j=0;j<10;j++)box(yard,a+.51*Math.cos(j*.628),8.22,-3.6+.51*Math.sin(j*.628),.56,.04,.18,180,false,[0,-j*.628,0])
 for(let r=.26;r<.91;r+=.126)line(yard,...Array.from({length:33},(_,n)=>[a+r*Math.cos(n*pi/16),8.286,-3.6+r*Math.sin(n*pi/16)]))
 }
 for(let z of [-1.46,-.98])pipe(yard,[[x,7.55,-2.15],[x,7.55,z],[x,7,z]],.089,130)
}
for(let z of [-1.46,-.98]){
 pipe(yard,[[-11,7,z],[12.8,7,z],[12.8,3.5,z],[11.3,3.5,z]],.153,z===-.98?66:175,z===-.98?2:-2)
 for(let i=-10;i<=12;i+=2)beam(yard,[i,7,z],[i+.09,7,z],.189,74)
}
for(let i=-12;i<=14;i+=2)box(yard,i,6.74,-1.21,.12,.19,1.1,130)
for(let x of [-12.7,12.7]){
 for(let z of [1.4,3.65]){
 box(roof,x,6.79,z,2.1,.32,1.52,201)
 box(roof,x,6.99,z,2.18,.09,1.6,238)
 for(let i=-4;i<=4;i++)box(roof,x+i*.22,7.05,z,.11,.045,1.4,178,false)
 }
}
for(let x=-10.5;x<=10.5;x+=3){
 for(let z of [3.92,4.86])box(roof,x,6.58,z,.17,.22,.24,100)
}
for(let z of [3.92,4.86]){
 box(roof,0,6.73,z,21.14,.12,.14,192)
 for(let x=-10;x<=10;x+=2)box(roof,x,6.73,z,.12,.16,.19,109)
}
// Interior equipment rows. Separate cages for two incompatible scale-up fabrics.
for(let side of [-1,1]){
 const z=side*2.06, width=side<0?.8:1.2
 contact(racks,-1,.013,z,15,1.9,.55)
 for(let i=0;i<10;i++){
 const x=-7.75+i*1.5,w=width,front=z-side*.702
 box(racks,x,1.18,z,w,2.36,1.4,62)
 for(let f of [-1,1]){
 box(racks,x+f*(w/2-.019),1.18,z,.036,2.36,1.41,192)
 box(racks,x+f*(w/2-.05),1.18,front-side*.015,.043,2.36,.052,167)
 box(racks,x,1.18+f*1.13,z,w,.096,1.45,200)
 }
 if(!i){
 // Vented end-of-row access panels
 for(let d of [-1,1]){
 const zz=z+d*.33
 box(racks,x-w/2-.02,1.18,zz,.035,2.12,.64,151)
 for(let y of [.49,1.87]){
 box(racks,x-w/2-.042,y,zz,.02,.51,.54,68)
 for(let j=-8;j<=8;j++)box(racks,x-w/2-.055,y+j*.028,zz,.012,.01,.52,155,false)
 }
 box(racks,x-w/2-.05,1.18,zz+.23,.048,.15,.026,63)
 }
 sign(racks,side<0?'NVL72':'MI455X',x-w/2-.046,1.3,z-.33,.42,.1,-pi/2)
 }
 const id=(side<0?'N':'A')+'–'+String(i+1).padStart(2,'0')
 sign(racks,id,x,2.217,front-side*.015,.39,.093,side<0?0:pi,'#fafafa')
 if(side>0){
 // Generic Helios cabinet faces, no inferred board-level layout
 for(let j=0;j<18;j++){
 const y=.205+j*.109
 box(racks,x,y,front-.03,1.04,.104,.064,186,false)
 for(let a of [-1,1]){
 box(racks,x+a*.254,y,front-.067,.48,.076,.02,50,false)
 for(let f=-3;f<=3;f++)box(racks,x+a*.254+f*.055,y,front-.08,.031,.032,.01,148,false)
 }
 }
 }
 else for(let j=0;j<39;j++){
 const y=.22+j*.04445
 const shelf=j<6||j>=33,sw=j>=15&&j<24
 if(shelf&&j%3)continue
 const g=i===0&&side===-1&&j===29?tray:racks
 const yy=shelf?y+.04445:y
 box(g,x,yy,front-side*.029,w-.16,shelf?.126:.041,.06,shelf?204:sw?103:166,false)
 for(let l=0;l<(shelf?6:4);l++){
 const n=shelf?6:4,length=(w-.19)/n
 box(g,x+(l+.5-n*.5)*length,yy,front-side*.064,length*.88,shelf?.097:.026,.013,shelf?63:40,false)
 if(i<3||l===0)box(g,x+(l+.18-n*.5)*length,yy,front-side*.072,.009,.012,.006,249,false)
 }
 if(i<2)for(let f of [-1,1])box(g,x+f*(w/2-.1),yy,front-side*.08,.018,.029,.065,92,false)
 }
 for(let f of [-1,1]){
 const a=x+f*(w/2-.085),back=z+side*.78
 pipe(cool,[[a,.18,back],[a,2.46,back],[a,2.72,back+side*.21],[a,3.06+f*.16,side*3.46]],.043,f===1?70:215,i===0?-f*.44:0)
 for(let j=0;j<15;j++){
 const y=.32+j*.121
 beam(cool,[a,y,back],[a,y+.042,back],.058,116)
 beam(cool,[a,y,back],[a-f*.15,y,z+side*.7],.018,184)
 }
 box(racks,x+f*.095,1.21,back,.085,2.14,.096,169)
 }
 for(let j=0;j<6;j++){
 const a=x-.15+j*.058
 pipe(net,[[a,3.83,side*1.68],[a,3.62,side*1.41],[a,2.71,side*1.41],[a+.08,2.38,side*1.7]],.015,j%2?78:155,i===0&&j===2?.5:0)
 }
 box(power,x,4.09,z,.43,.46,.44,218)
 box(power,x,4.08,z+side*.23,.345,.34,.043,165)
 box(power,x,4.09,z+side*.26,.136,.22,.028,62)
 box(power,x,4.135,z+side*.29,.078,.06,.06,218)
 for(let f of [-1,1])for(let q of [-1,1])beam(power,[x+.14*f,4.08+q*.13,z+side*.24],[x+.14*f,4.08+q*.13,z+side*.26],.012,85)
 box(power,x,4.12,z-side*.24,.29,.21,.052,51)
 for(let f of [-1,1])pipe(power,[[x+f*.13,3.9,z],[x+f*.13,3.71,z],[x+f*.13,3.4,z+side*.4],[x+f*.13,2.32,z+side*.4]],.047,66,f===1?.8:0)
 }
 for(let f of [-1,1]){
 const y=3.06+f*.16
 pipe(cool,[[10,y,side*4.56],[10,y,side*3.46],[-8.81,y,side*3.46]],.116,f>0?61:206,f>0?1:-1)
 for(let x=-9;x<=9;x+=1.5)beam(cool,[x,y,side*3.46],[x+.091,y,side*3.46],.156,110)
 box(net,0,3.8,side*1.7+f*.26,21,.15,.035,148)
 box(power,0,4.39+f*.121,z,21,.034,.41,112)
 }
 for(let x=-10.4;x<=10.4;x+=.22)box(net,x,3.73,side*1.7,.034,.034,.55,141,false)
 for(let j=0;j<11;j++)pipe(net,[[10.45,2,side*1.7-.21+j*.042],[10.45,3.81,side*1.7-.21+j*.042],[-9.4,3.81,side*1.7-.21+j*.042]],.019,j%2?62:162,j%4===1?2:0)
 box(power,0,4.39,z,21,.21,.35,226)
 pipe(power,[[10.7,2,z],[10.7,4.39,z],[10.7,4.39,z-side*.213],[-10.5,4.39,z-side*.213]],.044,64,3)
 for(let x=-9;x<=9;x+=1.5){
 box(power,x,4.39,z,.09,.35,.47,120)
 for(let zz of [side*1.4,side*2.4,side*3.73])beam(supports,[x,3.49,zz],[x,5.98,zz],.019,101)
 box(supports,x,3.52,side*2.56,.076,.091,2.5,184)
 }
 for(let z of [3.68,4.18]){
 pipe(cool,[[11.28,3.52,side*1.2],[11.28,3.52,side*z],[11.28,2.58,side*z]],.116,124)
 }
 for(let x=-12;x<=12;x+=3){
 box(supports,x,4.86,side*.93,2.82,.123,.26,112)
 box(supports,x,4.78,side*.93,2.75,.05,.22,255)
 }
 for(let i=0;i<6;i++){
 const x=-7.6+i*3
 box(cool,x,1.18,side*5.21,2.83,2.36,1.05,225)
 for(let j=0;j<22;j++)box(cool,x,.46+j*.077,side*4.67,2.56,.041,.056,87,false)
 }
 for(let j=0;j<4;j++){
 const x=9+j*1.36
 box(cool,x,1.29,side*4.72,1.32,2.58,1.37,165)
 box(power,x,1.28,side*2.15,1.3,2.56,1.32,207)
 }
}
// Sliding tray in N-01, modelled at a nominal 1 RU pitch.
const ty=.22+29*.04445
box(tray,-7.75,ty-.018,-1.936,.637,.008,1.1,134)
for(let i of [-1,1]){
 box(tray,-7.75+i*.315,ty,-1.91,.01,.035,1.11,184)
 box(tray,-7.75+i*.305,ty,-1.91,.012,.009,1.11,110)
 for(let k=0;k<8;k++)box(tray,-7.75+i*.293,ty+.001,-1.49-.122*k,.018,.019,.033,193)
 for(let j=0;j<4;j++){
 const x=-7.75+i*(.039+.067*j)
 box(tray,x,ty+.003,-1.439,.063,.024,.11,180)
 for(let f=-2;f<=2;f++)box(tray,x+f*.01,ty+.017,-1.44,.004,.006,.09,72,false)
 }
}
for(let i of [-1,1]){
 const x=-7.75+i*.155
 box(tray,x,ty-.009,-1.95,.296,.009,1,61)
 for(let j=0;j<3;j++){
 const z=-1.63-j*.243
 box(tray,x,ty,z,.192,.011,.18,141)
 box(tray,x,ty+.012,z,.161,.013,.15,224)
 for(let f=-6;f<=6;f++)box(tray,x+.009*f,ty+.02,z,.003,.002,.093,168,false)
 for(let a of [-1,1]){
 beam(tray,[x+a*.079,ty+.02,z],[x+a*.079,ty+.033,z],.009,80)
 for(let d of [-1,1])box(tray,x+a*.095,ty+.01,z+d*.048,.015,.009,.048,44,false)
 }
 for(let k of [-1,1]){
 pipe(tray,[[x+k*.096,ty+.02,z],[x+k*.115,ty+.02,z],[x+k*.115,ty+.02,z-.26]],.009,122)
 for(let l=0;l<5;l++)box(tray,x+k*.072,ty+.021,z+.028*l-.056,.007,.005,.01,53,false)
 }
 }
 for(let k=-5;k<=5;k++)box(tray,x+k*.024,ty+.006,-2.363,.012,.022,.123,152)
}
// Batch repeated geometry by subsystem for independent visibility.
for(const [g,b] of batches){
 for(const [geo,instances] of [[cube,b.boxes],[cylinder,b.rods]]){
 if(!instances.length)continue
 const mesh=new T.InstancedMesh(geo,solid,instances.length)
 instances.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,new T.Color(c*65793))})
 mesh.castShadow=g!==site;mesh.receiveShadow=true;g.add(mesh)
 }
 if(!b.lines.length)continue
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(b.lines,3))
 const faint=g===site||g===trees
 const outline=new T.LineSegments(geo,new T.LineBasicMaterial({color:faint?0x767a7c:0x15181b,transparent:true,opacity:g===site?.215:g===trees?.29:g===roof?.48:.73,depthWrite:false}))
 g.add(outline)
}
batches.clear()
