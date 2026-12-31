/* How the town looks up close. One drawing rule for everything that people built: streets with lines, walls, roofs, and
   windows with real rooms behind them (interior mapping). All corners carry a number that says what they are made of. */
import { DoubleSide, type RawShaderMaterial, type Texture } from 'three-now';
import { material, type Uniform } from '../engine/gl';
import { SCANS } from '../engine/scans';
import { SCAN } from '../engine/textures';
import { MAT } from './geo';
import { TRIM, TRIM_LONG } from './trim';

interface Front {
  /** metres of one window and one floor */
  bay: number;
  floor: number;
  /** where the window sits in its field: left, right, bottom, top (0 to 1) */
  win: readonly [number, number, number, number];
  deep: number;
  wall: string;
  /** how the window is divided: across and up */
  bars: readonly [number, number];
  frame: readonly [number, number, number];
  /** colour of the glass, and how much it mirrors */
  glass: readonly [number, number, number];
  shine: number;
  /** wooden shutters beside the window, a round top */
  shutters?: boolean;
  /** the share of rooms with light in the evening */
  lit: number;
}
/** the styles of house fronts; the number is their place in this list */
export const FRONTS = {
  glass: {
    bay: 1.5,
    floor: 3.9,
    win: [0.03, 0.97, 0.12, 0.985],
    deep: 0.05,
    wall: 'GRANITE',
    bars: [1, 1],
    frame: [0.1, 0.11, 0.12],
    glass: [0.35, 0.55, 0.68],
    shine: 3.4,
    lit: 0.42,
  },
  bronze: {
    bay: 1.6,
    floor: 3.9,
    win: [0.05, 0.95, 0.16, 0.98],
    deep: 0.12,
    wall: 'PANELS',
    bars: [1, 1],
    frame: [0.16, 0.12, 0.08],
    glass: [0.62, 0.5, 0.34],
    shine: 3,
    lit: 0.38,
  },
  grid: {
    bay: 3.1,
    floor: 3.6,
    win: [0.13, 0.87, 0.15, 0.88],
    deep: 0.42,
    wall: 'CONCRETE',
    bars: [2, 1],
    frame: [0.12, 0.12, 0.13],
    glass: [0.5, 0.6, 0.62],
    shine: 2,
    lit: 0.42,
  },
  flat: {
    bay: 3.4,
    floor: 3.1,
    win: [0.2, 0.8, 0.3, 0.84],
    deep: 0.14,
    wall: 'PLASTER',
    bars: [3, 1],
    frame: [0.75, 0.75, 0.75],
    glass: [0.5, 0.6, 0.6],
    shine: 1.4,
    lit: 0.5,
  },
  terrace: {
    bay: 3.8,
    floor: 3.1,
    win: [0.08, 0.92, 0.03, 0.82],
    deep: 0.16,
    wall: 'PLASTER',
    bars: [4, 1],
    frame: [0.2, 0.21, 0.22],
    glass: [0.5, 0.6, 0.6],
    shine: 1.6,
    lit: 0.5,
  },
  old: {
    bay: 1.9,
    floor: 3.7,
    win: [0.22, 0.78, 0.14, 0.86],
    deep: 0.16,
    wall: 'PLASTER',
    bars: [2, 3],
    frame: [0.8, 0.78, 0.72],
    glass: [0.45, 0.5, 0.48],
    shine: 1,
    shutters: true,
    lit: 0.4,
  },
  home: {
    bay: 3.2,
    floor: 3.1,
    win: [0.22, 0.78, 0.3, 0.8],
    deep: 0.12,
    wall: 'PLASTER',
    bars: [2, 1],
    frame: [0.85, 0.85, 0.84],
    glass: [0.5, 0.58, 0.6],
    shine: 1.2,
    lit: 0.55,
  },
  brick: {
    bay: 2.7,
    floor: 3.6,
    win: [0.2, 0.8, 0.2, 0.84],
    deep: 0.18,
    wall: 'BRICK',
    bars: [2, 2],
    frame: [0.09, 0.1, 0.1],
    glass: [0.5, 0.58, 0.58],
    shine: 1.4,
    lit: 0.45,
  },
  shop: {
    bay: 3.6,
    floor: 4,
    win: [0.03, 0.97, 0.05, 0.86],
    deep: 0.1,
    wall: 'GRANITE',
    bars: [2, 1],
    frame: [0.12, 0.12, 0.13],
    glass: [0.8, 0.85, 0.85],
    shine: 1.2,
    lit: 0.95,
  },
  ribbon: {
    bay: 3,
    floor: 3.7,
    win: [-0.01, 1.01, 0.36, 0.88],
    deep: 0.2,
    wall: 'PANELS',
    bars: [2, 1],
    frame: [0.13, 0.14, 0.15],
    glass: [0.42, 0.55, 0.6],
    shine: 2.6,
    lit: 0.4,
  },
  class: {
    bay: 3,
    floor: 3.6,
    win: [0.06, 0.94, 0.32, 0.86],
    deep: 0.16,
    wall: 'PLASTER',
    bars: [4, 2],
    frame: [0.88, 0.88, 0.86],
    glass: [0.6, 0.66, 0.66],
    shine: 1,
    lit: 0.25,
  },
  shed: {
    bay: 6,
    floor: 6.5,
    win: [0.2, 0.8, 0.72, 0.86],
    deep: 0.08,
    wall: 'SHEET',
    bars: [4, 1],
    frame: [0.3, 0.3, 0.3],
    glass: [0.5, 0.55, 0.55],
    shine: 0.8,
    lit: 0.3,
  },
  hall: {
    bay: 2.8,
    floor: 4.6,
    win: [0.02, 0.98, 0.01, 0.99],
    deep: 0.06,
    wall: 'PANELS',
    bars: [1, 2],
    frame: [0.7, 0.71, 0.72],
    glass: [0.7, 0.82, 0.86],
    shine: 2.4,
    lit: 0.95,
  },
  blank: {
    bay: 3,
    floor: 3.2,
    win: [2, 2.1, 2, 2.1],
    deep: 0.05,
    wall: 'PLASTER',
    bars: [1, 1],
    frame: [0, 0, 0],
    glass: [1, 1, 1],
    shine: 0,
    lit: 0,
  },
} as const satisfies Record<string, Front>;
export type FrontName = keyof typeof FRONTS;
export const FRONT_NAMES = Object.keys(FRONTS) as FrontName[];
export const frontNo = (n: FrontName): number => FRONT_NAMES.indexOf(n);

