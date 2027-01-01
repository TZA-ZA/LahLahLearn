/* The trim sheet: one picture with sixteen strips (edges, planks, shutters, railings, kerbs ...). Every small part of
   the town takes its look from one of them, so all of them can be drawn in one go. */
import {
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { Pass, U } from '../engine/gl';
import { lean } from '../engine/textures';

export const TRIM = {
  cornice: 0,
  ledge: 1,
  frame: 2,
  planks: 3,
  shutter: 4,
  awning: 5,
  railing: 6,
  gutter: 7,
  kerb: 8,
  warning: 9,
  louvre: 10,
  glassrail: 11,
  tiles: 12,
  post: 13,
  rope: 14,
  hedge: 15,
} as const;
/** metres that one picture of a strip is long */
export const TRIM_LONG = [2, 3, 2, 2.4, 1.6, 2, 1.2, 4, 2, 1.6, 1.2, 2, 1.6, 2, 1, 2] as const;

const FS = /* glsl */ `
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float n2(vec2 p,vec2 r){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  #define H(a) h21(mod(i+a,r)+3.1)
  return mix(mix(H(vec2(0,0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y);}
float fb(vec2 p,vec2 r){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p,r);p*=2.;r*=2.;a*=.5;}return s;}
/* height, colour, roughness, metal, hole */
struct T{float h;vec3 c;float r,m,a;};
T strip(int k,vec2 u){T t=T(.5,vec3(.8),.8,0.,1.);float d=fb(u*vec2(24.,6.),vec2(24.,6.)),g=fb(u*vec2(80.,20.),vec2(80.,20.)),y=u.y;
  if(k==0){t.h=.2+.5*smoothstep(.0,.12,y)*(1.-smoothstep(.26,.3,y)*.5)+.35*smoothstep(.55,.62,y)+.15*sin(sat((y-.3)/.25)*PI);float e=fract(u.x*14.);t.h+=.22*step(.32,y)*step(y,.5)*smoothstep(.1,.16,e)*smoothstep(.9,.84,e);t.c=vec3(.82,.8,.75)*(.8+.3*d);t.c*=1.-.35*smoothstep(.6,.9,d)*smoothstep(1.,.3,y);}
  else if(k==1){t.h=.5+.04*g;t.c=vec3(.56,.55,.53)*(.75+.4*d);float s=fb(vec2(u.x*40.,y*1.5),vec2(40.,2.));t.c*=1.-.45*smoothstep(.45,.7,s)*smoothstep(1.,.2,y);}
  else if(k==2){t.h=.4+.6*smoothstep(0.,.18,y)*smoothstep(1.,.82,y);t.c=vec3(.09,.095,.1);t.r=.38;t.m=.7;}
  else if(k==3){float b=floor(y*6.),f=fract(y*6.);float s=h11(b+4.);float w=fb(vec2(u.x*6.+s*7.,y*60.),vec2(6.,60.));float j=fract(u.x*1.+s);t.h=smoothstep(0.,.06,f)*smoothstep(1.,.94,f)*smoothstep(0.,.004,j)*(.8+.2*w);t.c=mix(vec3(.30,.19,.11),vec3(.5,.36,.23),w)*(.75+.5*s);t.r=.72;}
  else if(k==4){float f=fract(y*14.);t.h=.5+.5*sin(f*PI);t.c=vec3(.62,.64,.66)*(.82+.25*d);t.r=.45;t.m=.35;}
  else if(k==5){float f=step(.5,fract(u.x*8.));t.h=.5+.08*g+.1*sin(u.x*16.*PI);t.c=mix(vec3(.93),vec3(.25),f);t.r=.95;}
  else if(k==6){float f=abs(fract(u.x*9.)-.5);float bar=smoothstep(.14,.10,f),rail=max(smoothstep(.90,.93,y),smoothstep(.09,.06,y)*step(.02,y));t.a=max(bar*step(.02,y),rail);t.h=.5+.5*sqrt(sat(1.-f*f*50.));t.c=vec3(.8);t.r=.45;t.m=.3;}
  else if(k==7){t.h=.5+.5*sin(y*PI);t.c=vec3(.5,.51,.53);t.r=.4;t.m=.6;}
  else if(k==8){float f=fract(u.x*2.);t.h=.6*smoothstep(0.,.02,f)*smoothstep(1.,.98,f)+.1*g+.3*smoothstep(1.,.86,y);t.c=mix(vec3(.05),vec3(.8),step(.5,fract(u.x)))*(.75+.35*d);t.c=mix(t.c,vec3(.4),smoothstep(.55,.75,g)*.7);}
  else if(k==9){t.c=mix(vec3(.02),vec3(.85,.55,.02),step(.5,fract(u.x*4.+y)));t.r=.5;}
  else if(k==10){float f=fract(y*7.);t.h=f;t.c=vec3(.72,.73,.72)*(.85+.2*d);t.r=.5;}
  else if(k==11){t.c=vec3(.6,.75,.75);t.a=.35+.65*max(step(.95,y),step(.985,fract(u.x)));t.r=.08;}
  else if(k==12){vec2 q=vec2(u.x*8.,y*2.),i=floor(q),f=fract(q)-.5;float r=length(f),a=atan(f.y,f.x);float p=.26+.1*cos(a*8.);vec3 c1=vec3(.05,.26,.30),c2=vec3(.85,.72,.42),c3=vec3(.70,.20,.16);t.c=vec3(.86,.84,.78);t.c=mix(t.c,c1,smoothstep(.02,.0,r-p));t.c=mix(t.c,c2,smoothstep(.02,.0,r-.15));t.c=mix(t.c,c3,smoothstep(.02,.0,r-.07));t.c=mix(t.c,c1,step(.62,length(max(abs(f)-.28,0.))+.4)*.0+smoothstep(.40,.42,max(abs(f.x),abs(f.y)))*smoothstep(.46,.44,max(abs(f.x),abs(f.y))));t.h=1.-.8*smoothstep(.46,.49,max(abs(f.x),abs(f.y)));t.r=.25;}
  else if(k==13){t.c=vec3(.62,.64,.65);t.r=.42;t.m=.55;t.h=.5+.03*g;}
  else if(k==14){float s=sin((u.x*16.+y*2.)*PI*2.);t.h=.5+.5*s;t.c=vec3(.62,.5,.34)*(.7+.4*t.h);t.r=.95;}
  else{float a=fb(u*vec2(40.,10.),vec2(40.,10.)),b=fb(u*vec2(90.,22.)+3.,vec2(90.,22.));t.h=a*.6+b*.5;t.c=mix(vec3(.025,.07,.012),vec3(.12,.24,.04),b)*(.6+a);t.r=.8;}
  return t;}
void main(){float row=vUv.y*16.;int k=int(row);vec2 u=vec2(vUv.x,clamp((fract(row)-.04)/.92,0.,1.));T t=strip(k,u);vec2 e=vec2(1./1024.,1./60.);
  float hx=strip(k,vec2(fract(u.x+e.x),u.y)).h-strip(k,vec2(fract(u.x-e.x+1.),u.y)).h,hy=strip(k,vec2(u.x,min(u.y+e.y,1.))).h-strip(k,vec2(u.x,max(u.y-e.y,0.))).h;
  o0=vec4(sqrt(t.c),t.a);o1=vec4(sat(.5-hx*.55),sat(.5-hy*.42),t.r,t.m);}`;

export function makeTrim(r: WebGLRenderer): void {
  const t = new WebGLRenderTarget(1024, 1024, {
    count: 2,
    type: UnsignedByteType,
    format: RGBAFormat,
    depthBuffer: false,
    wrapS: RepeatWrapping,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
    anisotropy: lean.most,
  });
  new Pass(FS, {}, {}, false).run(r, t);
  U.uTrim.value = t.textures[0]!;
  U.uTrimN.value = t.textures[1]!;
}
