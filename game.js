{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const G=9.81,HALF=4.7;                       // half road width (m)
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const fmt=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1)};

// ---------- Chosen track (see tracks.js) ----------
let store={};try{store=JSON.parse(localStorage.getItem('speedtrack1')||'{}')||{}}catch{}
const TID=TRACKS[store.track]?store.track:'hill',TR=TRACKS[TID],CAR=TR.car;
const table=(T,x)=>{let i=1;while(i<T.length-1&&T[i][0]<x)i++;const a=T[i-1],b=T[i];return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1))};

async function getJSON(u,cb){const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const rd=r.body.getReader(),p=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;p.push(value);n+=value.length;cb(n)}
  const b=new Uint8Array(n);let o=0;for(const c of p){b.set(c,o);o+=c.length}return JSON.parse(new TextDecoder().decode(b))}

async function main(){
const got=[0,0],pr=i=>n=>{got[i]=n;$('pct').textContent=Math.round((got[0]+got[1])/1024)+' KB'};
const [K,Tn]=await Promise.all([getJSON(TR.data,pr(0)),getJSON(TR.terrain,pr(1))]);
if(!window.THREE)throw Error('three.js did not load');
const DS=K.ds,VIDEO=TR.ref,LOOP=TR.loop?K.x.length*DS:0;let PRE,LINE,FIN,F,PLAZA=0;
if(TR.loop){ // closed circuit: unroll it, with the end repeated before the line and the start repeated after it
 const n=K.x.length,A=60,B=110;PRE=A;LINE=PRE*DS;F=PRE+n;FIN=F*DS;const T={gt:VIDEO};for(const k in K)if(Array.isArray(K[k])){const a=K[k],d=T[k]||0;K[k]=[...a.slice(n-A).map(v=>v-d),...a,...a.slice(0,B).map(v=>v+d)]}
}else{
// Run-up: the measured data begins at the timing line, so add straight road behind it for a standing start.
PRE=30;LINE=PRE*DS;{const h=Math.atan2(K.y[4]-K.y[0],K.x[4]-K.x[0]),g=(K.z[4]-K.z[0])/(4*DS),x=K.x[0],y=K.y[0],z=K.z[0],v=K.gv[0],n=[...Array(PRE)].map((_,i)=>(PRE-i)*DS);
 const add={x:n.map(d=>x-Math.cos(h)*d),y:n.map(d=>y-Math.sin(h)*d),z:n.map(d=>z-g*d),gt:n.map(d=>-d/v)};for(const k of['x','y','z','l','r','tl','tr','c','gt','gv'])K[k]=[...(add[k]||n.map(()=>K[k][0])),...K[k]]}
// Run-off: 200 m of road past the finish, levelling out into a car park at the summit.
const POST=40;PLAZA=26;FIN=(K.x.length-1)*DS;F=K.x.length-1;K.gt[F]=VIDEO;
{const h=Math.atan2(K.y[F]-K.y[F-4],K.x[F]-K.x[F-4]),g=(K.z[F]-K.z[F-4])/(4*DS),v=K.gv[F],D=POST*DS-9,a=v*v/2/D;let z=K.z[F];for(let i=1;i<=POST;i++){const d=i*DS,q=Math.min(d/D,.9999),e=i/POST,m=Math.min(1,i/9);z+=g*DS*Math.max(0,1-e*6);
 K.x.push(K.x[F]+Math.cos(h)*d);K.y.push(K.y[F]+Math.sin(h)*d);K.z.push(z);K.l.push(lerp(K.l[F],-.05,m));K.r.push(lerp(K.r[F],-.05,m));K.tl.push(0);K.tr.push(0);K.c.push(200);K.gt.push(VIDEO+v/a*(1-Math.sqrt(1-q))+i*1e-4);K.gv.push(v*Math.sqrt(1-q))}}
}
const N=K.x.length,LEN=(N-1)*DS;
const SECT=TR.sectors.map(s=>s+LINE).concat(FIN);

// ---------- Track geometry ----------
const hd=new Float32Array(N),kp=new Float32Array(N),gr=new Float32Array(N);
for(let i=0;i<N;i++){const a=Math.max(0,i-1),b=Math.min(N-1,i+1);let h=Math.atan2(K.y[b]-K.y[a],K.x[b]-K.x[a]);if(i){while(h-hd[i-1]>Math.PI)h-=2*Math.PI;while(h-hd[i-1]<-Math.PI)h+=2*Math.PI}hd[i]=h;gr[i]=(K.z[b]-K.z[a])/((b-a)*DS)}
{const q=new Float32Array(N);for(let i=0;i<N;i++){const a=Math.max(0,i-1),b=Math.min(N-1,i+1);q[i]=(hd[b]-hd[a])/((b-a)*DS)}
 for(let i=0;i<N;i++){const a=Math.max(0,i-1),b=Math.min(N-1,i+1);kp[i]=(q[a]+2*q[i]+q[b])/4}}
// banking: tangent of the road's sideways tilt, positive when the left edge is lower
const tb=new Float32Array(N),vk=new Float32Array(N);
if(TR.loop){const q=new Float32Array(N),[c0,c1]=TR.carousel;for(let i=0;i<N;i++){const m=i*DS-LINE;q[i]=clamp(kp[i]*2.4,-.07,.07);if(m>c0-15&&m<c1+15)q[i]=Math.sign(kp[clamp(Math.round((LINE+(c0+c1)/2)/DS),0,N-1)])*.3*sst(c0-15,c0+15,m)*(1-sst(c1-15,c1+15,m))}
 for(let i=0;i<N;i++){let a=0;for(let j=-3;j<=3;j++)a+=q[clamp(i+j,0,N-1)];tb[i]=a/7;let g0=0,g1=0;for(let j=1;j<=5;j++){g0+=gr[clamp(i-j,0,N-1)];g1+=gr[clamp(i+j,0,N-1)]}vk[i]=(g1-g0)/5/(6*DS)*TR.vertical}}
const at=(A,s)=>{const f=clamp(s/DS,0,N-1.001),i=f|0;return lerp(A[i],A[i+1],f-i)};
// terrain
const bin=atob(Tn.data),H=new Float32Array(Tn.w*Tn.h);for(let i=0;i<H.length;i++)H[i]=Tn.min+Tn.step*(bin.charCodeAt(2*i)|bin.charCodeAt(2*i+1)<<8);
// raise the ground around the run-off so the summit is a plateau
if(!TR.loop)for(let j=0;j<Tn.h;j++)for(let i=0;i<Tn.w;i++){const x=Tn.x0+i*Tn.cell,y=Tn.y0+j*Tn.cell;if(Math.hypot(x-K.x[N-1],y-K.y[N-1])>480)continue;let d=1e9,z=0;for(let k=F-4;k<N;k+=2){const q=Math.hypot(x-K.x[k],y-K.y[k]);if(q<d){d=q;z=K.z[k]}}d=Math.min(d,Math.hypot(x-K.x[N-1],y-K.y[N-1])-14);const a=j*Tn.w+i,side=(x-K.x[N-1])*Math.sin(hd[N-1])-(y-K.y[N-1])*Math.cos(hd[N-1]);H[a]=Math.max(H[a],lerp(z-.4,H[a],sst(28,side>0?120:190,d)))}
const hf=(x,y)=>{const u=clamp((x-Tn.x0)/Tn.cell,0,Tn.w-1.001),v=clamp((y-Tn.y0)/Tn.cell,0,Tn.h-1.001),i=u|0,j=v|0,a=j*Tn.w+i;return lerp(lerp(H[a],H[a+1],u-i),lerp(H[a+Tn.w],H[a+Tn.w+1],u-i),v-j)};
const Z0=TR.z0; // vertical origin
// free width on each side (never reach another leg of a hairpin)
const RG=new Map(),RC=50;for(let i=0;i<N;i++){const k=Math.floor(K.x[i]/RC)+','+Math.floor(K.y[i]/RC);(RG.get(k)||RG.set(k,[]).get(k)).push(i)}
// distance from a point to the nearest road centre line, any section (up to 50 m)
const roadDist=(x,y)=>{const a=Math.floor(x/RC),b=Math.floor(y/RC);let d=1e9;for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const k of RG.get(i+','+j)||[]){const q=k<N-1?k+1:k-1,dx=K.x[q]-K.x[k],dy=K.y[q]-K.y[k],t=clamp(((x-K.x[k])*dx+(y-K.y[k])*dy)/(dx*dx+dy*dy),0,1);d=Math.min(d,Math.hypot(x-K.x[k]-dx*t,y-K.y[k]-dy*t))}return d};
const wide=[new Float32Array(N),new Float32Array(N)];
for(let i=0;i<N;i++)for(let q=0;q<2;q++){const sg=q?-1:1;let w=Math.min(48,K.c[i]/2);for(let j=Math.max(0,i-3);j<=Math.min(N-1,i+3);j++)if(kp[j]*sg>.005)w=Math.min(w,.97/(kp[j]*sg));for(let o=6;o<w;o++)if(roadDist(K.x[i]-Math.sin(hd[i])*sg*o,K.y[i]+Math.cos(hd[i])*sg*o)<o*.95-.1){w=o-1;break}wide[q][i]=Math.max(w,5.6)}
for(const w of wide){for(let i=1;i<N;i++)w[i]=Math.min(w[i],w[i-1]+7);for(let i=N-2;i>=0;i--)w[i]=Math.min(w[i],w[i+1]+7)}
const sideH=(i,q,o)=>{const sg=q?-1:1,f=(q?K.r:K.l)[i],e=K.z[i]-sg*Math.min(o,6)*tb[i];const near0=N-1-i<PLAZA/DS?Math.sqrt(Math.max(0,PLAZA*PLAZA-((N-1-i)*DS)**2))+1:0;if(o<=Math.max(6,near0))return e-(o>6?.4:.05);const x=K.x[i]-Math.sin(hd[i])*sg*o,y=K.y[i]+Math.cos(hd[i])*sg*o,near=e+(f>0?f*.95:f*.8)*(o-6)*Math.min(1,(o-6)/3+.3);return lerp(near,hf(x,y),sst(8,wide[q][i],o))};