const list = FRONT_NAMES.map(n => FRONTS[n] as Front),
  row = (f: (x: Front) => readonly number[]): Uniform => ({ value: new Float32Array(list.flatMap(x => [...f(x)])) }),
  /** The numbers of the house fronts. They come from outside, because a table inside a shader is copied for every dot. */
  TABLE: Record<string, Uniform> = {
    uBay: row(f => [f.bay, f.floor]),
    uWin: row(f => f.win),
    uFra: row(f => [...f.frame, f.deep]),
    uGla: row(f => [...f.glass, f.shine]),
    uBar: row(f => [...f.bars, f.shutters ? 1 : 0, f.lit]),
    uWal: { value: new Int32Array(list.map(f => SCAN[f.wall.toLowerCase() as keyof typeof SCAN])) },
    uLong: { value: new Float32Array(TRIM_LONG) },
  };

const VS = /* glsl */ `
in vec4 aPos,aNor,aCol; in vec2 aUv;
#ifdef INST
in vec4 iAt,iIs,iCol;
#endif
out vec3 vP,vN; out vec2 vU; out vec4 vC; out float vAo; flat out int vM; flat out float vSeed;
void main(){
  vec3 p=aPos.xyz*.01,n=aNor.xyz;vC=vec4(aCol.rgb*aCol.rgb,aCol.a);vM=int(aPos.w+.5);vU=aUv*.01;vAo=aNor.w;vSeed=0.;
  #ifdef INST
  float s=sin(iAt.w),c=cos(iAt.w);p*=iIs.xyz;p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iAt.xyz;n=normalize(n/iIs.xyz);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vC.rgb*=iCol.rgb;vSeed=iIs.w;
  #endif
  vP=(modelMatrix*vec4(p,1.)).xyz;vN=mat3(modelMatrix)*n;place(vP,vP);
}`;

