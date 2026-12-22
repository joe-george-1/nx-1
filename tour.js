import * as T from './vendor/three.js'
import {model,groups,flows} from './model.js'
const $=s=>document.querySelector(s), pad=n=>String(n).padStart(2,'0'),vec=a=>new T.Vector3(...a)
const stages=[
 ['Exterior','Site overview','A 4.5 MW AI compute module with a curved roof and liquid-cooled racks, set in the high desert of Central Oregon.',
 [-43,23,53],[0,2.7,0],22.3,
 [['Paraboloid roof',[-4,6.65,1],-.04,-.227],['Heat rejection',[9,8.25,-3],.08,-.12],['Entry portal',[-17,3.2,1.3],-.075,.032],['Panel enclosure',[6,3.5,6.25],.1,.085]]],
 ['Access','Entry portal','A 2.64 m opening leads directly into the service aisle. The canopy extends past the landing. A reader beside the doors controls access to the hall.',
 [-23,2.32,2.1],[-15,1.85,0],38,
 [['Steel canopy',[-16,3.18,1],.13,-.13],['Access reader',[-15.27,1.34,1.93],.075,.1],['Landing',[-16.04,0,1.34],.095,.07]]],
 ['Compute','Compute hall','Ten NVIDIA racks face ten AMD Helios racks across a shared aisle. Each row holds 720 GPUs. Scale-up links stay within each rack.',
 [-12,1.68,.02],[1,1.86,0],61,
 [['Vera Rubin NVL72',[-7.75,1.53,-1.28],-.08,.13],['Helios · MI455X',[-7.75,1.74,1.28],.08,.14],['Service aisle',[-5,0,0],.07,.12]]],
 ['Connectivity','Signal paths','Overhead ladder trays carry scale-out links from the network end of the hall. Bundles drop into each rack, separate from the power feeds.',
 [-10.12,4.66,.16],[-6.88,3.64,-1.8],44,
 [['Fiber bundle',[-7.58,3.84,-1.64],.07,-.15],['Rack drop',[-7.69,2.85,-1.41],.09,.09],['Ladder tray',[-5.9,3.8,-1.44],.085,-.07]]],
 ['Electrical','Power delivery','Tap boxes branch from the AC busway to individual racks. In the NVIDIA row, power shelves convert AC to 54 V DC for the internal busbar.',
 [-10.25,4.06,-4.1],[-7.35,3.61,-2.1],42,
 [['AC busway',[-6,4.4,-2.23],-.1,-.08],['Tap box',[-7.75,4.12,-2.19],.115,-.1],['Rack feed',[-7.88,3.19,-2.46],.12,.1]]],
 ['Thermal','Coolant flow','Supply water branches into rear manifolds and feeds cold plates. A separate return header carries heated water back to the cooling distribution units.',
 [-10.08,2.92,-4.57],[-7.32,2.21,-3.03],48,
 [['Supply',[-7.78,3.22,-3.46],.105,-.09],['Return',[-7.9,2.9,-3.53],.13,.04],['Rack manifold',[-8.065,1.88,-2.84],.11,.12]]],
 ['Hardware','Rack architecture','NVIDIA Vera Rubin NVL72 combines 18 compute trays and nine NVLink 6 switch trays. Four power shelves flank the compute banks.',
 [-8.28,1.55,.93],[-7.75,1.22,-1.36],63,
 [['Compute · 18 × 1U',[-7.55,1.54,-1.27],.115,-.065],['NVLink 6 · 9 × 1U',[-7.55,1.02,-1.27],.115,.04],['Power · 4 × 3U',[-7.55,.31,-1.27],.1,.07]]],
 ['Installation','Compute tray','A 1U sled slides out along the front service axis. Two boards carry four Rubin GPUs and two Vera CPUs beneath liquid cold plates. Scroll back to seat the tray.',
 [-8.39,2.31,-.03],[-7.75,1.5,-.78],48,
 [['Rubin GPU',[-7.595,1.53,-.53],.09,-.14],['Vera CPU',[-7.905,1.53,-1.02],-.11,.14],['Cold plate',[-7.905,1.53,-.53],.105,.085]]],
 ['Heat rejection','Roof plant','A heat exchanger isolates the rack loop from the facility water circuit. Rooftop coils transfer heat to outdoor air, with fans drawing air up through the array.',
 [-14,14,5],[-5.5,7.55,-2.8],35,
 [['Axial fan',[-8,8.27,-3.6],.08,-.15],['Coil bank',[-6.5,7.4,-2.08],.11,.1],['Facility loop',[-8,7,-.98],.08,.14]]],
 ['Structure','Steel chassis','Five 6 m bays span the 30 m module. With the envelope and services removed, the transverse frames, knee braces and anchor plates are exposed.',
 [-31,20,40],[0,2.62,0],32,
 [['Portal frame',[-3,5.92,1],-.08,-.135],['Knee brace',[9,5.08,5.27],.085,-.105],['Base plate',[-9,.1,5.8],.085,.12]]]
]
const view=$('main'),canvas=$('#viewport')
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}
catch(error){
 $('#loading').textContent='This 3D tour needs WebGL 2. Enable hardware acceleration or try another browser.'
 throw error
}
canvas.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,.025,250)
scene.background=new T.Color(0xffffff);scene.fog=new T.Fog(0xffffff,70,102)
scene.add(model,new T.HemisphereLight(0xffffff,0xe4e5eb,2.22))
const sun=new T.DirectionalLight(0xfffefd,2.05)
sun.position.set(-24,38,-14)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:1,far:90})
sun.shadow.normalBias=.012;sun.shadow.bias=-.00016;sun.shadow.radius=3
scene.add(sun);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const ambient=new T.DirectionalLight(0xffffff,0);scene.add(ambient);ambient.position.set(-3,5,2)
let W,H,mobile,progress=0,target=0,chapter=-1,dirty=true,prevTime=0,lastLayer='',timer
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const disabled=new Set()
const nav=$('nav')
stages.forEach(([cat,title],i)=>{
 const btn=document.createElement('button');btn.title=title;btn.textContent=pad(i+1)
 btn.setAttribute('aria-label',pad(i+1)+' '+title);btn.onclick=()=>go(i);nav.append(btn)
})
function story(i){
 chapter=i
 const [cat,title,body]=stages[i]
 $('#num').textContent=pad(i+1);$('#category').textContent=cat;$('h1').textContent=title;$('#copy').textContent=body
 $('#count').innerHTML=pad(i+1)+' <span>/ 10</span>'
 $('#prev').disabled=i===0;$('#forward').disabled=i===9
 Array.from(nav.children).forEach((btn,n)=>{
 btn.className=n===i?'active':n<i?'past':''
 if(n===i)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current')
 })
}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const ease=t=>t*t*(3-2*t)
function go(n,instant=false){
 clearTimeout(timer);target=clamp(n,0,9)
 if(instant||reduce||Math.abs(target-progress)>1.55)progress=target
 dirty=true
}
window.go=go
$('#home').onclick=e=>{e.preventDefault();go(0)}
$('#prev').onclick=()=>go(Math.round(target)-1)
$('#forward').onclick=()=>go(Math.round(target)+1)
const dialog=$('dialog')
window.addEventListener('keydown',e=>{
 if(dialog.open)return
 let step=['ArrowDown','ArrowRight','PageDown',' '].includes(e.key)?1:['ArrowUp','ArrowLeft','PageUp'].includes(e.key)?-1:0
 if(e.key===' '&&e.target.closest('button'))return
 if(step){e.preventDefault();go(Math.round(target)+step)}
 if(e.key==='Home'||e.key==='End')go(e.key==='Home'?0:9)
})
let wheelTime=0,wheelOrigin=0
addEventListener('wheel',e=>{
 if(dialog.open||e.ctrlKey||!e.deltaY)return
 e.preventDefault()
 const now=performance.now()
 if(now-wheelTime>230||Math.abs(target-wheelOrigin)>=1&&Math.abs(progress-target)<.08)wheelOrigin=Math.round(target)
 wheelTime=now
 target=clamp(target+Math.sign(e.deltaY)*Math.min(.34,Math.abs(e.deltaY)*(e.deltaMode?.11:.0027)),Math.max(0,wheelOrigin-1),Math.min(9,wheelOrigin+1))
 clearTimeout(timer);timer=setTimeout(()=>go(Math.abs(target-wheelOrigin)>.16?wheelOrigin+Math.sign(target-wheelOrigin):wheelOrigin),200)
},{passive:false})
let touch
view.onpointerdown=e=>{touch=[e.clientY,Math.round(target)];view.setPointerCapture(e.pointerId)}
view.onpointermove=e=>{if(touch)target=clamp(touch[1]+clamp((touch[0]-e.clientY)/(H*.48),-1,1),0,9)}
view.onpointerup=view.onpointercancel=e=>{if(touch){const dy=touch[0]-e.clientY;go(touch[1]+(Math.abs(dy)>29?Math.sign(dy):0));touch=null}}
function resize(){
 W=view.clientWidth;H=view.clientHeight;mobile=W<701&&H>430
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(W,H)
 camera.aspect=W/H;dirty=true
 $('.hint span').textContent=matchMedia('(pointer:coarse)').matches?'Swipe to explore':'Scroll to explore'
}
window.addEventListener('resize',resize);resize()
// Piecewise camera waypoints keep the approach on the portal centerline.
const via={
 0:[[.34,[-46,16,33],[-3,2.6,0],25],[.71,[-37,7.3,12],[-11,2.3,0],29]],
 1:[[.42,[-18.4,1.74,.06],[-12,1.72,0],55]],
 3:[[.5,[-10.56,4.8,-2.7],[-6.94,3.87,-2.15],46]],
 5:[[.5,[-9.68,1.94,-1.36],[-7.75,1.6,-1.64],62]],
 7:[[.34,[-10.5,2.58,.08],[-7.7,1.9,-1.2],58],[.63,[-12.2,7.1,1.85],[-7.6,3.3,-2.1],51]]
}
function pose(p){
 const i=Math.min(Math.floor(p),8),u=p-i
 const points=[[0,...stages[i].slice(3,6)],...(via[i]||[]),[1,...stages[i+1].slice(3,6)]]
 let n=1;while(points[n][0]<u)n++
 const a=points[n-1],b=points[n],t=(u-a[0])/(b[0]-a[0])
 const mix=key=>new T.CatmullRomCurve3(points.map(pt=>vec(pt[key]))).getPoint((n-1+t)/(points.length-1))
 camera.position.copy(mix(1));camera.lookAt(mix(2))
 const outside=1-clamp(p)+clamp(p-8)
 const close=Math.max(0,1-Math.abs(p-7))
 const f=a[3]*(1-t)+b[3]*t
 const multiplier=mobile?T.MathUtils.lerp(1.32,1.37/(W/H),outside)+close*.26:Math.max(.96,1.77/(W/H))
 camera.fov=2*Math.atan(Math.tan(f*Math.PI/360)*multiplier)*180/Math.PI
 camera.setViewOffset(W,H,mobile?-W*.03*outside:-W*(.104-.1*outside-.088*clamp(1-Math.abs(p-2))),-H*(mobile?.108:.048),W,H)
 camera.updateMatrixWorld()
 scene.fog.near=70-42*(1-outside);scene.fog.far=104-44*(1-outside)
}
function layers(p){
 const stripped=p>=8.53,cut=p>7.38&&p<7.73
 for(const [name,g] of Object.entries(groups)){
 let visible=!disabled.has(name)
 const inside=p>1.67&&p<7.38
 if(inside&&['Site','Heat rejection'].includes(name))visible=false
 if((p<1.17||p>7.78)&&!disabled.has('Roof')&&!disabled.has('Envelope')&&!stripped&&['Compute','Electrical','Cooling','Network','Structure'].includes(name))visible=false
 if(stripped&&!['Deck','Structure','Site','Trees'].includes(name))visible=false
 if(cut&&['Roof','Heat rejection'].includes(name))visible=false
 if(name==='Supports'&&stripped)visible=false
 if(name==='Site'&&disabled.has('Landscape'))visible=false
 if(name==='Entry'&&p>1.29)visible=false
 g.visible=visible
 }
 groups.Entry.position.z=-2.72*ease(clamp((p-.98)*3.2))
 groups.Sled.position.z=1.1*ease(clamp((p-6.13)*1.2))*(1-ease(clamp((p-7)*3)))
 const key=Object.values(groups).map(g=>+g.visible).join('')+(p>1.35&&p<7.67)
 if(key!==lastLayer){renderer.shadowMap.needsUpdate=true;lastLayer=key}
 ambient.intensity=p>1.35&&p<7.67?1.25:0
}
function project(a){
 const pos=vec(a).project(camera);return [(pos.x+1)*W/2,(1-pos.y)*H/2]
}
function annotate(i){
 const a=$('#axes'),center=[44,43]
 let axes=''
 for(let [name,xyz] of [['X',[1,0,0]],['Y',[0,1,0]],['Z',[0,0,1]]]){
 const v=vec(xyz).applyQuaternion(camera.quaternion.clone().invert())
 if(Math.hypot(v.x,v.y)<.12)continue
 axes+='<path d="M44 43l'+v.x*27+' '+(-v.y*27)+'"/><text text-anchor="middle" fill="#222" stroke="none" x="'+(44+v.x*36)+'" y="'+(47-v.y*36)+'">'+name+'</text>'
 }
 a.innerHTML=axes+'<circle cx="44" cy="43" r="2.4" fill="#222"/>'
 let labels='',lines=''
 const occupied=[$('#story').getBoundingClientRect()].map(r=>[0,0,r.right+8,r.bottom-view.getBoundingClientRect().top+8])
 const overlaps=(x,y,w,h)=>occupied.some(([l,t,r,b])=>x<r&&x+w>l&&y<b&&y+h>t)
 const annotations=stages[i][6]
 if(!disabled.has('Callouts'))annotations.forEach(([title,xyz,dx,dy],k)=>{
 if(mobile&&k>1&&![0,2,6].includes(i))return
 if(mobile&&i===0&&k===3)return
 const layer=[['Roof','Heat rejection','Envelope','Envelope'],['Envelope','Envelope','Deck'],['Compute','Compute','Deck'],['Network'],['Electrical'],['Cooling'],['Compute'],['Compute'],['Heat rejection'],['Structure']][i]
 if(disabled.has(layer[k]||layer[0]))return
 const [x,y]=project(xyz)
 if(x<0||x>W||y<0||y>H)return
 const font=W<=900?10:12,w=title.length*font*.65+16
 const sign=dx>0?1:-1
 let left=clamp(x+W*dx-(dx<0?w:0),9,W-w-9)
 let top=clamp(y+dy*H-12,5,H-36)
 if(!mobile&&i===0&&k===0)left=Math.max(left,occupied[0][2]+14)
 if(mobile){
 left=clamp(x+sign*36-(dx<0?w:0),9,W-w-9)
 if(!i)top=[H*.405,H*.36,H*.77][k]
 }
 for(let n=0;n<16&&overlaps(left,top,w,25);n++)top+=14
 if(top>H-27)return
 occupied.push([left-3,top-6,left+w+3,top+29])
 const endpoint=left+(dx<0?w:0),endY=top+22
 const elbow=clamp(endpoint-sign*7,Math.min(x,endpoint),Math.max(x,endpoint))
 lines+='<path d="M'+x+' '+y+'L'+elbow+' '+endY+'H'+endpoint+'" stroke="white" stroke-width="2.8"/><path d="M'+x+' '+y+'L'+elbow+' '+endY+'H'+endpoint+'"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="#181a1b" stroke="white" stroke-width="1.4"/>'
 labels+='<div style="left:'+left+'px;width:'+w+'px;bottom:'+(H-endY)+'px">'+title+'</div>'
 })
 if((i===0||i===9)&&!disabled.has('Dimensions')){
 function dim(from,to,d1,d2,title){
 const [x,y]=project(d1),[u,v]=project(d2),angle=Math.atan2(v-y,u-x)
 const ticks=(x,y)=>'M'+(x-3)+' '+(y-5)+'l6 10'
 lines+='<path opacity=".72" stroke-width=".8" d="M'+project(from).join(' ')+'L'+x+' '+y+'L'+u+' '+v+'L'+project(to).join(' ')+ticks(x,y)+ticks(u,v)+'"/>'
 labels+='<div class="dim" style="left:'+(x+u)/2+'px;top:'+(y+v)/2+'px;transform:translate(-50%,-50%) rotate('+angle+'rad)">'+title+'</div>'
 }
 dim([-15,0,6],[15,0,6],[-15,-.52,9.42],[15,-.52,9.42],'30 000 mm')
 if(!mobile)dim([-15,0,-6],[-15,0,6],[-20.5,-.52,-6],[-20.5,-.52,6],'12 000 mm')
 }
 $('#lines').innerHTML=lines;$('#labels').innerHTML=labels
}
// Thin upward arrows show fan discharge, without implying CFD results.
const plumes=[]
for(let i=-1;i<=1;i++){
 const arrow=new T.ArrowHelper(new T.Vector3(0,1,0),new T.Vector3(-8+i*1.89,8.27,-3.6),1,0x202225,.19,.123)
 groups['Heat rejection'].add(arrow);plumes.push(arrow)
}
const marker=new T.Object3D()
function render(time){
 requestAnimationFrame(render)
 const dt=Math.min(.16,(time-prevTime)/1000);prevTime=time
 if(target!==progress){
 const delta=target-progress
 const rate=progress<1&&target<=1?.73:1.13
 progress=reduce?target:progress+clamp(delta*(1-Math.exp(-dt*6)),-dt*rate,dt*rate)
 if(Math.abs(target-progress)<.001)progress=target
 dirty=true
 }
 const i=Math.round(progress)
 // Reduce fill cost while the camera moves, then restore full detail.
 const scale=Math.min(devicePixelRatio,progress===target?2:1)
 if(renderer.getPixelRatio()!==scale)renderer.setPixelRatio(scale)
 const running=!reduce&&i>=3&&i<=8&&i!==6&&i!==7&&!disabled.has('Flow markers')
 if(!dirty&&!running)return
 if(dirty){
 if(i!==chapter)story(i)
 pose(progress);layers(progress)
 const alpha=clamp(1-Math.abs(progress-i)*4)
 $('#lines').style.opacity=$('#labels').style.opacity=alpha
 if(alpha)annotate(i)
 dirty=false
 }
 for(let {mesh,path,speed,g} of flows){
 mesh.visible=running&&g===groups[({3:'Network',4:'Electrical',5:'Cooling',8:'Heat rejection'})[i]]
 if(!mesh.visible)continue
 for(let j=0;j<mesh.count;j++){
 marker.position.copy(path.getPoint((j/mesh.count+time*.001*speed/path.getLength())%1));marker.updateMatrix()
 mesh.setMatrixAt(j,marker.matrix)
 }
 mesh.instanceMatrix.needsUpdate=true
 }
 plumes.forEach((arrow,n)=>{
 arrow.visible=i===8&&!disabled.has('Flow markers')
 if(arrow.visible)arrow.setLength(1.18+(running?.29*Math.sin(time*.003+n):0),.19,.123)
 })
 renderer.render(scene,camera)
}
$('#loading').remove();render(0)