// ---------- Scene ----------
const R=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
const S=new THREE.Scene(),HAZE=TR.haze;S.fog=new THREE.Fog(HAZE,...TR.fog);
const cam=new THREE.PerspectiveCamera(60,1,TR.near,14000);
S.add(new THREE.HemisphereLight(0xcfe0f5,0x7a6455,.7));const sun=new THREE.DirectionalLight(0xfff1d8,.72);sun.position.set(-.5,.8,.45);S.add(sun);
{const g=new THREE.SphereGeometry(11000,24,16),c=[],p=g.attributes.position,a=new THREE.Color(TR.sky),b=new THREE.Color(HAZE),t=new THREE.Color();for(let i=0;i<p.count;i++){t.copy(b).lerp(a,sst(-.02,.4,p.getY(i)/11000));c.push(t.r,t.g,t.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));m.renderOrder=-1;m.onBeforeRender=()=>{};S.add(m);S.sky=m}
const col=h=>new THREE.Color(h),PINE=col(TR.colors.pine),GRASS=col(TR.colors.grass),DIRT=col(TR.colors.dirt),ROCK=col(TR.colors.rock),SCREE=col(TR.colors.scree),VERGE=col(TR.colors.verge),tmp=new THREE.Color();
const ground=(alt,steep,n)=>{tmp.copy(GRASS).lerp(DIRT,clamp(steep*1.1+n*.45-.12,0,1));tmp.lerp(steep>.45?ROCK:SCREE,sst(3450,3900,alt)*(.55+.45*n));return tmp.multiplyScalar(.86+.28*n)};
const lam=o=>o.flatShading?new THREE.MeshPhongMaterial({...o,shininess:0,specular:0}):new THREE.MeshLambertMaterial(o);

// distant terrain, lowered near the road (the detailed strip covers the gap)
{const dist=new Float32Array(H.length).fill(1e9);for(let i=0;i<N;i++){const cx=(K.x[i]-Tn.x0)/Tn.cell,cy=(K.y[i]-Tn.y0)/Tn.cell;for(let j=Math.floor(cy)-3;j<=cy+4;j++)for(let k=Math.floor(cx)-3;k<=cx+4;k++){const a=j*Tn.w+k,d=Math.hypot(k-cx,j-cy)*Tn.cell;if(d<dist[a])dist[a]=d}}
 const CH=44,mat=lam({vertexColors:true,flatShading:true});
 for(let cj=0;cj<Tn.h-1;cj+=CH)for(let ci=0;ci<Tn.w-1;ci+=CH){const w=Math.min(CH,Tn.w-1-ci),h=Math.min(CH,Tn.h-1-cj),p=[],c=[],id=[];
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const a=(cj+j)*Tn.w+ci+i,z=H[a],zx=H[Math.min(H.length-1,a+1)]-z,zy=H[Math.min(H.length-1,a+Tn.w)]-z,st=Math.hypot(zx,zy)/Tn.cell;p.push(Tn.x0+(ci+i)*Tn.cell,z-Z0-9*(1-sst(34,62,dist[a])),-(Tn.y0+(cj+j)*Tn.cell));
   ground(z,st,rnd());tmp.lerp(PINE,(1-sst(3420,3640,z+rnd()*90))*.85);c.push(tmp.r,tmp.g,tmp.b)}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=j*(w+1)+i;id.push(a,a+1,a+w+2,a,a+w+2,a+w+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(id);g.computeVertexNormals();S.add(new THREE.Mesh(g,mat))}}

// asphalt
const tex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');x.fillStyle=TR.asphalt;x.fillRect(0,0,256,512);const V=TR.loop?70:110;for(let i=0;i<9000;i++){const v=V+rnd()*60|0;x.fillStyle=`rgba(${v},${v-4},${v-9},.35)`;x.fillRect(rnd()*256,rnd()*512,2,2)}
 x.fillStyle='rgba(55,52,50,.18)';for(const u of[62,96,160,194])x.fillRect(u-9,0,18,512);x.strokeStyle='rgba(40,38,38,.5)';x.lineWidth=1.5;for(let i=0;i<4;i++){x.beginPath();let u=rnd()*256;for(let v=0;v<=512;v+=32)x.lineTo(u+=(rnd()-.5)*14,v);x.stroke()}
 x.fillStyle='#e9e6de';x.fillRect(9,0,4,512);x.fillRect(243,0,4,512);if(TR.centreLine){x.fillStyle='#e2a52b';x.fillRect(123,0,4,512);x.fillRect(130,0,4,512)}const t=new THREE.CanvasTexture(c);t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t})();