const FS = /* glsl */ `
in vec3 vP,vN; in vec2 vU; in vec4 vC; in float vAo; flat in int vM; flat in float vSeed;
uniform sampler2D uTrim,uTrimN,uSigns,uRooms; uniform float uDeep;
${SCANS}
uniform vec2 uBay[${list.length}];uniform vec4 uWin[${list.length}],uFra[${list.length}],uGla[${list.length}],uBar[${list.length}];uniform int uWal[${list.length}];uniform float uLong[16];
#define BAY uBay
#define WIN uWin
#define FRA uFra
#define GLA uGla
#define BAR uBar
#define WAL uWal
#define LONG uLong
float box(vec2 p,vec4 r,vec2 w){vec2 a=smoothstep(r.xz-w,r.xz+w,p),b=smoothstep(r.yw+w,r.yw-w,p);return a.x*a.y*b.x*b.y;}
vec3 T,B,N;
/* a room behind the glass: three walls, a floor, a ceiling and things that stand in it */
vec3 room(vec2 cell,vec2 at,vec3 d,vec2 bay,float seed,float share,float dot1){
  float h=h21(cell+seed*37.),far=3.2+h*2.;vec3 p=vec3(at*bay,0.),size=vec3(bay,far),t=(mix(-p,size-p,step(0.,d)))/(d+sign(d)*1e-5);
  float m=min(t.x,min(t.y,t.z));vec3 q=p+d*m;vec3 tone=mix(vec3(.62,.58,.5),vec3(.5,.56,.6),step(.5,fract(h*7.)));vec3 c=tone;
  if(m==t.y)c=d.y>0.?vec3(.8):vec3(.32,.25,.19);
  else if(m==t.z){vec2 w=q.xy/bay;c*=.92+.12*step(.5,fract(w.x*2.));float a=h21(cell+3.);if(a>.45)c=mix(c,vec3(h11(a*9.),h11(a*17.),h11(a*31.))*.6+.1,box(w,vec4(.3,.62,.42,.72),vec2(.01)));}
  /* photographed furniture near the back: shelves in a shop, a sofa or a table in a home */
  float k=(far*.62-p.z)/max(d.z,1e-3);vec3 e=p+d*k;if(k<m&&e.y>0.&&e.y<2.75){float u=(e.x-bay.x*.5)/3.+.5,n=floor(h*3.99)+(share>.9?0.:4.);
    if(u>.004&&u<.996){vec4 g=textureLod(uRooms,vec2((mod(n,4.)+u)*.25,(floor(n*.25)+min(e.y/2.75,.99))*.5),clamp(log2(dot1*256.),0.,5.));if(g.a>.45){c=g.rgb*g.rgb*1.25/max(g.a*g.a,.2);q.z=e.z;}}}
  float day=(1.-.75*q.z/far)*.5,on=step(fract(h*13.7+seed),share)*uNight;
  vec3 warm=mix(vec3(1.,.72,.42),vec3(.85,.92,1.),step(.72,fract(h*5.3)));
  vec3 L=around(vec3(-d.x,.3,0.)+N)*.24*day+warm*(on*(.8+.7*h)+step(.9,share)*.55*(1.-uNight))*(1.-.3*q.z/far);
  float cu=fract(h*3.1);if(cu>.68){float x=at.x;float open=.12+.3*fract(h*9.);if(min(x,1.-x)<open)c=vec3(.75,.72,.66)*(.75+.25*sin(at.x*90.)),L*=1.15;}
  return c*L;
}
void front(int st,vec3 tint,float seed,float far,inout Surf s){
  vec2 bay=BAY[st],uv=vU,w=max(fwidth(uv),1e-4),cell=floor(uv),f=uv-cell;vec4 r=WIN[st],bar=BAR[st];float rec=FRA[st].w,blur=sat(max(w.x,w.y)*1.7-.35);
  vec3 v=normalize(vP-uEye),d=vec3(dot(v,T),v.y,max(-dot(v,N),.04));
  /* the wall */
  vec2 m=uv*bay;Leaf l=scan(WAL[st],m,dFdx(m),dFdy(m));vec3 wc=l.c*tint*(WAL[st]==PLASTER?1.6:1.);
  float dirt=texture(uNoise,vec2(m.x*.33,m.y*.02)).g*texture(uNoise,m*.04).r;wc*=mix(1.,.72,smoothstep(.25,.55,dirt)*.4);
  wc*=mix(.8,1.,smoothstep(0.,.05,f.y))*mix(.9,1.,smoothstep(1.,.97,f.y));
  s.color=wc;s.rough=l.r;s.n=normalize(N+T*l.n.x*.8+B*l.n.y*.8);s.ao=vAo*mix(.75,1.,l.h);
  float win=box(f,r,w*.7);
  if(bar.z>.5){vec2 q=(f-vec2(.5,r.w-.17))/vec2(r.y-.5,.17);if(q.y>0.)win*=smoothstep(1.05,.95,length(q));
    /* shutters, open */
    float sh=max(box(f,vec4(r.x-.17,r.x-.015,r.z,r.w-.1),w),box(f,vec4(r.y+.015,r.y+.17,r.z,r.w-.1),w));float y=fract(f.y*34.);vec3 sc=mix(vec3(.05,.16,.15),vec3(.25,.12,.05),step(.5,fract(seed*7.3)));s.color=mix(s.color,sc*(.6+.5*y),sh*(1.-blur));}
  if(win>.001){
    vec2 a=f+d.xy/d.z*rec/bay;vec2 e=min(w,.02)*.7+.002;float in2=box(a,r,e);vec3 gl=GLA[st].rgb;
    vec2 u=(a-r.xz)/(r.yw-r.xz);vec2 sz=(r.yw-r.xz)*bay;vec2 k=abs(fract(u*bar.xy+.5)-.5)/bar.xy*sz;float fr=1.-smoothstep(.022,.03+w.x*bay.x*.5,min(k.x,k.y));
    float lod=1.-blur;
    vec3 inner=room(cell,sat(u),d,bay,seed,bar.w,max(w.x*bay.x/3.,w.y*bay.y/2.75));
    Surf q=s;
    if(in2<.5&&lod>.5){/* the side of the hole in the wall */vec2 o=step(a,r.xz)-step(r.yw,a);q.color=wc*.85;q.n=normalize(T*o.x+B*o.y+N*.15);q.ao*=.6;}
    else{q.color=vec3(.012,.016,.018)*gl;q.n=N;q.rough=.05;q.coat=GLA[st].w;q.metal=0.;q.glow=inner*gl;q.ao=mix(.8,1.,vAo);
      /* no pane is perfectly flat */vec2 j=texture(uNoise,cell*.37+uv*.021).rg-.5;q.n=normalize(N+(T*j.x+B*j.y)*.035);
      q.color=mix(q.color,FRA[st].rgb,fr);q.coat*=1.-fr;q.glow*=1.-fr;q.rough=mix(q.rough,.45,fr);}
    s.color=mix(s.color,q.color,win);s.n=normalize(mix(s.n,q.n,win));s.rough=mix(s.rough,q.rough,win);s.coat=q.coat*win;s.glow=q.glow*win;s.ao=mix(s.ao,q.ao,win);
  }
  if(blur>0.){/* from far away only the mean of wall and glass is left */float part=sat((min(r.y,1.)-max(r.x,0.))*(min(r.w,1.)-max(r.z,0.)));if(r.x>1.)part=0.;vec3 mean=mix(wc,vec3(.03,.04,.045)*GLA[st].rgb,part);
    s.color=mix(s.color,mean,blur);s.coat=mix(s.coat,GLA[st].w*part,blur);s.rough=mix(s.rough,.3,blur);s.glow=mix(s.glow,vec3(1.,.8,.55)*uNight*bar.w*part*1.1*step(h21(floor(uv*.5)+seed),.7)+around(N)*.012*part,blur);}
}
void wetten(inout Surf s,vec3 p,float flatness,float h){
  if(uWet<.01||N.y<.7)return;float k=texture(uNoise,p.xz*.021).r*.7+texture(uNoise,p.xz*.09).g*.3;
  float pud=smoothstep(.56-.1*uWet,.62,k+(.5-h)*.25)*flatness*uWet;s.color*=mix(1.,.5,uWet*.8);s.rough=mix(mix(s.rough,.36,uWet*.75),.035,pud);s.n=normalize(mix(s.n,N,pud));
  if(uRain>.05&&pud>.2){vec2 q=p.xz*3.1,i=floor(q),f=fract(q)-.5;float t=fract(uTime*1.3+h21(i)),d=length(f);s.n=normalize(s.n+vec3(f.x,0.,f.y)/max(d,.01)*sin((d-t*.45)*44.)*smoothstep(.07,0.,abs(d-t*.45))*(1.-t)*.22*uRain);}
  s.mirror=mix(.12*uWet,.95,pud);s.ao=mix(s.ao,1.,pud);
}
void main(){
  #ifdef CLIP
  if(vP.y<uClip-.05)discard;
  #endif
  N=normalize(vN);if(!gl_FrontFacing)N=-N;T=abs(N.y)<.999?normalize(vec3(N.z,0.,-N.x)):vec3(1.,0.,0.);B=cross(N,T);
  float far=distance(vP,uEye);Surf s=surf();s.n=N;s.ao=vAo;vec2 uv=vU;vec2 gx=dFdx(uv),gy=dFdy(uv);vec3 c=vC.rgb;
  /* Three small drawing rules instead of one large one: a graphics chip keeps room for the largest part of a rule in every
     dot, also where that part is never used. Without GROUND, FRONTS or REST all of them are in. */
  #if !defined(FRONTS)&&!defined(REST)
  if(vM<20){
    float sh=1.;if(uDeep>0.&&far<13.&&IS[vM].z>.005){vec3 v=normalize(uEye-vP);vec3 q=vec3(dot(v,T),dot(v,B),dot(v,N));float soft=smoothstep(9.,13.,far);uv=mix(deeper(vM,uv,q,uDeep,gx,gy,sh),uv,soft);sh=mix(sh,1.,soft);}
    Leaf l=scan(vM,uv,gx,gy);float big=texture(uNoise,vP.xz*.007+vP.y*.013).r;
    s.color=l.c*c*(vM==PLASTER?1.6:1.)*mix(.82,1.18,big);s.rough=l.r;s.n=normalize(N+T*l.n.x+B*l.n.y);s.ao*=mix(.62,1.,l.h)*sh;wetten(s,vP,vM==PAVING||vM==ASPHALT||vM==COBBLE||vM==GRANITE||vM==CONCRETE?.8:.15,l.h);
    if(vM==GRANITE&&N.y>.7&&s.mirror<.2)s.mirror=.2;
  }else if(vM==20||vM==21){
    /* streets: u is the distance from the middle, v runs along; the colour tells the kind of street */
    vec2 m=vP.xz;Leaf l=scan(ASPHALT,m,dFdx(m),dFdy(m));float g=texture(uNoise,m*.013).r,q=texture(uNoise,m*.11).g;
    vec3 a=l.c*mix(.75,1.25,g);float hw=vC.r*20.,kind=vC.g;vec2 w=vec2(fwidth(uv.x),fwidth(uv.y))+.006;float x=abs(uv.x);
    float patchy=smoothstep(.62,.66,texture(uNoise,floor(m*.05)*.173+m*.004).r);a*=mix(1.,.72,patchy);
    float line=0.,yel=0.;
    #define BAND(c,h) (smoothstep(h+w.x,h-w.x*.2,abs(x-(c)))*min(1.,h/w.x*1.2))
    if(vM==21){line=smoothstep(.27+w.x,.27-w.x,abs(fract(uv.x*.92)-.5)*1.08)*step(x,hw-.5);}
    else if(kind<.2){line=BAND(0.,.06)*smoothstep(w.y,-w.y,abs(mod(uv.y,7.5)-1.5)-1.5);yel=BAND(hw-.42,.05)+BAND(hw-.64,.05);}
    else if(kind<.6){line=BAND(.14,.06)+BAND(hw*.5,.06)*smoothstep(w.y,-w.y,abs(mod(uv.y,9.)-2.)-2.);yel=BAND(hw-.42,.05)+BAND(hw-.64,.05);}
    else if(kind<.9){line=BAND(0.,.06)*smoothstep(w.y,-w.y,abs(mod(uv.y,7.5)-1.5)-1.5)+BAND(hw-.35,.07);}
    else{/* the runway */line=BAND(0.,.25)*smoothstep(w.y,-w.y,abs(mod(uv.y,50.)-15.)-15.)+BAND(hw-1.,.4);}
    float worn=smoothstep(.2,.55,l.h*.5+q*.6);line*=worn;yel*=worn;
    /* wheels polish and darken two tracks in every lane */
    float lane=kind>=.2&&kind<.6?hw*.25:hw*.5,tr=abs(abs(mod(x,lane*2.)-lane)-.85);a*=mix(.84,1.,smoothstep(.1,.6,tr));
    s.color=mix(a,vec3(.72),sat(line));s.color=mix(s.color,vec3(.72,.46,.05),sat(yel));s.rough=mix(l.r,.62,sat(line+yel));s.n=normalize(N+(T*l.n.x+B*l.n.y)*(1.-.6*sat(line+yel)));s.ao*=mix(.8,1.,l.h);wetten(s,vP,1.,l.h);
  }
  #ifndef GROUND
  else
  #endif
  #endif
  #if !defined(GROUND)&&!defined(FRONTS)
  if(vM>=48){
    int k=vM-48;vec2 q=vec2(uv.x/LONG[k],(float(k)+.04+.92*clamp(uv.y,.004,.996))/16.),dx=vec2(gx.x/LONG[k],gx.y/17.4)*uFine,dy=vec2(gy.x/LONG[k],gy.y/17.4)*uFine;
    vec4 a=textureGrad(uTrim,q,dx,dy),b=textureGrad(uTrimN,q,dx,dy);
    #ifdef HOLES
    if(a.a<(k==11||far>16.?ign(gl_FragCoord.xy+fract(uTime)*17.):.5))discard;
    #endif
    s.color=a.rgb*a.rgb*c;s.rough=b.z;s.metal=b.w;s.n=normalize(N+T*(b.x*2.-1.)*1.1+B*(b.y*2.-1.)*1.1);if(k==15)s.leaf=.5;wetten(s,vP,.2,.5);
  }else if(vM==44){
    /* boards of oak, every one cut from another part of the wood */
    const float w=.136,l=1.22;vec2 fw=vec2(fwidth(uv.x),fwidth(uv.y));float r=floor(uv.y/w),x=uv.x+h11(r+3.)*l,b=floor(x/l),h=h21(vec2(r,b)+7.),fy=fract(uv.y/w),fx=fract(x/l);
    vec2 q=vec2(uv.x/3.1+h*7.,(3.04+.92*(floor(h*6.)+.16+.68*fy)/6.)/16.);vec4 a=textureGrad(uTrim,q,vec2(gx.x/3.1,gx.y*.29)*uFine,vec2(gy.x/3.1,gy.y*.29)*uFine),k=textureGrad(uTrimN,q,vec2(gx.x/3.1,gx.y*.29)*uFine,vec2(gy.x/3.1,gy.y*.29)*uFine);
    float gap=max(smoothstep(.0016+fw.y,.0,min(fy,1.-fy)*w)*min(1.,.003/fw.y),smoothstep(.0016+fw.x,.0,min(fx,1.-fx)*l)*min(1.,.003/fw.x));
    float g=lum(a.rgb);s.color=mix(vec3(.24,.125,.055),vec3(.62,.41,.22),sat(g*1.25))*(.82+.36*h)*c*(1.-gap*.75);s.rough=.34+.12*h;s.coat=.22*(1.-gap);s.n=normalize(N+T*(k.x*2.-1.)*.25+B*(k.y*2.-1.)*.25);s.ao*=1.-gap*.5;
  }else if(vM==45||vM==46){
    float w=vM==45?.6:.15;vec2 q=uv/w,i=floor(q),f=(q-i)*w,e=min(f,w-f),fw=vec2(fwidth(uv.x),fwidth(uv.y));float h=h21(i+3.),j=vM==45?.0022:.0016;
    vec2 g2=smoothstep(j+fw,vec2(j*.4),e)*min(vec2(1.),j*2./fw);float gap=max(g2.x,g2.y);
    float n=texture(uNoise,uv*(vM==45?.6:.2)+h*.7).r,m=texture(uNoise,uv*2.3+h).g;s.color=c*(vM==45?.84+.22*n+.06*m:.94+.08*h);s.color=mix(s.color,c*vec3(.5,.49,.47),gap);
    /* no tile lies perfectly flat */vec2 t=(h22(i+9.)-.5)*(vM==45?.006:.02);s.n=normalize(N+(T*t.x+B*t.y)*(1.-gap));s.rough=mix(vM==45?.16:.1,.8,gap);s.coat=.6*(1.-gap);s.ao*=1.-gap*.35;
  }else if(vM==47){float n=texture(uNoise,uv*.31+vP.y*.05).r;vec2 e=texture(uNoise,uv*5.3).ga-.5;float k=smoothstep(6.,1.5,far);s.color=c*(.95+.09*n);s.rough=.82;s.n=normalize(N+(T*e.x+B*e.y)*.012*k);
  }
  else if(vM==22){s.color=vec3(.02);s.rough=.04;s.coat=2.;s.glow=around(N)*.02*c;}
  else if(vM==23){s.color=c;s.rough=.38;s.coat=.25;}
  else if(vM==24){s.color=c;s.metal=.85;s.rough=.42;}
  else if(vM==25){s.color=c*.5;s.glow=c*mix(.15,9.,uNight)*vC.a;}
  else if(vM==26){vec4 a=textureGrad(uSigns,uv*.01,gx*.01*uFine,gy*.01*uFine);s.color=a.rgb*c;s.rough=.45;s.coat=.4;s.glow=a.rgb*c*uNight*.85*vC.a;}
  else if(vM==27){s.color=c;s.rough=.92;s.leaf=.25;}
  else if(vM==29){s.color=vec3(.75);s.metal=1.;s.rough=.12;}
  else if(vM<30){s.color=c;s.rough=.85;s.leaf=.8;}
  #ifndef REST
  else
  #endif
  #endif
  #if !defined(GROUND)&&!defined(REST)
  front(vM-30,c,vC.a,far,s);
  #endif
  float shade=sunOn(vP,N,ign(gl_FragCoord.xy)*6.28,s.leaf);
  vec4 col=lit(s,vP,shade);col.rgb=through(col.rgb,vP);give(col,s);
}`;
const SHADE = /* glsl */ `
in vec2 vU; flat in int vM; uniform sampler2D uTrim; uniform float uLong[16];
#define LONG uLong
void main(){
  #ifdef HOLES
  if(vM>=48){int k=vM-48;if(texture(uTrim,vec2(vU.x/LONG[k],(float(k)+.04+.92*clamp(vU.y,.004,.996))/16.)).a<.5)discard;}
  #endif
  o0=vec4(1.);}`;