function panel(title,html){
 $('h2').textContent=title;$('article').innerHTML=html
 dialog.showModal();dialog.scrollTop=0
}
$('.panelhead button').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
$('#layer').onclick=()=>{
 const sets={'Drawing':['Callouts','Dimensions','Flow markers','Landscape'],'Building':['Envelope','Roof','Structure','Deck'],'Systems':['Compute','Network','Electrical','Cooling','Heat rejection']}
 panel('Layers','<p>Visibility settings follow you through the tour. The structure view isolates the steel frame and deck.</p>'+Object.entries(sets).map(([heading,items])=>'<h3>'+heading+'</h3>'+items.map(name=>'<label>'+name+'<input type="checkbox" value="'+name+'" '+(disabled.has(name)?'':'checked')+'></label>').join('')).join('')+'<button>Restore all layers</button>')
 $('article').onchange=e=>{
 const name=e.target.value
 if(e.target.checked)disabled.delete(name);else disabled.add(name)
 dirty=true
 }
 $('article button').onclick=()=>{disabled.clear();dirty=true;dialog.close()}
}
const notes=[
 'The proposed footprint fits a single critical IT zone. The trees, contours and site coordinates illustrate a regional setting. No surveyed parcel is represented.',
 'The finished floor sits 520 mm above the apron. Four 130 mm rises lead to a 2,100 mm landing. An accessible approach and equipment delivery route remain to be designed.',
 'Each row uses a 1,500 mm center pitch. The model reserves 2,720 mm between cabinet bodies before handles and connectors. NVIDIA and AMD use different rack envelopes.',
 'The nominal 520 mm tray sits at 3,800 mm above finished floor. Network routes and moving dots indicate topology only. Strand counts, port maps and bend clearances are provisional.',
 'The modeled busway centerline is 4,390 mm above the floor. The power paths are schematic. A separate one-line design would need conductor sizing, protection, redundancy and fault studies.',
 'At a hypothetical 90% liquid capture, 4.05 MW reaches the water loop. With a 10 K rise and water heat capacity of 4.18 kJ/(kg·K), Q ÷ (cₚ ΔT) gives 96.9 kg/s. The remaining 450 kW would require air cooling. This is a heat balance, not a pump selection.',
 'The NVIDIA reference specifies 18 compute trays, nine NVLink 6 switch trays and four 3U power shelves. The envelopes and faceplates are approximate. AMD equipment is shown at the cabinet level only.',
 'One NVIDIA tray holds two Vera CPUs and four Rubin GPUs across two boards. The model uses a 44.45 mm rack unit and 1,100 mm slide travel. Component locations and the extraction motion are illustrative.',
 'Four roof banks with three fans each represent the outdoor circuit. The roof plant is a massing study. Fan performance, coil area, roof loading and supplemental cooling at peak ambient temperature are unverified.',
 'The model uses six transverse frames on 6,000 mm centers. Its 360 m² planning footprint excludes roof overhangs, entrance steps and maintenance aprons. Connections, foundations and lateral stability require structural design.'
]
const rows=list=>list.map(([k,v])=>'<div class="row"><span>'+k+'</span><span>'+v+'</span></div>').join('')
$('#dataBtn').onclick=()=>panel('Model data',`
<p><strong>NX-1 · Independent concept study</strong><br>Inspired by Flexnode’s public NX system. This is a geometric model with illustrative flows. It has no live telemetry, surveyed dimensions or manufacturer approval. Do not use it for construction or installation.</p>
<h3>${pad(chapter+1)} / ${stages[chapter][1]}</h3><p>${notes[chapter]}</p>
<h3>Published reference values</h3>
${rows([['Flexnode NX zone','4.5 MW critical IT'],['NVIDIA Vera Rubin NVL72','72 GPUs · 36 CPUs'],['NVIDIA rack bus','54 V DC'],['AMD Helios configuration','72 MI455X GPUs']])}
<h3>Proposed configuration</h3>
${rows([['Cabinets','10 NVIDIA + 10 AMD'],['Total accelerators','1,440'],['Planning allowance','200 kW × 20'],['Other IT allowance','500 kW'],['Structural grid','30,000 × 12,000 mm'],['Ridge above floor','6,700 mm'],['Roof plan','30,800 × 13,000 mm'],['NVIDIA cabinet · W × D × H','800 × 1,400 × 2,360 mm'],['AMD cabinet · W × D × H','1,200 × 1,400 × 2,360 mm']])}
<p>Rack budgets are allocations, not rated loads. Actual simultaneous draw may require fewer cabinets or power caps. Facility auxiliary demand is additional.</p>
<h3>Illustrative tolerance targets</h3>
${rows([['Bay pitch','6,000 ± 5 mm'],['Entry opening','2,640 ± 5 mm'],['Rack center pitch','1,500 ± 3 mm'],['Header center heights','2,900 / 3,220 ± 10 mm']])}
<p>All dimensions and tolerances are design assumptions. Dimensions reference grid axes or nominal envelopes. Tolerances have not been checked against vendor drawings or cumulative fit.</p>
<h3>Source documents ↗</h3>
<a target="_blank" rel="noopener" href="https://www.flexnode.io/the-nx">Flexnode · The NX building system</a>
<a target="_blank" rel="noopener" href="https://docs.nvidia.com/dgx/dgxvr-user-guide/hardware.html">NVIDIA · DGX Vera Rubin hardware</a>
<a target="_blank" rel="noopener" href="https://www.amd.com/en/products/rackscale-solutions/helios.html">AMD · Helios rack architecture</a>
<a target="_blank" rel="noopener" href="https://www.amd.com/en/products/accelerators/instinct/mi400/mi455x.html">AMD · Instinct MI455X</a>
<a target="_blank" rel="noopener" href="https://instinct.docs.amd.com/projects/dc-design/latest/">AMD · Data center design guide</a>`)
const full=$('#full')
if(!document.fullscreenEnabled)full.style.display='none'
full.onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()
}