const roadM=lam({map:tex}),gndM=lam({vertexColors:true,flatShading:true,side:THREE.DoubleSide});
const chunks=[],CS=48;
// circuit furniture: crash barriers, red and white kerbs, the concrete carousel
const kerbM=lam({side:THREE.DoubleSide,map:(()=>{const c=document.createElement('canvas');c.width=8;c.height=64;const x=c.getContext('2d');x.fillStyle='#c62f2a';x.fillRect(0,0,8,32);x.fillStyle='#e8e6e0';x.fillRect(0,32,8,32);const t=new THREE.CanvasTexture(c);t.wrapT=THREE.RepeatWrapping;return t})()}),
 railM=lam({side:THREE.DoubleSide,map:(()=>{const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,64);[[0,'#c9ced3'],[.16,'#8d949b'],[.3,'#d4d9de'],[.36,'#3e444a'],[.4,'#c9ced3'],[.55,'#878e95'],[.66,'#d4d9de'],[.72,'#3e444a'],[.76,'#c4c9ce'],[1,'#80878e']].forEach(q=>g.addColorStop(...q));x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle='#555b61';x.fillRect(0,0,3,64);const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;return t})()}),concM=lam({color:0xb5b0a4,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
function ribbon(grp,rows,mat,flipUV){if(rows.length<2)return;const p=[],uv=[],id=[];rows.forEach(([i,o0,h0,o1,h1,v],k)=>{const nx=-Math.sin(hd[i]),ny=Math.cos(hd[i]);for(const[o,h,u]of[[o0,h0,0],[o1,h1,1]]){p.push(K.x[i]+nx*o,K.z[i]-Z0-clamp(o,-6,6)*tb[i]+h,-(K.y[i]+ny*o));flipUV?uv.push(v,u):uv.push(u,v)}if(k){const a=2*k-2;id.push(a,a+1,a+3,a,a+3,a+2)}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(id);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.userData.furniture=true;grp.add(m)}
function trackside(grp,c0,c1){for(const sg of[1,-1]){const w=wide[sg>0?0:1],rail=[];let kerb=[];
  for(let i=c0;i<=c1;i++){const o=Math.min(8.55,w[i]-.1)*sg;rail.push([i,o,.28,o,1.12,i*DS/4]);
   let k=0;for(let j=-2;j<=2;j++){const q=kp[clamp(i+j,0,N-1)];k=Math.max(k,q*sg>.0065?1:0,-q*sg>.013?1:0)} // inside of corners, and the exit of tight ones
   if(k)kerb.push([i,sg*(HALF-.12),.012,sg*(HALF+.72),.05,i*DS/2.4]);if((!k||i==c1)&&kerb.length){ribbon(grp,kerb,kerbM);kerb=[]}}
  ribbon(grp,rail,railM,true)}
 const c=[];for(let i=c0;i<=c1;i++){const m=i*DS-LINE;if(m>=TR.carousel[0]&&m<=TR.carousel[1])c.push([i,Math.sign(tb[i])*.6,.035,Math.sign(tb[i])*4.35,.035,0])}ribbon(grp,c,concM)}
const M0=TR.loop?PRE:0,M1=TR.loop?F:N-1; // on a circuit the repeated ends are not drawn twice
for(let c0=M0;c0<M1;c0+=CS){const c1=Math.min(M1,c0+CS),grp=new THREE.Group(),p=[],uv=[],id=[],q0=[];
 for(let i=c0;i<=c1;i++){const nx=-Math.sin(hd[i]),ny=Math.cos(hd[i]);for(const o of[HALF,-HALF]){p.push(K.x[i]+nx*o,K.z[i]-Z0-o*tb[i],-(K.y[i]+ny*o));uv.push(o>0?0:1,i*DS/16)}}
 for(let i=0;i<c1-c0;i++){const a=i*2;id.push(a,a+1,a+3,a,a+3,a+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(id);g.computeVertexNormals();grp.add(new THREE.Mesh(g,roadM));
 for(let q=0;q<2;q++){const sg=q?-1:1,P=[],C=[],I=[],M=8;for(let i=c0;i<=c1;i++){const nx=-Math.sin(hd[i])*sg,ny=Math.cos(hd[i])*sg,w=wide[q][i],f=(q?K.r:K.l)[i],off=[HALF-.25,Math.min(6,w),Math.min(8.5,w),lerp(Math.min(6,w),w,.32),lerp(Math.min(6,w),w,.52),lerp(Math.min(6,w),w,.75),w,w+7];off.sort((a,b)=>a-b);
   off.forEach((o,k)=>{const skirt=k==7,lim=skirt&&w<48?w:o;let z=sideH(i,q,Math.min(o,w));if(k>2&&k<7&&(TR.loop||i<N-1-PLAZA/DS))z+=(rnd()-.5)*Math.min(1.8,Math.abs(f)*3+.3)*(o>9?1:.2);if(k==0)z-=.12;if(skirt)z-=9;P.push(K.x[i]+nx*lim,z-Z0,-(K.y[i]+ny*lim));
    if(k<2)tmp.copy(VERGE).multiplyScalar(1+.15*rnd());else ground(K.z[i],Math.max(f,-f*.6),rnd());C.push(tmp.r,tmp.g,tmp.b)})}
  for(let i=0;i<c1-c0;i++)for(let k=0;k<M-1;k++){const a=i*M+k,b=a+M;q?I.push(a,a+1,b+1,a,b+1,b):I.push(a,b+1,a+1,a,b,b+1)}
  const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(P,3));e.setAttribute('color',new THREE.Float32BufferAttribute(C,3));e.setIndex(I);e.computeVertexNormals();grp.add(new THREE.Mesh(e,gndM))}
 if(TR.loop)trackside(grp,c0,c1);
 S.add(grp);const m=(c0+c1)>>1;chunks.push({grp,x:K.x[m],y:K.y[m],z:K.z[m]-Z0,c0,c1})}

// pines and rocks (instanced per section)
const merge=(parts)=>{const p=[],c=[];for(const[g,h]of parts){const u=g.index?g.toNonIndexed():g,a=u.attributes.position,k=new THREE.Color(h);for(let i=0;i<a.count;i++){p.push(a.getX(i),a.getY(i),a.getZ(i));const s=.75+.4*clamp(a.getY(i)/9,0,1);c.push(k.r*s,k.g*s,k.b*s)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g};
const cone=(r,h,y)=>{const g=new THREE.ConeGeometry(r,h,6);g.translate(0,y,0);return g},trunk=new THREE.CylinderGeometry(.16,.24,2.4,5);trunk.translate(0,1.1,0);
const pine=merge([[trunk,0x5e4030],[cone(1.9,3.6,3.4),0x36592f],[cone(1.45,3.2,5.4),0x3f6636],[cone(.9,2.8,7.5),0x4a7440]]),rock=merge([[new THREE.IcosahedronGeometry(1,0),0x927264]]);
const blob=(x,y,z,q)=>{const g=new THREE.IcosahedronGeometry(q,q>2?1:0);g.scale(1,.86,1);g.translate(x,y,z);return g},leafy=merge([[trunk,0x5a4636],[blob(0,4.6,0,2.3),0x4f7a30],[blob(1.1,3.7,.6,1.6),0x456f2b],[blob(-1,3.9,-.6,1.7),0x5a8636],[blob(.1,6.2,-.2,1.5),0x628f3b]]);
{const mat=lam({vertexColors:true,flatShading:true}),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),SC=new THREE.Vector3();
 for(const ch of chunks){const tr=[],ro=[],lf=[];for(let i=ch.c0;i<ch.c1;i++)for(let q=0;q<2;q++){const d=(q?K.tr:K.tl)[i],w=wide[q][i],sg=q?-1:1,f=(q?K.r:K.l)[i];if(w<(TR.loop?12.5:10))continue;
   const put=(o)=>{const j=rnd();V.set(K.x[i]-Math.sin(hd[i])*sg*o+Math.cos(hd[i])*j*DS,sideH(i,q,o)-Z0,-(K.y[i]+Math.cos(hd[i])*sg*o+Math.sin(hd[i])*j*DS));return roadDist(V.x,-V.z)};
   for(let k=0;k<3;k++)if(rnd()<d*.62&&w>11){if(put(lerp(TR.loop?10.8:9.5,w-1,Math.pow(rnd(),1.3)))<(TR.loop?10.6:8.6))continue;V.y-=.4;const z=.6+rnd()*.75;(TR.loop&&rnd()<.6?lf:tr).push(M.compose(V,Q.setFromAxisAngle(up,rnd()*6),SC.set(z*.9,z*(.9+rnd()*.4),z*.9)).clone())}
   if(rnd()<TR.rocks+.75*sst(3300,3800,K.z[i])*Math.abs(f)){const dr=put(lerp(7.5,w,rnd()*rnd())),z=Math.min(.25+rnd()*rnd()*1.7,(dr-5.2)/1.5);if(z<.2)continue;ro.push(M.compose(V,Q.setFromAxisAngle(up,rnd()*6),SC.set(z*1.3,z*.8,z)).clone())}}
  ch.detail=new THREE.Group();for(const[g,l]of[[pine,tr],[rock,ro],[leafy,lf]])if(l.length){const m=new THREE.InstancedMesh(g,mat,l.length);l.forEach((x,i)=>m.setMatrixAt(i,x));m.frustumCulled=false;ch.detail.add(m)}ch.grp.add(ch.detail)}}

// signs: hairpin chevrons, km markers, gantries
const label=(t,bg,fg,w=256,h=128,px=84)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=`800 ${px}px "Saira Condensed",Impact,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h/2+4,w*.9);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),side:THREE.DoubleSide})};
const board=(i,o,w,h,y,m)=>{const b=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);b.position.set(K.x[i]-Math.sin(hd[i])*o,K.z[i]-Z0+y,-(K.y[i]+Math.cos(hd[i])*o));b.rotation.y=hd[i]-Math.PI/2;S.add(b);return b};
const chev=(()=>{const mk=d=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#ffc72c';x.fillRect(0,0,128,128);x.strokeStyle='#111';x.lineWidth=24;x.beginPath();x.moveTo(64-d*22,16);x.lineTo(64+d*26,64);x.lineTo(64-d*22,112);x.stroke();return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),side:THREE.DoubleSide})};return[mk(-1),mk(1)]})();
for(let i=Math.max(6,M0),last=-99;i<Math.min(N-6,M1);i++)if(Math.abs(kp[i])>(TR.loop?.016:.028)&&i-last>1){const o=-Math.sign(kp[i])*(TR.loop?9:7),b=board(i,o,1.3,1.3,1.15,chev[kp[i]>0?0:1]);b.rotation.y=hd[Math.max(0,i-4)]-Math.PI/2;last=i}
for(let k=1;k<(FIN-LINE)/1000;k++)board(PRE+Math.round(k*1000/DS),TR.loop?-9.2:-6.4,1.7,.85,TR.loop?2:1.5,label(k+' km','#156b45','#fff'));
for(const[i,t]of(TR.loop?[[PRE,'START / FINISH']]:[[PRE,'START'],[F,'FINISH']])){board(i,0,TR.loop?18:11,1.7,6,label(t,'#0d1b2e','#ffc72c',1024,160,140));for(const o of TR.loop?[8.9,-8.9]:[5.4,-5.4]){const m=board(i,o,.5,6.8,3.4,new THREE.MeshBasicMaterial({color:0x0d1b2e,side:THREE.DoubleSide}))}}

S.wave=()=>{};
// summit car park: asphalt disc, ground beyond it, sign and flags
if(!TR.loop){const e=N-1,z=K.z[e]-Z0,X=K.x[e],Y=K.y[e],h=hd[e],d=new THREE.Mesh(new THREE.CircleGeometry(PLAZA,48),lam({map:(()=>{const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.fillStyle='#7d7772';x.fillRect(0,0,1024,1024);for(let i=0;i<26000;i++){const v=95+rnd()*65|0;x.fillStyle=`rgba(${v},${v-4},${v-8},.35)`;x.fillRect(rnd()*1024,rnd()*1024,3,3)}x.strokeStyle='rgba(38,36,36,.4)';x.lineWidth=2;for(let i=0;i<12;i++){let a=rnd()*1024,b=rnd()*1024;x.beginPath();for(let k=0;k<9;k++)x.lineTo(a+=(rnd()-.5)*160,b+=(rnd()-.5)*160);x.stroke()}x.strokeStyle='#e9e6de';x.lineWidth=5;for(let i=-9;i<=9;i++){if(Math.abs(i)<2)continue;const t=-(h+i*.15);x.beginPath();x.moveTo(512+Math.cos(t)*470,512+Math.sin(t)*470);x.lineTo(512+Math.cos(t)*370,512+Math.sin(t)*370);x.stroke()}const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t})()}));d.rotation.x=-Math.PI/2;d.position.set(X,z+.02,-Y);S.add(d);
 const ln=new THREE.Mesh(new THREE.RingGeometry(PLAZA-1.1,PLAZA-.85,48,1,h-1.75,3.5),new THREE.MeshBasicMaterial({color:0xe9e6de}));ln.rotation.x=-Math.PI/2;ln.position.set(X,z+.05,-Y);S.add(ln);
 const P=[],C=[],I=[],R0=[PLAZA-.4,PLAZA+5,PLAZA+14,64,74],M=R0.length,A=36;for(let a=0;a<=A;a++){const t=h+lerp(-1.62,1.62,a/A);R0.forEach((q,k)=>{const x=X+Math.cos(t)*q,y=Y+Math.sin(t)*q,b=lerp(K.z[e]-.05,hf(x,y),sst(PLAZA,64,q));P.push(x,b-Z0-(k==4?9:0)+(k==1||k==2?rnd()*.5-.25:0),-y);k?ground(K.z[e],.3,rnd()):tmp.copy(DIRT);C.push(tmp.r,tmp.g,tmp.b)})}
 for(let a=0;a<A;a++)for(let k=0;k<M-1;k++){const p=a*M+k,q=p+M;I.push(p,p+1,q+1,p,q+1,q)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();S.add(new THREE.Mesh(g,gndM));
 const put=(a,q,y,w,hh,m)=>{const b=new THREE.Mesh(new THREE.PlaneGeometry(w,hh),m);b.position.set(X+Math.cos(h+a)*q,z+y,-(Y+Math.sin(h+a)*q));b.rotation.y=h+a-Math.PI/2;S.add(b);return b};
 put(0,PLAZA+2,2.6,9,2.4,label('SUMMIT  '+Math.round(K.z[e]).toLocaleString('en-US')+' m','#156b45','#fff',1024,272,150));for(const o of[-.13,.13])put(o,PLAZA+2.05,.9,.25,1.8,new THREE.MeshBasicMaterial({color:0x5e4030,side:THREE.DoubleSide}));
 const cloth=[0xffc72c,0xffffff,0x59c7ff].map(c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide})),pole=new THREE.CylinderGeometry(.06,.06,6,6),pm=lam({color:0xdddddd});S.flags=[];
 const flag=(x,y,zz,i)=>{const p=new THREE.Mesh(pole,pm);p.position.set(x,zz+3,-y);S.add(p);const f=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.1,6,1).translate(.9,0,0),cloth[i%3]);f.position.set(x,zz+5.3,-y);f.rotation.y=.5;S.add(f);S.flags.push(f)};
 for(let i=0;i<7;i++){const a=h+lerp(-1.3,1.3,i/6);if(i!=3)flag(X+Math.cos(a)*(PLAZA+1),Y+Math.sin(a)*(PLAZA+1),z,i)}for(let i=0;i<4;i++)for(const q of[-1,1]){const k=F+3+i*6;flag(K.x[k]-Math.sin(hd[k])*6.6*q,K.y[k]+Math.cos(hd[k])*6.6*q,K.z[k]-Z0,i+(q>0))}
 S.wave=t=>{for(const f of S.flags){const p=f.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(t*7-p.getX(i)*3+f.position.x)*.13*p.getX(i));p.needsUpdate=true}}}

// circuit landmarks: a road bridge and a castle on the hill
if(TR.loop){const st=lam({color:0x9a958a,flatShading:true}),dk=lam({color:0x55585c,flatShading:true}),mk=(g,m,x,y,z,ry=0)=>{const b=new THREE.Mesh(g,m);b.position.set(x,y,z);b.rotation.y=ry;S.add(b);return b},B=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
 {const i=PRE+Math.round(TR.bridge/DS),h=hd[i],x=K.x[i],y=K.y[i],z=K.z[i]-Z0,a=h-Math.PI/2;mk(B(34,1.3,7),dk,x,z+7,-y,a);for(const e of[3.4,-3.4])mk(B(34,1,.3),st,x+Math.cos(h)*e,z+8.1,-(y+Math.sin(h)*e),a);for(const q of[1,-1])mk(B(5,9,7.6),st,x-Math.sin(h)*q*12.4,z+2.4,-(y+Math.cos(h)*q*12.4),a)}
 {const[x,y]=Tn.castle,z=hf(x,y)-Z0,C=(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n),roof=lam({color:0x5b4a44,flatShading:true});mk(C(7,8,46),st,x,z+20,-y);mk(new THREE.ConeGeometry(8.4,13,10),roof,x,z+49,-y);
  for(const[dx,dy,h]of[[-26,-20,18],[27,-18,20],[24,24,16],[-24,22,17]]){mk(C(5,5.6,h+10),st,x+dx,z+h/2-3,-(y+dy));mk(new THREE.ConeGeometry(6.2,8,10),roof,x+dx,z+h+6,-(y+dy))}
  mk(B(52,17,3),st,x,z+4,-y+19);mk(B(50,16,3),st,x,z+4,-y-23);mk(B(3,16,42),st,x-25,z+4,-y);mk(B(3,16,42),st,x+26,z+4,-y);mk(B(26,24,13),st,x+6,z+9,-y-12);mk(C(.1,9,8,4),roof,x+6,z+25,-y-12,Math.PI/4).scale.set(1.9,1,1)}}

// ---------- Exhaust flames ----------
const glowTex=stops=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);stops.forEach(([p,k])=>g.addColorStop(p,k));x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)};
const tongueTex=blue=>{const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.globalCompositeOperation='lighter'; // root at the bottom, tip at the top
 const K=blue?[['rgba(40,110,255,',46],['rgba(70,190,255,',30],['rgba(230,250,255,',15]]:[['rgba(255,70,10,',46],['rgba(255,160,30,',30],['rgba(255,250,210,',15]];
 K.forEach(([k,w],n)=>{for(let i=0;i<46;i++){const u=i/45,y=246-u*(225-n*55),q=w*(.45+1.5*u*(1-u)*1.6)*(1-u*u*.85)+2,cx=64+Math.sin(u*9+n)*6*u,g=x.createRadialGradient(cx,y,0,cx,y,q);g.addColorStop(0,k+(.3*(1-u*.7))+')');g.addColorStop(1,k+'0)');x.fillStyle=g;x.fillRect(0,0,128,256)}});
 if(!blue){const g=x.createRadialGradient(64,246,0,64,246,34);g.addColorStop(0,'rgba(90,150,255,.8)');g.addColorStop(1,'rgba(60,90,255,0)');x.fillStyle=g;x.fillRect(0,0,128,256)}return new THREE.CanvasTexture(c)};
function makeFlame(blue){const g=new THREE.Group(),tq=[],soft=matchMedia('(prefers-reduced-motion:reduce)').matches?.5:1,mat=(map,o={})=>new THREE.MeshBasicMaterial({map,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,...o});
 const tm=mat(tongueTex(blue)),geo=new THREE.PlaneGeometry(1,1);geo.translate(0,.5,0);geo.rotateX(Math.PI/2); // points backwards (+z)
 for(const a of[0,Math.PI/3,-Math.PI/3]){const m=new THREE.Mesh(geo,tm);m.rotation.z=a;g.add(m)}
 const ball=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(blue?[[0,'rgba(240,250,255,1)'],[.25,'rgba(110,200,255,.85)'],[.6,'rgba(40,100,255,.28)'],[1,'rgba(20,60,255,0)']]:[[0,'rgba(255,252,225,1)'],[.22,'rgba(255,205,80,.9)'],[.55,'rgba(255,95,15,.35)'],[1,'rgba(255,50,0,0)']]),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));g.add(ball);
 const pool=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat(glowTex(blue?[[0,'rgba(80,150,255,.55)'],[1,'rgba(40,90,255,0)']]:[[0,'rgba(255,140,40,.6)'],[1,'rgba(255,70,0,0)']]),{polygonOffset:true,polygonOffsetFactor:-3}));pool.rotation.x=-Math.PI/2;pool.position.set(0,-.46,.9);g.add(pool);
 const f={group:g,life:0,span:1,size:0,fire(level,delay=0){tq.push([delay,level])},update(dt){for(let i=tq.length;i--;)if((tq[i][0]-=dt)<=0){f.span=.1+.09*tq[i][1];f.life=f.span;f.size=(.75+.55*Math.random())*(.5+.7*tq[i][1]);tq.splice(i,1)}
  g.visible=f.life>0;if(!g.visible)return;const u=1-f.life/f.span,grow=Math.min(1,.55+u*2.2),fade=(1-u*u)*soft,j=.85+Math.random()*.3;
  for(let i=0;i<3;i++)g.children[i].scale.set(.62*f.size*j,1,(1.1+1.1*grow)*f.size*(.85+Math.random()*.3));
  const b=(.75+.75*grow)*f.size*j;ball.scale.set(b,b,1);ball.position.z=.22+.5*grow*f.size;pool.scale.set(2.6*f.size,3.4*f.size,1);tm.opacity=fade;ball.material.opacity=fade;pool.material.opacity=fade*.8;f.life-=dt}};
 g.visible=false;return f}

// ---------- Car model (original design) ----------
function makeCar(body,ghost){const g=new THREE.Group(),mt=(c)=>ghost?new THREE.MeshBasicMaterial({color:0x59c7ff,transparent:true,opacity:.34,depthWrite:false}):lam({color:c});
 const add=(ge,c,x,y,z,ry=0,rx=0)=>{const m=new THREE.Mesh(ge,mt(c));m.position.set(x,y,z);m.rotation.set(rx,ry,0);g.add(m);return m},B=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
 // front points to -z
 const nose=new THREE.CylinderGeometry(.16,.42,2.3,4,1);nose.rotateY(Math.PI/4);nose.rotateX(-Math.PI/2);const nm=add(nose,body,0,.42,-1.55);nm.scale.set(1.15,.8,1);
 add(B(.72,.42,1.5),body,0,.46,.1);add(B(1.5,.4,1.35),0x18202c,0,.36,.45);add(B(.5,.5,1.3),body,0,.78,.95);g.fin=add(B(.12,.3,1.2),0xffc72c,0,1.1,.95);
 add(B(1.75,.05,.5),0x18202c,0,.16,-2.55);add(B(1.55,.05,.42),0x18202c,0,1.02,2.0);add(B(1.55,.05,.3),body,0,1.2,2.12);for(const s of[-1,1]){add(B(.04,.5,.75),body,s*.78,.98,2.05);add(B(.04,.26,.6),body,s*.88,.24,-2.55)}
 if(!ghost){const hl=add(new THREE.SphereGeometry(.16,10,8),0xffffff,0,.88,.22)}
 const W=[];for(const[x,z,w,r]of[[-.86,-1.38,.34,.33],[.86,-1.38,.34,.33],[-.84,1.32,.42,.35],[.84,1.32,.42,.35]]){const p=new THREE.Group();p.position.set(x,r,z);const c=new THREE.CylinderGeometry(r,r,w,18);c.rotateZ(Math.PI/2);p.add(new THREE.Mesh(c,mt(0x22242a)));const h=new THREE.CylinderGeometry(r*.55,r*.55,w+.02,8);h.rotateZ(Math.PI/2);p.add(new THREE.Mesh(h,mt(0xc99a3a)));g.add(p);W.push(p);
  const arm=add(B(Math.abs(x)-.3,.03,.05),0xb9bec6,x*.62,r+.08,z,0)}
 {const pipe=new THREE.CylinderGeometry(.085,.1,.42,12);pipe.rotateX(Math.PI/2);add(pipe,0xa9a39c,0,.6,1.72)}
 g.flame=makeFlame(ghost);g.flame.group.position.set(0,.6,1.95);g.add(g.flame.group);g.W=W;return g}
// the chosen track's car, plus the flame at its exhaust
function hyper(isGhost){const paint=(c,o={})=>isGhost?new THREE.MeshBasicMaterial({color:0x59c7ff,transparent:true,opacity:.3,depthWrite:false}):o.glow?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshPhongMaterial({color:c,shininess:o.gloss||8,specular:o.gloss?0x555555:0x111111,flatShading:!!o.flat});
 const g=buildHypercar(THREE,paint,isGhost);g.flame=makeFlame(isGhost);g.flame.group.position.set(...g.exhaust);g.add(g.flame.group);return g}
const newCar=isGhost=>CAR.model=='hypercar'?hyper(isGhost):makeCar(isGhost?0:0xf2f0ea,isGhost);
const me=newCar(false),ghost=newCar(true);S.add(me,ghost);me.rotation.order=ghost.rotation.order='YXZ';
const shade=new THREE.Mesh(new THREE.PlaneGeometry(2.3,5),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));shade.rotation.x=-Math.PI/2;shade.position.y=.04;me.add(shade);

// ---------- Target speed (braking line and autopilot) ----------
// tyre grip at speed v around sample position i: downforce, crests and dips, and banking
const load=(v,i)=>{let n=1+CAR.aero*v*v;if(TR.loop)n=Math.max(.3,n+clamp(v*v*vk[i]/G,-.6,.9)+clamp(v*v*kp[i]*tb[i]/G,0,.8));return n};
const vt=new Float32Array(N);{const lim=(v,i)=>(CAR.mu*load(v,i)+Math.abs(tb[i]))*G*.9,top=CAR.vmax;
 for(let i=0;i<N;i++){let v=top;const k=Math.max(Math.abs(kp[i]),Math.abs(kp[Math.min(N-1,i+1)]),1e-5);for(let q=0;q<(TR.loop?14:6);q++)v=TR.loop?lerp(v,Math.min(top,Math.sqrt(lim(v,i)/k)),.6):Math.min(top,Math.sqrt(lim(v,i)/k));vt[i]=v}
 for(let i=N-2;i>=0;i--){const v=vt[i+1],u=clamp(v*v*Math.abs(kp[i+1])/lim(v,i+1),0,1),a=(CAR.brake(v)*.86*Math.sqrt(1-u*u*.9)+gr[i])*G;vt[i]=Math.min(vt[i],Math.sqrt(v*v+2*a*DS))}}

// ---------- Physics: bicycle model with saturating tyres, 240 Hz ----------
const st={};
function place(s,v,lat=0){Object.assign(st,{x:at(K.x,s)-Math.sin(at(hd,s))*lat,y:at(K.y,s)+Math.cos(at(hd,s))*lat,psi:at(hd,s),vx:v,vy:0,r:0,steer:0,i:clamp(s/DS|0,0,N-2),s,lat,spin:0,ax:0,ay:0,gear:1,rpm:5000,thr:0,brk:0,fall:0,fz:0,hit:0,shift:0})}
function locate(){let bi=st.i,bd=1e9,bs=0,bl=0;for(let i=Math.max(0,st.i-4);i<=Math.min(N-2,st.i+8);i++){const dx=K.x[i+1]-K.x[i],dy=K.y[i+1]-K.y[i],L2=dx*dx+dy*dy,t=clamp(((st.x-K.x[i])*dx+(st.y-K.y[i])*dy)/L2,0,1),ex=st.x-K.x[i]-dx*t,ey=st.y-K.y[i]-dy*t,d=ex*ex+ey*ey;if(d<bd){bd=d;bi=i;bs=(i+t)*DS;bl=(dx*ey-dy*ex)/Math.sqrt(L2)}}st.i=bi;st.s=bs;st.lat=bl}
function step(dt,inp){
 const v=Math.max(st.vx,0),al=Math.abs(st.lat),grip=al<HALF?1:al<7?.78:.55;
 const lim=CAR.mu*load(v,st.i)*G*grip,cap=Math.min(.42,CAR.wb*lim/Math.max(v*v,9)*.95+.075);
 st.steer+=clamp(inp.steer*cap-st.steer,-dt*(1.1+4/(1+v*.15)),dt*(1.1+4/(1+v*.15)));
 st.thr+=clamp(inp.thr-st.thr,-dt*9,dt*6);st.brk+=clamp(inp.brk-st.brk,-dt*12,dt*9);
 const V=Math.max(v,6),d=st.steer,af=Math.atan2(st.vy+CAR.a*st.r,V)-d,ar=Math.atan2(st.vy-CAR.b*st.r,V);
 const use=clamp(Math.abs(st.ay)/lim,0,.98),room=Math.sqrt(1-use*use); // traction control and ABS: only what grip is left
 let a=lerp(-CAR.coast(v),table(CAR.full,v),st.thr)*G;if(a>0)a=Math.min(a,lim*.62*Math.max(room,.18));if(st.shift>0){a=Math.min(a,-.1*G);st.shift-=dt}
 a-=st.brk*Math.min(CAR.brake(v)*G*grip,lim)*Math.max(room,.3);if(al>HALF)a-=(al>7?.45:.12)*G;
 const lon=clamp(Math.abs(a)/lim,0,.9),red=Math.sqrt(1-lon*lon*.55),mf=x=>Math.sin(CAR.C*Math.atan(CAR.B*x));
 const Ff=-lim*.5*red*mf(af),Fr=-lim*.5*1.07*red*mf(ar);
 const ay=Ff*Math.cos(d)+Fr,slope=at(gr,st.s)*Math.cos(st.psi-at(hd,st.s));
 st.vx+=(a-G*slope-Ff*Math.sin(d)+st.r*st.vy)*dt;st.vy+=(ay+G*at(tb,st.s)-st.r*st.vx)*dt;st.r+=((CAR.a*Ff*Math.cos(d)-CAR.b*Fr)/CAR.kz2-st.r*1.2)*dt;
 if(v<6){const m=Math.min(1,dt*8);st.r=lerp(st.r,v*Math.tan(d)/CAR.wb,m);st.vy=lerp(st.vy,0,m)}
 if(st.vx<0)st.vx=0;
 st.ax=lerp(st.ax,a,dt*20);st.ay=lerp(st.ay,ay,dt*25);
 st.psi+=st.r*dt;const c=Math.cos(st.psi),n=Math.sin(st.psi);st.x+=(st.vx*c-st.vy*n)*dt;st.y+=(st.vx*n+st.vy*c)*dt;locate();
 // edges: walls hold you, drops do not
 const sg=Math.sign(st.lat),f=at(sg>0?K.l:K.r,st.s),w=wide[sg>0?0:1][st.i];
 if(Math.abs(st.lat)>8.2){if(!TR.loop&&f<-.22&&w>12){if(Math.abs(st.lat)>10)st.fall=.001}else{const h=at(hd,st.s),nx=-Math.sin(h),ny=Math.cos(h),ov=Math.abs(st.lat)-8.2;st.x-=nx*sg*ov;st.y-=ny*sg*ov;const wx=st.vx*c-st.vy*n,wy=st.vx*n+st.vy*c,vn=(wx*nx+wy*ny)*sg;
   if(vn>0){const X=wx-nx*sg*vn*1.25,Y=wy-ny*sg*vn*1.25,k=1-clamp(vn/40,.01,.6);st.vx=(X*c+Y*n)*k;st.vy=(-X*n+Y*c)*k;st.r*=.4;let e=h-st.psi;e=Math.atan2(Math.sin(e),Math.cos(e));st.psi+=e*.25;st.hit=Math.min(1,vn/12)}}}
 // automatic gearbox using the measured ratios
 if(st.shift<=0){const rp=st.vx*CAR.ratio[st.gear-1];if(rp>CAR.up&&st.gear<CAR.ratio.length){st.gear++;st.shift=.05}else if(st.gear>1&&st.vx*CAR.ratio[st.gear-2]<CAR.down-st.thr*300)st.gear--}
 const road=st.vx*CAR.ratio[st.gear-1],slip=st.gear==1?lerp(CAR.idle+100,CAR.clutch,st.thr):CAR.idle; // clutch slips until the car catches up
 st.spin=st.gear==1?clamp((slip-road)/CAR.clutch,0,1)*st.thr:0;st.rpm=lerp(st.rpm,Math.max(slip,road),dt*30)}
function auto(){const v=st.vx,L=4.5+.3*v,s=st.s+L,tx=at(K.x,s),ty=at(K.y,s);let e=Math.atan2(ty-st.y,tx-st.x)-st.psi;e=Math.atan2(Math.sin(e),Math.cos(e));const al=Math.abs(st.lat),lim=CAR.mu*load(v,st.i)*G,cap=Math.min(.42,CAR.wb*lim/Math.max(v*v,9)*.95+.075),d=CAR.wb*2*Math.sin(e)/L;
 const t=at(vt,st.s+v*.06),x=t-v;return{steer:clamp(d/cap,-1,1),thr:clamp(x*.6+.25,0,1),brk:clamp(-x*.35-.1,0,1)}}

// ---------- Input ----------
const key={},inp={steer:0,thr:0,brk:0},pad={x:0,on:false},ped={t:false,b:false};let touch=matchMedia('(any-pointer:coarse)').matches&&!matchMedia('(hover:hover) and (pointer:fine)').matches,assist=touch;
addEventListener('keydown',e=>{if(e.target.tagName=='BUTTON'&&(e.key==' '||e.key=='Enter'))return;key[e.key.toLowerCase()]=1;if(/^arrow| /i.test(e.key))e.preventDefault();if(mode=='run'){if(e.key=='c')nextCam();if(e.key=='Escape'||e.key=='p')pause();if(e.key=='r')recover()}});
addEventListener('keyup',e=>key[e.key.toLowerCase()]=0);addEventListener('blur',()=>{for(const k in key)key[k]=0});
{const el=$('pad'),kn=$('knob').firstElementChild;let id=null,x0=0;const mv=x=>{pad.x=clamp((x-x0)/62,-1,1);kn.style.transform=`translateX(${pad.x*50}px)`};
 el.onpointerdown=e=>{id=e.pointerId;try{el.setPointerCapture(id)}catch{}x0=e.clientX;mv(x0)};el.onpointermove=e=>{if(e.pointerId===id)mv(e.clientX)};el.onpointerup=el.onpointercancel=e=>{if(e.pointerId===id){id=null;x0=0;mv(0)}};
 for(const[i,k]of[['pt','t'],['pb','b']]){const p=$(i);p.onpointerdown=e=>{try{p.setPointerCapture(e.pointerId)}catch{}ped[k]=true;p.classList.add('on')};p.onpointerup=p.onpointercancel=()=>{ped[k]=false;p.classList.remove('on')}}}
addEventListener('contextmenu',e=>e.preventDefault());
function read(){let s=(key.arrowleft||key.a?1:0)-(key.arrowright||key.d?1:0),t=key.arrowup||key.w||ped.t?1:0,b=key.arrowdown||key.s||key[' ']||ped.b?1:0;if(pad.x)s=-Math.sign(pad.x)*Math.pow(Math.abs(pad.x),1.35);
 try{for(const g of navigator.getGamepads?.()||[])if(g){const x=g.axes[0]||0;if(Math.abs(x)>.08)s=-Math.sign(x)*Math.pow(Math.abs(x),1.5);t=Math.max(t,g.buttons[7]?.value||0);b=Math.max(b,g.buttons[6]?.value||0)}}catch{}
 if(assist){const a=auto();s=clamp(s*.75+a.steer*(Math.abs(s)>.6?.35:.62),-1,1);if(a.brk>.35&&st.vx>at(vt,st.s)+5)b=Math.max(b,a.brk*.7),t*=.2}
 inp.steer=s;inp.thr=t;inp.brk=b}

// ---------- Sound ----------
let AC,eng,snd=true;function audio(){if(AC){AC.resume?.();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();eng=createEngineSound(AC,(level,delay)=>me.flame.fire(level,delay))}catch(e){AC=eng=null;console.warn('No sound:',e)}}
function sound(){if(!eng)return;const run=st.vx>6?Math.abs(Math.atan2(st.vy,st.vx)):0;eng({k:10900/CAR.up,on:mode=='run'||mode=='cool',mute:!snd,rpm:st.rpm,thr:st.thr,v:st.vx,slip:Math.max(clamp((run-.045)*9,0,1),st.spin*.75),off:Math.abs(st.lat)>HALF,gear:st.gear})}

// ---------- Game state ----------
const STARTS=TR.starts.map(([n,s])=>[n,s+LINE]);
// standing start: lead = still before the timing line, tl = time since 'Go!'
let lead=false,tl=0,gridS=0,runT=0,runA=0,gOff=0,ct=[],splitMsg=null,goal=0,coolT=0,endT=0,lapNo=0,lastLap=null;
let mode='menu',time=0,t0=0,startS=0,sel=0,count=0,view=0,line=true,trace=[],fallT=0,shake=0,done=false,gcam=!matchMedia('(prefers-reduced-motion:reduce)').matches;
const VIEWS=['onboard','chase','nose'],unit={k:3.6,n:'km/h'};
const save=()=>{try{localStorage.setItem('speedtrack1',JSON.stringify(store))}catch{}};
if(store.mph){unit.k=2.23694;unit.n='mph'}if('assist'in store)assist=store.assist;if('line'in store)line=store.line;if('gcam'in store)gcam=store.gcam;if(store.view)view=store.view;
const say=(t,ms,cls='')=>{const m=$('msg');m.textContent=t;m.className='hud n '+(t.includes&&t.includes('\n')?'two ':'')+cls;clearTimeout(say.t);if(ms)say.t=setTimeout(()=>$('msg').textContent='',ms)};
function start(){audio();startS=STARTS[sel][1];t0=at(K.gt,startS);time=t0;{const v=at(K.gv,startS),L=clamp(v*v/15,25,LINE-20);gridS=startS-L;runT=2*L/v;runA=v/runT}place(gridS,0,-2.1);lead=true;tl=0;gOff=0;lapNo=0;lastLap=null;trace=[];ct=[];splitMsg=null;goal=0;done=false;count=3;mode='run';cz=null;$('menu').hidden=true;$('hud').hidden=false;$('touch').hidden=!touch;document.body.classList.toggle('t',touch);say('3')}
function recover(){if(lead){place(gridS,0,-2.1);cz=null;return}const s=Math.max(startS,st.s-4);place(s,14);cz=null}
function pause(){if(mode!='run')return;mode='pause';const b=store[TR.key+'b0'];panel('Paused',lastLap?`Last lap ${fmt(lastLap.goal)}, ${sign(lastLap.goal-VIDEO)} s to the reference run.`+(b?' Best '+fmt(b)+'.':''):'You are at '+fmt(time)+', km '+((st.s-LINE)/1000).toFixed(1)+'.',true)}
const sign=(d,n=2)=>(d<0?'−':'+')+Math.abs(d).toFixed(n);
function split(){const i=ct.length;if(i<SECT.length&&st.s>=SECT[i]){ct.push(SECT[i]>startS?time:null);if(SECT[i]>startS&&i<3){const d=time-at(K.gt,SECT[i]);splitMsg={text:'Sector '+(i+1)+'  '+sign(d)+' s',bad:d>0,until:time+5}}}}
// crossing the line: the clock stops, the car keeps rolling to the summit under autopilot
// circuit: note the lap and carry on, moving the car back one lap along the unrolled track
const unwind=()=>{const t=hd[F]-hd[PRE];st.s-=LOOP;st.i-=F-PRE;st.psi-=t;if(cz!==null)cz-=t};
const best=()=>{const id=TR.key+'b'+(lapNo?0:sel),rec=!(store[id]<=goal);if(rec){store[id]=goal;save()}return[id,rec]};
function lap(){goal=time;const d=goal-VIDEO,[,rec]=best();lastLap={ct,startS,t0,trace,goal,rec};say('Lap '+(lapNo+1)+'  '+fmt(goal)+'\n'+sign(d)+' s'+(rec?'  ·  best':''),5000,'lap '+(d>0?'bad':'good'));unwind();lapNo++;time=0;t0=0;startS=LINE;gOff=0;ct=[];trace=[];splitMsg=null}
function finish(){goal=time;mode='cool';coolT=0;const d=goal-VIDEO;say(fmt(goal)+'\n'+sign(d)+' s',0,d>0?'bad':'good');$('touch').hidden=true;$('top').hidden=true}
function parked(){mode='end';endT=0;done=false;orb0=st.psi+Math.PI;$('hud').hidden=true}
function results(){done=true;$('top').hidden=false;const d=goal-VIDEO,[id,rec]=best();
 panel(fmt(goal),`${d>0?fmt(d)+' behind':fmt(-d)+' ahead of'} the reference run (${fmt(VIDEO)}). `+(sel?'Time for the skipped section is taken from the reference run. ':'')+(rec?'This is your best time.':'Your best: '+fmt(store[id])+'.'),false)}
// what the result panel shows: the last full lap on a circuit, otherwise the current run
const shown=()=>lastLap||{ct,startS,t0,trace};
function sectors(){const box=$('sect'),{ct,startS,t0}=shown();box.replaceChildren();let from=startS;ct.forEach((t,i)=>{if(t==null)return;const mine=t-(from==startS?t0:ct[i-1]),d=mine-(at(K.gt,SECT[i])-at(K.gt,from));from=SECT[i];const c=document.createElement('div');[['span','Sector '+(i+1)],['b',fmt(mine)],['i',sign(d)+' s']].forEach(([n,x])=>{const e=document.createElement(n);e.textContent=x;c.append(e)});c.className=d>0?'bad':'good';box.append(c)})}
function panel(t,l,res){$('title').textContent=t;$('lead').textContent=l;$('res').hidden=shown().trace.length<8;$('resume').hidden=!res;$('go').textContent=res?'Restart':'Race';$('res').after($('go').parentNode);$('hud').hidden=true;$('menu').hidden=false;say('');sectors();drawChart()}
function drawChart(){if($('res').hidden)return;const{trace,startS}=shown();if(!trace.length)return;const c=$('chart'),w=c.clientWidth,h=c.clientHeight,r=devicePixelRatio||1;c.width=w*r;c.height=h*r;const x=c.getContext('2d');x.scale(r,r);const s1=Math.max(trace[trace.length-1][0],startS+500),X=s=>34+(s-startS)/(s1-startS)*(w-38),Y=v=>h-18-v/TR.chartMax*(h-26);x.font='13px Saira,sans-serif';x.fillStyle='#fffb';x.strokeStyle='#fff3';for(const v of TR.marks){const q=v/3.6;x.beginPath();x.moveTo(34,Y(q));x.lineTo(w,Y(q));x.stroke();x.fillText(Math.round(q*unit.k),2,Y(q)+4)}
 x.textAlign='right';x.fillText(((s1-LINE)/1000).toFixed(1)+' km',w-2,h-3);x.textAlign='left';x.fillText(((startS-LINE)/1000).toFixed(1)+' km',34,h-3);
 const P=(a,k)=>{x.strokeStyle=k;x.lineWidth=2;x.beginPath();for(const[s,v]of a)x.lineTo(X(s),Y(v));x.stroke()};const g=[];for(let s=startS;s<=s1;s+=Math.max(5,(s1-startS)/500))g.push([s,at(K.gv,s)]);P(g,'#ffc72c');P(trace,'#fff')}
for(const id in TRACKS){const b=document.createElement('button');b.className='pick';b.textContent=TRACKS[id].name;b.setAttribute('aria-pressed',id==TID);b.onclick=()=>{if(id==TID)return;store.track=id;save();$('menu').hidden=true;$('load').hidden=false;$('loadmsg').textContent=TRACKS[id].loading+' ';$('pct').textContent='';setTimeout(()=>location.reload(),30)};$('tracks').append(b)}
$('lead').textContent=TR.lead;
{const row=$('starts');STARTS.forEach(([n],i)=>{const b=document.createElement('button');b.className='pick';b.textContent=n;b.setAttribute('aria-pressed',i==sel);b.onclick=()=>{sel=i;[...row.children].forEach((c,j)=>c.setAttribute('aria-pressed',i==j));if(mode=='menu')place(STARTS[i][1]+30,30),cz=null};row.append(b)});
 const op=[['Steering assist',()=>assist,()=>{assist=!assist;store.assist=assist}],['Braking line',()=>line,()=>{line=!line;store.line=line}],['G-force camera',()=>gcam,()=>{gcam=!gcam;store.gcam=gcam}],['Miles per hour',()=>unit.n=='mph',()=>{const m=unit.n!='mph';unit.k=m?2.23694:3.6;unit.n=m?'mph':'km/h';store.mph=m;drawChart()}]];for(const[n,g,f]of op){const b=document.createElement('button');b.className='pick';b.textContent=n;b.setAttribute('aria-pressed',g());b.onclick=()=>{f();b.setAttribute('aria-pressed',g());save()};$('opts').append(b)}}
$('help').textContent=touch?'Drag your left thumb to steer. Brake and gas are on the right. Landscape gives a better view of the corners.':'Arrow keys or WASD to drive, C changes camera, R returns to the road, P pauses. Gamepads also work if the browser allows it.';
$('go').onclick=start;$('resume').onclick=()=>{audio();mode='run';$('menu').hidden=true;$('hud').hidden=false};$('pause').onclick=pause;$('snd').onclick=()=>{snd=!snd;$('snd').textContent=snd?'Sound':'Muted'};
const nextCam=()=>{view=(view+1)%3;store.view=view;save();say(VIEWS[view],700)};$('cam').onclick=nextCam;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

// braking line
const LN=46,lg=new THREE.BufferGeometry(),lp=new Float32Array(LN*6),lc=new Float32Array(LN*6);lg.setAttribute('position',new THREE.BufferAttribute(lp,3));lg.setAttribute('color',new THREE.BufferAttribute(lc,3));{const id=[];for(let i=0;i<LN-1;i++)if(i%2==0)id.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2);lg.setIndex(id)}
const lm=new THREE.Mesh(lg,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));lm.frustumCulled=false;S.add(lm);
function guide(){lm.visible=line&&mode=='run';if(!lm.visible)return;for(let i=0;i<LN;i++){const s=Math.min(TR.loop?LEN:FIN,(Math.floor(st.s/8)+i+1)*4+Math.floor(st.s/8)*4),h=at(hd,s),x=at(K.x,s),y=at(K.y,s),z=at(K.z,s)-Z0+(TR.loop?.07:.05),nx=-Math.sin(h)*.22,ny=Math.cos(h)*.22;lp.set([x+nx,z,-(y+ny),x-nx,z,-(y-ny)],i*6);const need=(st.vx*st.vx-at(vt,s)**2)/(2*Math.max(5,s-st.s)*G),k=clamp(need/1.1,0,1);const c=k<.3?[.3,.88,.54]:k<.75?[1,.78,.17]:[1,.3,.22];lc.set([...c,...c],i*6)}lg.attributes.position.needsUpdate=lg.attributes.color.needsUpdate=true}

// ---------- HUD ----------
const mapC=$('map').getContext('2d'),mapB=document.createElement('canvas');mapB.width=460;mapB.height=230;const bb=[Math.min(...K.x),Math.max(...K.x),Math.min(...K.y),Math.max(...K.y)],ms=Math.min(440/(bb[1]-bb[0]),210/(bb[3]-bb[2])),mx=x=>10+(x-bb[0])*ms,my=y=>220-(y-bb[2])*ms;
{const c=mapB.getContext('2d');for(const[w,k]of[[8,'#0d1b2ecc'],[3.5,'#fff']]){c.strokeStyle=k;c.lineWidth=w;c.lineJoin='round';c.beginPath();for(let i=M0;i<=M1;i+=2)c.lineTo(mx(K.x[i]),my(K.y[i]));if(TR.loop)c.closePath();c.stroke()}}
const gc=$('gg').getContext('2d');
let gi=0;const ghostS=t=>{if(K.gt[gi]>t)gi=0;while(gi<N-2&&K.gt[gi+1]<t)gi++;return(gi+clamp((t-K.gt[gi])/(K.gt[gi+1]-K.gt[gi]||1),0,1))*DS};
// the ghost launches from a standstill too, then blends into its recorded times after the line
const ghostNow=()=>{if(lead)return tl<runT?gridS+runA*tl*tl/2:ghostS(t0+tl-runT);const t=time+gOff*Math.max(0,1-(time-t0)/Math.max(4,2*Math.abs(gOff)));return ghostS(TR.loop&&t>=VIDEO?t%VIDEO:t)};
// the ghost has no throttle data: it backfires where its recorded speed goes from pulling hard to braking
let gPull=0,gPops=0,gWait=0;function ghostFlames(s,dt){if(!dt||!ghost.visible)return;const v=at(K.gv,s),a=(at(K.gv,s+8)-v)*v/8;if(a>1.5)gPull=Math.min(1,gPull+dt);
 if(a<-4&&gPull>.5&&v>22){gPops=2+Math.floor(Math.random()*4);gWait=0;gPull=0}if(gPops>0&&(gWait-=dt)<=0){ghost.flame.fire(.5+.5*Math.random());gPops--;gWait=.07+Math.random()*.2}}
let hudT=0;function hud(gs){if(hudT++%3)return;$('clock').textContent=fmt(mode=='cool'?goal:time);const d=mode=='cool'?goal-VIDEO:time-at(K.gt,st.s);$('delta').textContent=lead?'':(d>=0?'+':'−')+Math.abs(d).toFixed(2)+' s';$('delta').style.color=d>0?'var(--bad)':'var(--go)';{const m=splitMsg&&mode=='run'&&time<splitMsg.until?splitMsg:null,w=$('where');w.className=m?(m.bad?'split bad':'split good'):'';if(m){w.textContent=m.text;}else w.textContent=(clamp(st.s-LINE,0,FIN-LINE)/1000).toFixed(1)+' km · '+Math.round(at(K.z,st.s)).toLocaleString('en-US')+' m';}
 $('spd').textContent=Math.round(st.vx*unit.k);$('unit').textContent=unit.n;$('gear').textContent=st.gear;const rv=$('rev').firstElementChild;rv.style.width=clamp((st.rpm-CAR.idle+200)/(CAR.up+100-CAR.idle+200)*100,0,100)+'%';rv.style.background=st.rpm>CAR.up*.945?'var(--bad)':'var(--line)';
 mapC.clearRect(0,0,460,230);mapC.drawImage(mapB,0,0);for(const[s,k]of[[gs,'#59c7ff'],[st.s,'#ffc72c']]){mapC.fillStyle=k;mapC.strokeStyle='#0d1b2e';mapC.lineWidth=3;mapC.beginPath();mapC.arc(mx(at(K.x,s)),my(at(K.y,s)),9,0,7);mapC.fill();mapC.stroke()}
 gc.clearRect(0,0,184,184);gc.fillStyle='#0d1b2e99';gc.beginPath();gc.arc(92,92,90,0,7);gc.fill();gc.strokeStyle='#fff6';gc.lineWidth=2;const gs1=86/CAR.gmax;for(let r=1;r<CAR.gmax;r++){gc.beginPath();gc.arc(92,92,r*gs1,0,7);gc.stroke()}gc.fillStyle='#ffc72c';gc.beginPath();gc.arc(92+clamp(st.ay/G,-CAR.gmax,CAR.gmax)*gs1,92+clamp(st.ax/G,-CAR.gmax,CAR.gmax)*gs1,10,0,7);gc.fill()}

// ---------- Driver's head: a damped mass pushed around by the G-forces ----------
const head={x:0,y:0,z:0,vx:0,vy:0,vz:0,gz:0,fov:0};
function moveHead(dt){const on=gcam&&mode=='run'&&!(count>0)&&!st.fall,lat=on?clamp(st.ay/G,-2.6,2.6):0,lon=on?clamp(st.ax/G,-2.4,1.4):0;
 // vertical G from crests and dips
 const dz=on?clamp(st.vx*st.vx*(at(gr,st.s+6)-at(gr,st.s-6))/12/G,-1,1):0;head.gz=lerp(head.gz,dz,Math.min(1,dt*10));
 for(let n=4,h=dt/4;n--;){const K=210,C=17; // about 2.3 Hz, slightly underdamped
  head.vx+=(K*(lat*.09-head.x)-C*head.vx)*h;head.x+=head.vx*h; // to the outside of the corner
  head.vz+=(K*(lon*.12-head.z)-C*head.vz)*h;head.z+=head.vz*h; // back on power, forward on the brakes
  head.vy+=(K*(-head.gz*.05-head.y)-C*head.vy)*h;head.y+=head.vy*h}
 head.fov=lerp(head.fov,on?clamp(st.vx/70,0,1)*5+lon*1.6:0,Math.min(1,dt*4))}

// ---------- Camera and frame ----------
let cz=null,baseFov=60,orb0=0;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;const eye=new THREE.Vector3(),look=new THREE.Vector3();
function pose(g,x,y,z,psi,pit,rol){g.position.set(x,z-Z0,-y);g.rotation.set(pit,psi-Math.PI/2,rol)}
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;const hf=w<h?66:88;baseFov=clamp(2*Math.atan(Math.tan(hf*Math.PI/360)/cam.aspect)*180/Math.PI,42,w<h?84:62);cam.fov=baseFov+head.fov;cam.updateProjectionMatrix();drawChart()}addEventListener('resize',size);size();
function draw(dt){const s=st.s,o=Math.abs(st.lat),q=st.lat>0?0:1;let z=at(K.z,s)-st.lat*at(tb,s);if(o>6)z=lerp(sideH(st.i,q,o),sideH(Math.min(N-1,st.i+1),q,o),(s/DS)%1);const pit=Math.atan(at(gr,s)*Math.cos(st.psi-at(hd,s)));
 if(st.fall){st.fz-=dt*(4+st.fall*16);z=Math.max(z,at(K.z,s)-2)+st.fz}
 const dive=clamp(st.ax/G,-2,1.2)*.008,rol=clamp(st.ay/G,-2.5,2.5)*.012+Math.atan(at(tb,s))+(st.fall?st.fall*.9:0);pose(me,st.x,st.y,z,st.psi,pit+dive-(st.fall?st.fall*.7:0),rol);
 for(let i=0;i<4;i++){me.W[i].children[0].rotation.x-=(i>1&&st.spin>0?Math.max(st.vx,st.spin*16):st.vx)*dt/.34;me.W[i].children[1].rotation.x=me.W[i].children[0].rotation.x;if(i<2)me.W[i].rotation.y=st.steer*1.6}
 shake=Math.max(st.hit*.25,shake*Math.exp(-dt*6));st.hit=0;const rough=(o>HALF?.035:.006)*Math.min(1,st.vx/40)+shake*.4+st.spin*.012,jx=(Math.random()-.5)*rough,jy=(Math.random()-.5)*rough;moveHead(dt);if(Math.abs(cam.zoomF-head.fov)>.02||cam.zoomF===undefined){cam.zoomF=head.fov;cam.fov=baseFov+head.fov;cam.updateProjectionMatrix()}
 const v=mode=='menu'?1:mode=='end'?3:mode=='cool'&&coolT>1.6?1:view;me.fin.visible=v==1||v==3;if(me.driver)me.driver.visible=me.glass.visible=me.fin.visible;if(me.wheelRim)me.wheelRim.rotation.z=st.steer*4;if(CAR.model=='hypercar')head.x=clamp(head.x,-.2,.2);
 if(v==3){const a=orb0+(calm?0:endT*.16),q=lerp(8,13,sst(0,6,endT)),y=lerp(1.7,2.6,sst(0,8,endT)),px=st.x+Math.cos(a)*q,py=st.y+Math.sin(a)*q;eye.set(px,Math.max(z-Z0+y,hf(px,py)-Z0+1.5),-py);cam.position.copy(eye);cam.up.set(0,1,0);look.set(st.x,z-Z0+(innerWidth<innerHeight?-1.2:.2),-st.y);cam.lookAt(look)}
 else if(v==1){const c=mode=='menu',B=c?9.5:6.6+head.z*7,hgt=c?3.6:2.35,vd=st.psi+Math.atan2(st.vy,Math.max(st.vx,8))*.6;if(cz===null)cz=vd;cz+=Math.atan2(Math.sin(vd-cz),Math.cos(vd-cz))*Math.min(1,dt*(c?2:6));const a=cz+(c?.35:0);eye.set(st.x-Math.cos(a)*B,z-Z0+hgt-Math.sin(pit)*B*.8,-(st.y-Math.sin(a)*B));const s2=Math.max(0,s-B),gz=at(K.z,s2)-Z0+1.2;if(eye.y<gz)eye.y=gz;cam.position.copy(eye);cam.position.y+=jy;look.set(st.x+Math.cos(a)*7,z-Z0+(c?1.7:1.2)+Math.sin(pit)*7,-(st.y+Math.sin(a)*7));cam.up.set(0,1,0);cam.lookAt(look)}
 else{me.updateMatrixWorld();const hk=v?.45:1;const e=v?CAR.nose:CAR.eye;eye.set(e[0]+jx+head.x*hk,e[1]+jy+head.y*hk-Math.abs(head.x)*.12,e[2]+head.z*hk);me.localToWorld(eye);cam.position.copy(eye);const ah=clamp(st.steer*1.1,-.14,.14);look.set(-Math.sin(ah)*20+head.x*5*hk,CAR.look[v?1:0]+head.z*11*hk+head.y*6*hk,-20);me.localToWorld(look);cam.up.set(0,1,0).applyQuaternion(me.quaternion).lerp(new THREE.Vector3(0,1,0),.4).normalize();cam.lookAt(look);cam.rotateZ(-head.x*.42*hk)}
 S.sky.position.copy(cam.position);
 for(const c of chunks){const d=Math.hypot(c.x-st.x,c.y-st.y);c.grp.visible=d<2600;c.detail.visible=d<(touch?750:1100)*(TR.loop?.8:1)}
 const run=mode!='menu',gs=ghostNow(),gl=(lapNo?0:2.1*(1-sst(startS,startS+150,gs)))+(TR.loop?0:4.4*sst(FIN+30,LEN-30,gs)),gx=at(K.x,gs)-Math.sin(at(hd,gs))*gl,gy=at(K.y,gs)+Math.cos(at(hd,gs))*gl,gd=Math.hypot(gx-st.x,gy-st.y);ghost.visible=run&&gd>3.5&&gd<1200;if(ghost.visible)pose(ghost,gx,gy,at(K.z,gs)-gl*at(tb,gs),at(hd,gs),Math.atan(at(gr,gs)),Math.atan(at(tb,gs)));
 ghostFlames(gs,dt);me.flame.update(dt);ghost.flame.update(dt);S.wave(performance.now()/1000);guide();if(mode=='run'||mode=='cool')hud(gs);sound();R.render(S,cam)}
let last=0,acc=0,slow=0;function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000||.016);last=now;
 if(dt>.03&&++slow==90){R.setPixelRatio(1);size()}else if(dt<.02)slow=Math.max(0,slow-1);
 tick(dt);draw(mode=='pause'?0:dt)}
function coast(h){const a=auto(),rem=LEN-5-st.s,v=Math.sqrt(2*6.5*Math.max(0,rem));if(rem<16)a.steer=0;a.thr=rem>20&&st.vx<Math.min(v-4,16)?.3:0;a.brk=rem<.6?1:clamp((st.vx-v)*.35,0,1);step(h,a)}
function tick(dt){if(mode=='pause')return;if(mode=='cool'){coolT+=dt;if(coolT>2.5&&st.vx<.3||coolT>18)parked()}
 if(mode=='end'){endT+=dt;if(!done&&endT>4.5)results()}
 if(mode=='run'&&count>0){const c=Math.ceil(count);count-=dt*1.4;if(count<=0)say('Go!',700);else if(Math.ceil(count)!=c)say(Math.ceil(count));read();st.thr+=clamp(inp.thr-st.thr,-dt*7,dt*7);const w=CAR.idle+100+(CAR.clutch-CAR.idle-100)*st.thr;st.rpm=lerp(st.rpm,w+(st.thr>.9?Math.sin(count*70)*350:0),Math.min(1,dt*9));return}
 if(mode=='run'&&lead&&tl>1.6&&st.vx<1&&!inp.thr)say(touch?'Hold Gas':'Accelerate',400);
 if(st.fall){st.fall+=dt;if(lead)tl+=dt;else time+=dt;st.x+=Math.cos(st.psi)*st.vx*dt*.6;st.y+=Math.sin(st.psi)*st.vx*dt*.6;if(st.fall<.1)say('Off the mountain',1300);if(st.fall>1.5){const s=st.i*DS;if(lead)place(gridS,0,-2.1);else place(Math.max(startS,s-6),14);cz=null}return}
 acc+=dt;const h=1/240;let c;if(mode=='run')read();while(acc>=h){acc-=h;if(mode=='run'){step(h,inp);if(lead){tl+=h;if(st.s>=startS){lead=false;gOff=tl-runT}}else{time+=h;split()}if(st.s>=FIN){if(TR.loop)lap();else{finish();return}}}else if(mode=='cool'||mode=='end'){time+=h;coast(h)}else{step(h,auto());if(TR.loop){if(st.s>=FIN)unwind()}else if(st.s>FIN-60)place(LINE+20,30)}if(st.fall)break}
 if(mode=='run'&&!lead&&(!trace.length||st.s-trace[trace.length-1][0]>10))trace.push([st.s,st.vx]);
 if(mode=='run'){const e=Math.cos(st.psi-at(hd,st.s));if(e<-.3&&st.vx<12||st.vx<.5&&Math.abs(st.lat)>7&&inp.thr>.5)recover()}}
place(LINE+60,30);$('load').hidden=true;$('menu').hidden=false;requestAnimationFrame(frame);
// test hook: simulates the full climb with the autopilot
addEventListener('pointerdown',()=>{skip()});const skip=()=>{if(mode=='cool'&&coolT>2.5)parked();else if(mode=='end'&&!done&&endT>.4)results()};addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' ')skip()});
window.speedtrack={TR,tb,F,PRE,lapInfo:()=>({lapNo,lastLap:lastLap&&lastLap.goal}),me,ghost,FIN,LEN,LINE,inp,launch:()=>({lead,tl,runT,gridS,startS,gOff,ghost:ghostNow()}),head,cam,S,chunks,Z0,hd,HALF,st,K,vt,auto,sim(drv){const keep={...st},log=[];place(LINE+1,at(K.gv,LINE));let t=0,off=0,falls=0;while(st.s<FIN&&t<1500){step(1/240,drv?drv():auto());t+=1/240;if(Math.abs(st.lat)>HALF)off+=1/240;if(st.fall){falls++;log.push(['queda',st.s]);place(st.s-6,14)}if(!log.n||t-log.n>1){log.n=t;log.push([st.s,st.vx,st.lat,st.ay/G,st.ax/G])}}Object.assign(st,keep);return{t,off,falls,log}},set:(s,v,m)=>{place(s,v);cz=null},state:()=>({mode,time,s:st.s,v:st.vx,lat:st.lat})};
}
main().catch(e=>{$('load').textContent='Could not load the game: '+e.message})
}