/** which of the three drawing rules a surface belongs to: 0 ground, roofs and walls; 1 house fronts; 2 all small parts */
export const ruleOf = (mat: number): 0 | 1 | 2 => (mat < 22 ? 0 : mat >= MAT.front && mat < MAT.parquet ? 1 : 2);
/** a material for every rule, and one for shadows */
export interface Split {
  main: RawShaderMaterial[];
  shade: RawShaderMaterial;
}
export interface Look {
  main: RawShaderMaterial;
  shade: RawShaderMaterial;
}
/** surfaces with holes to look through: railings, and the glass of balconies */
export const HOLES: ReadonlySet<number> = new Set([MAT.trim + TRIM.railing, MAT.trim + TRIM.glassrail]);

/** A graphics chip that works in tiles skips everything that is hidden behind something else, but only when no drawing
    can have holes. So walls and streets get a material without holes, and the few railings one of their own. */
export function townLook(
  signs: Texture,
  /** pictures of furnished rooms; they are taken later, when the furniture is there */
  rooms: Uniform<Texture | null>,
  steps: number,
): { fixed: Split; holes: Look; many: Look; manyHoles: Look; mirror: RawShaderMaterial } {
  const own: Record<string, Uniform> = { ...TABLE, uSigns: { value: signs }, uRooms: rooms, uDeep: { value: steps } },
    make = (...is: string[]): Look => {
      const main = material(VS, FS, own),
        shade = material(VS, SHADE, own, { side: DoubleSide });
      main.side = DoubleSide;
      main.defines = { DEEP: steps, ...Object.fromEntries(is.map(d => [d, 1])) };
      shade.defines = main.defines;
      return { main, shade };
    };
  return {
    fixed: { main: ['GROUND', 'FRONTS', 'REST'].map(k => make(k).main), shade: make().shade },
    holes: make('HOLES'),
    many: make('INST'),
    manyHoles: make('INST', 'HOLES'),
    mirror: make('CLIP', 'HOLES').main,
  };
}
