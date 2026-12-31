/* How one picture is made: shadows, the mirror of the sea, the solid world, the sky, then water, smoke and glass, and at
   the end everything a camera does (soft corners, reflections on wet streets, light shafts, glow, motion blur, film
   colours). */
import {
  AlwaysDepth,
  type Camera,
  DepthTexture,
  FloatType,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  NearestFilter,
  type PerspectiveCamera,
  RGBAFormat,
  RGFormat,
  type Scene,
  type Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  type WebGLCubeRenderTarget,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { Clouds } from '../sky/clouds';
import { Pass, U, type Uniform } from './gl';
import type { Quality } from './quality';
import { Shadows } from './shadows';
import { makeGrades } from './textures';

const NEXT = `vec3 posAt(vec2 uv,float d){vec4 p=uInvVP*vec4(vec3(uv,d)*2.-1.,1.);return p.xyz/p.w;}\n`;

const SKY = /* glsl */ `
uniform sampler2D uClouds; uniform float uCloudsOn,uFlat; uniform mat4 uInv; uniform vec3 uMoon;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void main(){
  vec4 f=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(f.xyz/f.w-uEye),c=skyAt(d);
  /* stars turn with the night */
  if(uNight>.05&&d.y>0.){float a=uTime*.002;vec3 s=vec3(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a),d.z)*190.;vec3 i=floor(s);vec3 h=h33(i);float r=length(fract(s)-.2-.6*h.yzx);
    float on=step(.986,h.x);c+=on*exp(-r*r*46.)*(.25+.75*fract(h.y*7.))*(.75+.25*sin(uTime*2.+h.z*40.))*mix(vec3(1.,.85,.7),vec3(.75,.86,1.),h.z)*uNight*smoothstep(0.,.25,d.y)*.35;
    c+=vec3(.0075,.0112,.0235)*uNight*(1.15-.45*d.y);
    float m=dot(d,uMoon);c+=vec3(.9,.93,1.)*uNight*(smoothstep(.99965,.9998,m)*.9*(.82+.18*texture(uNoise,d.xz*9.).r)+pow(sat(m),900.)*.05+pow(sat(m),60.)*.004);}
  float s=dot(d,uSun);
  if(uNight<.95)c+=uSunE*(smoothstep(.99994,.99998,s)*38.+pow(sat(s),2600.)*.55)*smoothstep(-.01,.02,d.y);
  if(uCloudsOn>.5){vec4 k=texture(uClouds,vUv);c=c*k.a+k.rgb;}
  else if(uFlat>.5&&d.y>.02){vec2 p=uEye.xz+d.xz/d.y*1200.;float k=cover(p)*smoothstep(.02,.16,d.y);float e=cover(p+uSun.xz*140.);c=mix(c,uSunE*(.16+.2*sat(1.1-e))+around(vec3(0.,1.,0.))/PI*.7,k*.85);}
  if(d.y<.0)c=mix(c,skyAt(normalize(vec3(d.x,.012,d.z))),smoothstep(-.06,0.,d.y));
  o0=vec4(c,0.);o1=vec4(oct(-d),1.,0.);
  vec4 a=uVP*vec4(uEye+d*9e3,1.),b=uPrevVP*vec4(uEye+d*9e3,1.);o2=vec4((a.xy/a.w-b.xy/b.w)*.5,0.,1.);
}`;

const COPY = /* glsl */ `
uniform sampler2D uA,uB,uC,uDepth; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);o0=texelFetch(uA,p,0);o1=texelFetch(uB,p,0);o2=texelFetch(uC,p,0);gl_FragDepth=texelFetch(uDepth,p,0).r;}`;

/* how bright the picture is, the middle counts more: an eye that gets used to shade and sun */
const METER = /* glsl */ `
uniform sampler2D uCol; out vec4 o;
void main(){float s=0.,n=0.;for(int j=0;j<9;j++)for(int i=0;i<12;i++){vec2 p=(vec2(i,j)+.5)/vec2(12.,9.);float w=1.4-length(p-vec2(.5,.42))*1.5;s+=w*log2(clamp(lum(textureLod(uCol,p,0.).rgb),1e-4,60.));n+=w;}
o=vec4(clamp((s/n+14.)/20.,0.,1.),0.,0.,1.);}`;

const AO = /* glsl */ `
uniform sampler2D uDepth,uInfo; uniform float uFrame; out vec4 o;
${NEXT}
void main(){
  float d=textureLod(uDepth,vUv,0.).r;if(d>=1.){o=vec4(1.);return;}
  vec3 p=posAt(vUv,d),n=deoct(textureLod(uInfo,vUv,0.).xy);float z=length(p-uEye);
  float R=mix(.9,2.6,sat(z/60.)),px=clamp(R/z*.62,.004,.16),s=0.;
  /* sixteen different turns in every field of four by four dots: the step that enlarges the picture takes their mean */
  ivec2 g=ivec2(gl_FragCoord.xy)&3;float a=(float(((g.x^g.y)&1)*8+(g.y&1)*4+(((g.x^g.y)>>1)&1)*2+((g.y>>1)&1))/16.+fract(uFrame*.618034)*.0625)*6.2831;
  p+=n*z*.0015;vec2 asp=vec2(uSize.y/uSize.x,1.);
  for(int i=0;i<9;i++){float r=(float(i)+.6)/9.;a+=2.39996;vec2 q=vUv+vec2(cos(a),sin(a))*asp*px*r;
    float e=textureLod(uDepth,q,0.).r;vec3 v=posAt(q,e)-p;float l=dot(v,v);s+=max(dot(v,n)-.012*z*.05,0.)/(l+.03)*smoothstep(R*R,0.,l)*sqrt(l+.02);}
  /* in a room the light comes from everywhere, so corners stay lighter */o=vec4(pow(sat(1.-s*(uHome.z>1.5?.2:.34)),1.35),0.,0.,1.);
}`;

const SSR = /* glsl */ `
uniform sampler2D uCol,uDepth,uInfo; uniform float uFrame; out vec4 o;
${NEXT}
void main(){
  vec4 inf=textureLod(uInfo,vUv,0.);float d=textureLod(uDepth,vUv,0.).r;o=vec4(0.);
  if(inf.w<.02||d>=1.)return;
  vec3 p=posAt(vUv,d),n=deoct(inf.xy),v=normalize(p-uEye);float rough=inf.z,j=ign(gl_FragCoord.xy+fract(uFrame*.1)*53.);
  vec2 h=h22(gl_FragCoord.xy+uFrame*7.)-.5;n=normalize(n+vec3(h.x,0.,h.y)*rough*.16);
  vec3 r=reflect(v,n);float nv=sat(-dot(v,n));
  vec3 back=envAt(r,rough,1.);
  float z=length(p-uEye),len=min(60.,12.+z*.8);vec3 a=p+n*(.02+z*.002);
  float hit=0.;vec2 at=vec2(0.);float t=0.,last=0.;
  for(int i=0;i<22;i++){float k=(float(i)+j)/22.;t=k*k*len+.05;vec4 q=uVP*vec4(a+r*t,1.);if(q.w<=0.)break;vec3 s=q.xyz/q.w*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)break;
    float e=textureLod(uDepth,s.xy,0.).r;if(e<s.z&&e<1.){float gap=distance(posAt(s.xy,e),uEye)-distance(a+r*t,uEye);
      if(gap>-(1.+(t-last)*1.6)){float lo=last,hi=t;for(int b=0;b<5;b++){float m=(lo+hi)*.5;vec4 w=uVP*vec4(a+r*m,1.);vec3 y=w.xyz/w.w*.5+.5;if(textureLod(uDepth,y.xy,0.).r<y.z){hi=m;at=y.xy;}else lo=m;}
        if(at==vec2(0.))at=s.xy;vec2 e2=smoothstep(vec2(0.),vec2(.12),at)*smoothstep(vec2(0.),vec2(.12),1.-at);hit=e2.x*e2.y*(1.-smoothstep(.75,1.,k));break;}}
    last=t;}
  vec3 c=back;if(hit>0.)c=mix(back,min(textureLod(uCol,at,0.).rgb,vec3(12.)),hit);
  vec2 ab=dfg(nv,rough);float f0=mix(.03,.9,inf.w*inf.w);
  o=vec4(c*(f0*ab.x+ab.y)*sat(inf.w*2.2),1.);
}`;

const VOLUME = /* glsl */ `
uniform sampler2D uDepth; uniform sampler3D uVol; uniform float uFrame,uSteps,uMist; uniform vec4 uPuff[6],uPuffIs[6]; out vec4 o;
${NEXT}
float n3(vec3 p){return textureLod(uVol,p,0.).b;}
float hg(float c,float g){float a=1.+g*g-2.*g*c;return (1.-g*g)/(4.*PI*a*sqrt(a));}
void main(){
  float d=textureLod(uDepth,vUv,0.).r;vec3 e=posAt(vUv,min(d,.99999)),v=e-uEye;float far=length(v);v/=far;
  float j=ign(gl_FragCoord.xy+fract(uFrame*.1)*61.),T=1.;vec3 L=vec3(0.),amb=around(vec3(0.,1.,0.))/PI;
  float c=dot(v,uSun),ph=mix(hg(c,.76),.08,.35);
  /* mist over the water and the shafts of light in it */
  if(uMist>.001){float len=min(far,420.),n=uSteps,was=0.;
    for(float i=0.;i<n;i++){float k=(i+j)/n,t=len*k*k,dt=max(t-was,.01);was=t;vec3 p=uEye+v*t;if(p.y>120.)continue;
      float s=uMist*exp(-max(p.y-1.,0.)/16.)*(.35+1.3*smoothstep(.35,.75,n3(vec3(p.x+uTime*1.6,p.y*2.2,p.z+uTime*.7)/170.)));
      if(s<1e-5)continue;float a=1.-exp(-s*dt);L+=T*a*(uSunE*ph*shadowAt(p,vec3(0.),j*6.28)*1.5+amb*.85);T*=1.-a;}}
  /* smoke and steam: xyz = foot, w = height; what = width, strength, how dark, lean */
  for(int k=0;k<6;k++){vec4 P=uPuff[k],Q=uPuffIs[k];if(P.w<=0.)continue;
    vec3 lo=P.xyz-vec3(P.w*.75,0.,P.w*.75),hi=P.xyz+vec3(P.w*.75,P.w,P.w*.75),iv=1./v,a=(lo-uEye)*iv,b=(hi-uEye)*iv,mn=min(a,b),mx=max(a,b);
    float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),min(mx.z,far));if(t1<=t0||t0>900.)continue;
    float n=14.,dt=(t1-t0)/n,t=t0+dt*j;
    for(float i=0.;i<n;i++,t+=dt){vec3 p=uEye+v*t,q=p-P.xyz;float h=q.y/P.w;if(h<0.||h>1.)continue;
      vec2 bend=uWind.xy*h*h*P.w*Q.w;float w=Q.x*(.35+2.6*h),r=length(q.xz-bend)/w;if(r>1.25)continue;
      vec3 m=vec3(q.x-bend.x,q.y-uTime*(1.1+P.w*.035),q.z-bend.y)/max(P.w*.55,3.);
      float s=(1.-smoothstep(.2,1.,r+(n3(m)-.45)*1.5+(n3(m*2.7+.3)-.5)*.6))*Q.y*smoothstep(0.,.05,h)*pow(1.-h,1.4);
      if(s<.002)continue;float a=1.-exp(-s*dt);float sh=shadowAt(p+uSun*w*.5,vec3(0.),j*6.28);
      L+=T*a*(uSunE*(ph*.8+.1)*sh+amb+vec3(1.,.7,.4)*uNight*.12)*(1.-Q.z*.8);T*=1.-a;}}
  o=vec4(L,T);
}`;

const RAYS = /* glsl */ `
uniform sampler2D uCol,uDepth; uniform vec3 uSunAt; out vec4 o;
void main(){vec2 d=(uSunAt.xy-vUv);float n=26.,j=ign(gl_FragCoord.xy);vec3 s=vec3(0.);vec2 st=d/n*.92;vec2 p=vUv+st*j;float w=1.;
  for(float i=0.;i<n;i++){float e=textureLod(uDepth,p,0.).r;if(e>=1.){vec3 c=textureLod(uCol,p,0.).rgb;s+=min(c,vec3(7.))*w*smoothstep(.55,.0,distance(p,uSunAt.xy));}w*=.962;p+=st;}
  o=vec4(s/n*uSunAt.z,1.);}`;

const JOIN = /* glsl */ `
uniform sampler2D uCol,uAo,uSsrT,uVolT,uDepth,uInfo,uHeat; uniform float uAoOn,uVolOn; out vec4 o;
/* takes a small picture up to full size without light leaking over edges */
vec4 up(sampler2D t,float d){vec2 s=vec2(textureSize(t,0)),q=vUv*s-.5,i=floor(q),f=q-i;vec4 a=vec4(0.);float w=0.;
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 u=(i+vec2(x,y)+.5)/s;float e=textureLod(uDepth,u,0.).r,k=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y);k*=1./(1e-4+abs(1./(1.0001-d)-1./(1.0001-e))*(1.0001-d))+1e-4;a+=textureLod(t,u,0.)*k;w+=k;}return a/w;}
/* the mean of four by four dots that lie on the same surface */
float soft(sampler2D t,float d){vec2 s=1./vec2(textureSize(t,0));float z=1./(1.0001-d),a=0.,w=0.;
  for(int i=0;i<4;i++){vec2 u=vUv+s*vec2((i&1)*2-1,(i>>1)*2-1);float e=textureLod(uDepth,u,0.).r,k=1./(.02+abs(z-1./(1.0001-e))/z)+1e-3;a+=textureLod(t,u,0.).r*k;w+=k;}return a/w;}
void main(){
  float d=textureLod(uDepth,vUv,0.).r;vec4 c=textureLod(uCol,vUv,0.);
  if(uAoOn>.5&&d<1.){float a=soft(uAo,d);c.rgb*=mix(1.,a,.35+.65*c.a);}
  if(uSsr>.5&&d<1.)c.rgb+=up(uSsrT,d).rgb;
  if(uVolOn>.5){vec4 v=up(uVolT,d);c.rgb=c.rgb*v.a+v.rgb;}
  o=vec4(min(c.rgb,vec3(180.)),1.);
}`;

/* Only a part of the dots is drawn for every picture, each time at slightly different places. This step puts them together
   with what the last pictures saw at the same spot: the result is large and sharp (temporal upscaling). */
const TAA = /* glsl */ `
uniform sampler2D uCol,uPast,uDepth,uVel; uniform float uKeep; uniform vec2 uJit; out vec4 o;
vec3 yc(vec3 c){c=c/(1.+lum(c));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 cy(vec3 c){float t=c.x-c.z;c=vec3(t+c.y,c.x+c.z,t-c.y);return c/max(1.-lum(c),1e-3);}
vec4 smoothPast(vec2 uv){vec2 s=vec2(textureSize(uPast,0)),p=uv*s,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o12=w2/w12;
  vec2 a=(c-1.)/s,b=(c+2.)/s,m=(c+o12)/s;vec4 r=texture(uPast,vec2(m.x,a.y))*w12.x*w0.y+texture(uPast,vec2(a.x,m.y))*w0.x*w12.y+texture(uPast,m)*w12.x*w12.y+texture(uPast,vec2(b.x,m.y))*w3.x*w12.y+texture(uPast,vec2(m.x,b.y))*w12.x*w3.y;
  return max(r/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y),0.);}
void main(){
  vec2 is=vec2(textureSize(uCol,0)),os=vec2(textureSize(uPast,0)),P=vUv*is;float up=os.x/is.x;
  /* the nearest drawn dot; its middle lies at p + .5 + uJit */
  ivec2 p=ivec2(floor(P-uJit)),m=ivec2(is)-1;vec3 now=vec3(0.),a=vec3(0.),b=vec3(0.);float w=0.,near=2.,G=mix(.32,.62,sat((up-1.)*1.6)),hit=0.;ivec2 np=p;vec2 z=vec2(p)+.5+uJit-P;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),m);vec3 c=yc(texelFetch(uCol,q,0).rgb);a+=c;b+=c*c;vec2 e=z+vec2(x,y);float l=dot(e,e),k=max(1.-l*G,0.);k*=k;k*=k;now+=c*k;w+=k;
    if(((x^y)&1)==0){float d=texelFetch(uDepth,q,0).r;if(d<near){near=d;np=q;}}}
  hit=sat(1.-dot(z,z)*up*up*.9);
  now/=max(w,1e-4);a/=9.;b=sqrt(max(b/9.-a*a,0.));
  vec2 v=texelFetch(uVel,np,0).xy,q=vUv-v;
  if(uKeep<=0.||q!=clamp(q,0.,1.)){o=vec4(cy(now),1.);return;}
  vec3 old=yc(smoothPast(q).rgb),lo=min(a-b*1.25,now),hi=max(a+b*1.25,now),c0=clamp(old,lo,hi);
  /* a dot that was drawn right here counts more than one that was only guessed */
  float speed=length(v*os),fresh=mix((1.-uKeep)*mix(1.,.3,sat((up-1.)*2.)),1.-uKeep+.08*sat((up-1.)*2.),hit);fresh=mix(fresh,max(fresh,.2),sat(speed*.05));
  o=vec4(cy(mix(c0,now,fresh)),1.);
}`;

const BLUR = /* glsl */ `
uniform sampler2D uCol,uVel; uniform float uShutter; out vec4 o;
void main(){vec2 v=texture(uVel,vUv).xy;vec2 os=vec2(textureSize(uCol,0)),px=1./vec2(textureSize(uVel,0));for(int i=0;i<4;i++){vec2 q=vUv+(vec2(i&1,i>>1)*2.-1.)*px*10.;vec2 e=texture(uVel,q).xy;if(dot(e,e)>dot(v,v))v=mix(v,e,.6);}
  v*=uShutter;float l=length(v*os);if(l<1.2){o=texture(uCol,vUv);return;}v*=min(1.,os.y*.035/l);
  vec3 s=vec3(0.);float j=ign(gl_FragCoord.xy);for(float i=0.;i<9.;i++)s+=min(texture(uCol,vUv+v*((i+j)/9.-.5)).rgb,vec3(20.));o=vec4(s/9.,1.);}`;

/* warm air above a hot street and behind an engine bends the light */
const HEAT = /* glsl */ `
uniform sampler2D uDepth; uniform vec4 uHot[4]; uniform float uWarm; out vec4 o;
${NEXT}
void main(){vec3 p=posAt(vUv,min(textureLod(uDepth,vUv,0.).r,.99999)),v=p-uEye;float far=length(v);v/=far;
  float a=uWarm*smoothstep(45.,150.,far)*smoothstep(900.,350.,far)*smoothstep(2.4,.05,p.y-4.)*step(3.7,p.y)*smoothstep(.09,.0,abs(v.y));
  for(int i=0;i<4;i++){if(uHot[i].w<=0.)continue;float t=dot(uHot[i].xyz-uEye,v);if(t<.5||t>far+.5)continue;a+=smoothstep(uHot[i].w,0.,distance(uEye+v*t,uHot[i].xyz))*smoothstep(90.,20.,t)*.5;}
  vec2 q=vUv*vec2(uSize.x/uSize.y,1.)*3.4+vec2(0.,-uTime*.34);vec2 n=texture(uNoise,q).rg-.5+(texture(uNoise,q*2.3+.4).gr-.5)*.6;o=vec4(n*a*.42,0.,1.);}`;

const DOWN = /* glsl */ `
uniform sampler2D uCol; uniform float uFirst; out vec4 o;
vec3 t(vec2 q){vec3 c=texture(uCol,vUv+q/vec2(textureSize(uCol,0))).rgb;return uFirst>.5?c/(1.+lum(c)*.12):c;}
void main(){vec3 c=t(vec2(0.))*.25+(t(vec2(-1.,-1.))+t(vec2(1.,-1.))+t(vec2(-1.,1.))+t(vec2(1.,1.)))*.125+(t(vec2(-2.,0.))+t(vec2(2.,0.))+t(vec2(0.,-2.))+t(vec2(0.,2.)))*.0625;
  if(uFirst>.5){float l=lum(c);c*=smoothstep(.9,3.2,l);}o=vec4(c,1.);}`;
const UP = /* glsl */ `
uniform sampler2D uCol; uniform float uK; out vec4 o;
void main(){vec2 p=1./vec2(textureSize(uCol,0));vec3 c=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(uCol,vUv+vec2(x,y)*p).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(c/16.*uK,1.);}`;
/* a wide lens: bright lights pull long thin lines to the sides */
const STREAK = /* glsl */ `
uniform sampler2D uCol; uniform float uWide; out vec4 o;
void main(){float px=1./float(textureSize(uCol,0).x);vec3 s=vec3(0.);float w=0.;for(float i=-6.;i<=6.;i++){float k=exp(-i*i*.055);vec3 c=texture(uCol,vUv+vec2(i*px*uWide,0.)).rgb;s+=max(c-vec3(uWide<2.?1.1:0.),0.)*k;w+=k;}o=vec4(s/w,1.);}`;

const FINISH = /* glsl */ `
uniform sampler2D uCol,uGlow,uLines,uRays,uHeat; uniform sampler3D uGrade; uniform vec3 uLook; uniform vec4 uFx; uniform vec2 uOn; uniform float uExpose,uSharp,uFade; out vec4 o;
vec3 film(vec3 x){/* ACES, fitted by Stephen Hill */const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return sat(B*x);}
vec3 grade(vec3 c,float k){float n=24.;vec3 q=vec3((c.rg*(n-1.)+.5)/n,(k*n+c.b*(n-1.)+.5)/(n*3.));return texture(uGrade,q).rgb;}
void main(){
  vec2 uv=vUv;if(uOn.x>.5)uv+=texture(uHeat,uv).xy*.02;
  vec2 c=uv-.5;float r=dot(c,c);
  vec3 col;vec2 px=1./vec2(textureSize(uCol,0));
  if(uFx.x>0.){float k=uFx.x*r*.006;col=vec3(texture(uCol,uv+c*k).r,texture(uCol,uv).g,texture(uCol,uv-c*k).b);}else col=texture(uCol,uv).rgb;
  if(uSharp>0.){vec3 e=texture(uCol,uv+vec2(px.x,0.)).rgb+texture(uCol,uv-vec2(px.x,0.)).rgb+texture(uCol,uv+vec2(0.,px.y)).rgb+texture(uCol,uv-vec2(0.,px.y)).rgb;vec3 s=col+(col-e*.25)*uSharp;col=mix(col,max(s,0.),step(lum(e)*.25,lum(col)*4.+.1));}
  col+=texture(uGlow,uv).rgb*uFx.y;
  if(uFx.z>0.)col+=texture(uLines,uv).rgb*vec3(.35,.55,1.)*uFx.z;if(uOn.y>.5)col+=texture(uRays,uv).rgb;
  col*=uExpose;col*=1.-uFx.w*smoothstep(.12,.75,r*1.25);
  vec3 g=pow(film(col),vec3(1./2.2));
  vec3 q=vec3(0.);if(uLook.x>.004)q+=grade(g,0.)*uLook.x;if(uLook.y>.004)q+=grade(g,1.)*uLook.y;if(uLook.z>.004)q+=grade(g,2.)*uLook.z;g=q/(step(.004,uLook.x)*uLook.x+step(.004,uLook.y)*uLook.y+step(.004,uLook.z)*uLook.z);
  g+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)/255.*2.5;
  o=vec4(g*uFade,1.);
}`;

export interface Extra {
  /** water, glass and sparks, drawn over the solid world */
  clear: Scene;
}

export class Frame {
  readonly shadows: Shadows;
  readonly clouds: Clouds | null;
  readonly solid: WebGLRenderTarget;
  readonly full: WebGLRenderTarget;
  readonly mirror: WebGLRenderTarget | null;
  /** strength of the camera's own effects */
  readonly look = {
    grade: new Vector3(1, 0, 0),
    expose: 0.12,
    glow: 0.05,
    line: 0.035,
    rays: 1,
    fade: 1,
    mist: 0,
    shutter: 0.5,
    vignette: 0.3,
    warm: 0,
    key: 0.24,
    widest: 3,
  };
  readonly hot = Array.from({ length: 4 }, () => new Vector4());
  readonly puff = Array.from({ length: 6 }, () => new Vector4());
  readonly puffIs = Array.from({ length: 6 }, () => new Vector4());
  readonly moon = new Vector3(0.3, 0.6, -0.5);
  /** the speed control: how many of the planned dots are really drawn */
  size = 1;
  /** dots that are drawn */
  w = 4;
  h = 4;
  /** dots of the finished picture */
  wide = 4;
  high = 4;
  private readonly jit = { value: new Vector2() };
  private rush = 0;
  n = 0;
  private readonly inv: Uniform<Matrix4> = { value: new Matrix4() };
  private readonly frame = { value: 0 };
  private readonly keep = { value: 0 };
  private readonly half: Record<'ao' | 'ssr' | 'vol' | 'rays' | 'heat', WebGLRenderTarget>;
  private readonly post: WebGLRenderTarget[];
  private readonly glow: WebGLRenderTarget[];
  private readonly lines: WebGLRenderTarget[];
  private readonly pass: Record<
    'sky' | 'copy' | 'meter' | 'heat' | 'ao' | 'ssr' | 'vol' | 'rays' | 'join' | 'taa' | 'blur' | 'down' | 'up' | 'streak' | 'finish',
    Pass
  >;
  private readonly prevVP = new Matrix4();
  private cut = true;
  /** brightness of the last measured picture, and how much the eye has opened for it */
  private readonly small = new WebGLRenderTarget(1, 1, { type: UnsignedByteType, depthBuffer: false });
  private readonly one = new Uint8Array(4);
  private asked = false;
  bright = 0;
  open = 1;
  /** a new place: the eye is used to the light at the first measurement after it */
  private blink = false;

  constructor(
    readonly r: WebGLRenderer,
    readonly q: Quality,
  ) {
    this.shadows = new Shadows(r, q.shadow);
    const big = () => {
      const depth = new DepthTexture(4, 4, FloatType);
      depth.minFilter = depth.magFilter = NearestFilter;
      const t = new WebGLRenderTarget(4, 4, { count: 3, type: HalfFloatType, format: RGBAFormat, depthTexture: depth });
      const [, info, vel] = t.textures as [Texture, Texture, Texture];
      info.type = UnsignedByteType;
      info.minFilter = info.magFilter = NearestFilter;
      vel.format = RGFormat;
      return t;
    };
    this.solid = big();
    this.full = big();
    const t = (type: typeof HalfFloatType | typeof UnsignedByteType = HalfFloatType) =>
      new WebGLRenderTarget(4, 4, { type, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
    this.half = { ao: t(UnsignedByteType), ssr: t(), vol: t(), rays: t(), heat: t() };
    this.post = [t(), t(), t(), t()];
    this.glow = [t(), t(), t(), t()];
    this.lines = [t(), t()];
    this.mirror = q.mirror ? new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: false }) : null;
    this.clouds = q.clouds ? new Clouds(r, q.clouds, this.inv) : null;
    const v = <T>(value: T) => ({ value }),
      vol = this.clouds?.noise.texture ?? null,
      full = this.full,
      depth = v(full.depthTexture),
      info = v(full.textures[1]);
    this.pass = {
      sky: new Pass(
        SKY,
        {
          uClouds: v(null),
          uCloudsOn: v(this.clouds ? 1 : 0),
          uFlat: v(this.clouds ? 0 : 1),
          uInv: this.inv,
          uMoon: v(this.moon),
        },
        { depthTest: true, depthWrite: false },
      ),
      copy: new Pass(
        COPY,
        { uA: v(this.solid.textures[0]), uB: v(this.solid.textures[1]), uC: v(this.solid.textures[2]), uDepth: v(this.solid.depthTexture) },
        // every dot is replaced, also where something nearer was a picture ago
        { depthTest: true, depthWrite: true, depthFunc: AlwaysDepth },
        false,
      ),
      meter: new Pass(METER, { uCol: v(null) }, {}, false),
      heat: new Pass(HEAT, { uDepth: depth, uHot: v(this.hot), uWarm: v(0) }, {}, false),
      ao: new Pass(AO, { uDepth: depth, uInfo: info, uFrame: this.frame }, {}, false),
      ssr: new Pass(SSR, { uCol: v(full.textures[0]), uDepth: depth, uInfo: info, uFrame: this.frame }),
      vol: new Pass(VOLUME, {
        uDepth: depth,
        uVol: v(vol),
        uFrame: this.frame,
        uSteps: v(q.mist),
        uMist: v(0),
        uPuff: v(this.puff),
        uPuffIs: v(this.puffIs),
      }),
      rays: new Pass(RAYS, { uCol: v(null), uDepth: depth, uSunAt: v(new Vector3()) }, {}, false),
      join: new Pass(
        JOIN,
        {
          uCol: v(full.textures[0]),
          uAo: v(this.half.ao.texture),
          uSsrT: v(this.half.ssr.texture),
          uVolT: v(this.half.vol.texture),
          uDepth: depth,
          uInfo: info,
          uHeat: v(this.half.heat.texture),
          uAoOn: v(q.ao ? 1 : 0),
          uVolOn: v(vol && q.mist ? 1 : 0),
        },
        {},
        false,
      ),
      taa: new Pass(
        TAA,
        { uCol: v(null), uPast: v(null), uDepth: depth, uVel: v(full.textures[2]), uKeep: this.keep, uJit: this.jit },
        {},
        false,
      ),
      blur: new Pass(BLUR, { uCol: v(null), uVel: v(full.textures[2]), uShutter: v(0.5) }, {}, false),
      down: new Pass(DOWN, { uCol: v(null), uFirst: v(0) }, {}, false),
      up: new Pass(UP, { uCol: v(null), uK: v(1) }, { transparent: true, blending: 2 }, false),
      streak: new Pass(STREAK, { uCol: v(null), uWide: v(1) }, {}, false),
      finish: new Pass(
        FINISH,
        {
          uCol: v(null),
          uGlow: v(this.glow[0]!.texture),
          uLines: v(this.lines[0]!.texture),
          uRays: v(this.half.rays.texture),
          uHeat: v(this.half.heat.texture),
          uGrade: v(makeGrades()),
          uLook: v(this.look.grade),
          uFx: v(new Vector4()),
          uOn: v(new Vector2()),
          uExpose: v(0.1),
          uSharp: v(0.35),
          uFade: v(1),
        },
        {},
        false,
      ),
    };
    // the sky lies behind everything, so only dots without a house or a tree in front of it are worked out
    this.pass.sky.mat.vertexShader = this.pass.sky.mat.vertexShader.replace('vec4(position.xy,0.,1.)', 'vec4(position.xy,1.,1.)');
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    const s = Math.min(Math.max(1, dpr), this.q.scale),
      wide = Math.max(64, Math.round(cssW * s)),
      high = Math.max(64, Math.round(cssH * s));
    if (wide !== this.wide || high !== this.high) {
      this.wide = wide;
      this.high = high;
      const at = (t: WebGLRenderTarget, k: number) => t.setSize(Math.max(2, Math.ceil(wide * k)), Math.max(2, Math.ceil(high * k)));
      for (const t of this.post.slice(1)) at(t, 1);
      this.glow.forEach((t, i) => at(t, 0.25 / 2 ** i));
      this.lines.forEach(t => t.setSize(Math.max(2, Math.ceil(wide * 0.0625)), Math.max(2, Math.ceil(high * 0.125))));
      this.clouds?.resize(Math.ceil(wide * 0.24), Math.ceil(high * 0.24));
      this.r.setSize(wide, high, false);
      this.fresh();
    }
    this.draws();
  }
  /** how many dots are drawn; the finished picture stays as large as it is, and nothing of it is lost */
  draws(): void {
    const k = Math.min(1, this.q.inner * this.size),
      w = Math.max(64, Math.round(this.wide * k)),
      h = Math.max(64, Math.round(this.high * k));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    const at = (t: WebGLRenderTarget, k: number) => t.setSize(Math.max(2, Math.ceil(w * k)), Math.max(2, Math.ceil(h * k)));
    at(this.solid, 1);
    at(this.full, 1);
    at(this.post[0]!, 1);
    at(this.half.ao, 0.5);
    at(this.half.ssr, 0.5);
    at(this.half.vol, this.q.name === 'cinema' ? 0.5 : 0.4);
    at(this.half.rays, 0.3);
    at(this.half.heat, 0.3);
    if (this.mirror) at(this.mirror, this.q.mirror);
    U.uSize.value.set(w, h);
    // photographs are read as sharp as the finished picture needs them
    U.uFine.value = Math.max(0.5, k);
  }
  /** after a jump of the camera nothing of the old picture may stay */
  fresh(): void {
    this.cut = true;
    this.clouds?.fresh();
  }

  /** what is the same for all drawings of this picture */
  begin(cam: PerspectiveCamera): void {
    cam.aspect = this.w / this.h;
    cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const vp = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    U.uPrevVP.value.copy(this.cut ? vp : this.prevVP);
    U.uVP.value.copy(vp);
    U.uInvVP.value.copy(vp).invert();
    this.inv.value.copy(U.uInvVP.value);
    U.uEye.value.setFromMatrixPosition(cam.matrixWorld);
    // how many dots the world runs over the picture: a camera that stands still blurs nothing
    this.rush = 0;
    for (const far of [4, 40]) {
      const p = new Vector3(0, 0, -far).applyMatrix4(cam.matrixWorld),
        a = p.clone().applyMatrix4(vp),
        b = p.applyMatrix4(U.uPrevVP.value);
      this.rush = Math.max(this.rush, Math.hypot((a.x - b.x) * this.wide, (a.y - b.y) * this.high) / 2);
      const side = new Vector3(far * 0.6, far * -0.3, -far).applyMatrix4(cam.matrixWorld),
        c = side.clone().applyMatrix4(vp),
        d = side.applyMatrix4(U.uPrevVP.value);
      this.rush = Math.max(this.rush, Math.hypot((c.x - d.x) * this.wide, (c.y - d.y) * this.high) / 2);
    }
    this.prevVP.copy(vp);
    // the picture shakes by less than a dot; over a few pictures this makes all edges smooth
    const k = (this.n % (this.w < this.wide ? 20 : 8)) + 1,
      ha = (b: number) => {
        let f = 1,
          s = 0;
        for (let i = k; i > 0; i = Math.floor(i / b)) s += (f /= b) * (i % b);
        return s - 0.5;
      };
    const jx = ha(2),
      jy = ha(3);
    cam.setViewOffset(this.w, this.h, jx, jy, this.w, this.h);
    this.jit.value.set(jx, -jy);
    cam.updateProjectionMatrix();
    this.frame.value = this.n % 64;
    this.keep.value = this.cut ? 0 : 0.92;
    this.n++;
  }

  draw(scene: Scene, extra: Extra, cam: PerspectiveCamera): void {
    const { r, pass, half, full, solid, look, q } = this,
      set = (p: Pass, k: string, v: unknown) => ((p.mat.uniforms[k] as Uniform).value = v);
    r.setClearColor(0, 0);
    if (this.clouds) {
      this.clouds.draw(r);
      set(pass.sky, 'uClouds', this.clouds.picture.texture);
    }
    r.setRenderTarget(solid);
    r.clear(true, true, false);
    r.render(scene, cam);
    pass.sky.run(r, solid);
    pass.copy.run(r, full);
    r.setRenderTarget(full);
    r.render(extra.clear, cam);
    if (q.ao) pass.ao.run(r, half.ao);
    if (U.uSsr.value > 0.5) pass.ssr.run(r, half.ssr);
    if (this.clouds && q.mist) {
      set(pass.vol, 'uMist', look.mist);
      pass.vol.run(r, half.vol);
    }
    const on = pass.finish.mat.uniforms.uOn as Uniform<Vector2>;
    on.value.x = look.warm > 0.01 || this.hot.some(h => h.w > 0) ? 1 : 0;
    if (on.value.x) {
      set(pass.heat, 'uWarm', look.warm);
      pass.heat.run(r, half.heat);
    }
    const [a, b, c, d] = this.post as [WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget, WebGLRenderTarget];
    pass.join.run(r, a);
    set(pass.taa, 'uCol', a.texture);
    set(pass.taa, 'uPast', c.texture);
    pass.taa.run(r, b);
    this.post[1] = c;
    this.post[2] = b;
    let out = b;
    if (q.blur && look.shutter > 0.01 && !this.cut && this.rush > 1.2) {
      set(pass.blur, 'uCol', b.texture);
      set(pass.blur, 'uShutter', look.shutter);
      pass.blur.run(r, d);
      out = d;
    }
    // light shafts, only while the sun is in front of the camera
    const s = U.uSun.value,
      at = new Vector4(s.x, s.y, s.z, 0).applyMatrix4(U.uVP.value),
      x = at.x / at.w / 2 + 0.5,
      y = at.y / at.w / 2 + 0.5,
      edge = Math.max(0, Math.abs(x - 0.5) - 0.5, Math.abs(y - 0.5) - 0.5),
      shaft = at.w > 0 ? Math.max(0, 1 - edge * 2.2) * look.rays : 0;
    if (shaft > 0.01) {
      set(pass.rays, 'uCol', out.texture);
      (pass.rays.mat.uniforms.uSunAt as Uniform<Vector3>).value.set(x, y, shaft * 0.32);
      pass.rays.run(r, half.rays);
    }
    on.value.y = shaft > 0.01 ? 1 : 0;
    // glow of bright things
    this.glow.forEach((t, i) => {
      set(pass.down, 'uCol', i ? this.glow[i - 1]!.texture : out.texture);
      set(pass.down, 'uFirst', i ? 0 : 1);
      pass.down.run(r, t);
    });
    set(pass.streak, 'uCol', this.glow[1]!.texture);
    set(pass.streak, 'uWide', 1);
    pass.streak.run(r, this.lines[1]!);
    set(pass.streak, 'uCol', this.lines[1]!.texture);
    set(pass.streak, 'uWide', 4);
    pass.streak.run(r, this.lines[0]!);
    for (let i = this.glow.length - 1; i > 0; i--) {
      set(pass.up, 'uCol', this.glow[i]!.texture);
      set(pass.up, 'uK', 0.9);
      pass.up.run(r, this.glow[i - 1]!);
    }
    set(pass.finish, 'uCol', out.texture);
    if (this.cut) this.blink = true;
    if ((this.blink || this.n % 9 === 0) && !this.asked) {
      const now = this.blink;
      this.blink = false;
      this.asked = true;
      set(pass.meter, 'uCol', out.texture);
      pass.meter.run(r, this.small);
      // the answer comes some pictures later, so nothing has to wait
      r.readRenderTargetPixelsAsync(this.small, 0, 0, 1, 1, this.one)
        .then(() => {
          this.bright = 2 ** ((this.one[0]! / 255) * 20 - 14);
          if (now) this.open = this.pupil(look);
        })
        .catch(() => undefined)
        .finally(() => (this.asked = false));
    }
    if (this.bright > 0) {
      this.open += (this.pupil(look) - this.open) * (1 - Math.exp(-U.uDt.value * 1.6));
    }
    set(pass.finish, 'uExpose', look.expose * this.open);
    set(pass.finish, 'uFade', look.fade);
    (pass.finish.mat.uniforms.uFx as Uniform<Vector4>).value.set(q.blur ? 1 : 0, look.glow, look.line, look.vignette);
    pass.finish.run(r, null);
    this.cut = false;
  }

  /** how far the eye opens for the brightness it sees */
  private pupil(look: Frame['look']): number {
    return Math.min(look.widest, Math.max(0.8, (look.key / (this.bright * look.expose)) ** 0.75));
  }
  /** the world upside down, for the sea and the lake (planar reflection) */
  drawMirror(scene: Scene, from: Camera, level: number): void {
    if (!this.mirror) return;
    this.r.setRenderTarget(this.mirror);
    this.r.setClearColor(0, 0);
    this.r.clear(true, true, false);
    const on = U.uShadowOn.value,
      ssr = U.uSsr.value;
    U.uClip.value = level;
    U.uShadowOn.value = 0;
    U.uSsr.value = 0;
    this.r.render(scene, from);
    U.uClip.value = -1e6;
    U.uShadowOn.value = on;
    U.uSsr.value = ssr;
  }
  /** one side of the little world that shines in paint and glass (see probe.ts) */
  drawSide(scene: Scene, cam: PerspectiveCamera, to: WebGLCubeRenderTarget, side: number): void {
    const { r } = this,
      ssr = U.uSsr.value;
    U.uSsr.value = 0;
    r.setRenderTarget(to, side);
    r.setClearColor(0, 1);
    r.clear(true, true, false);
    r.render(scene, cam);
    const keep = this.inv.value.clone();
    this.inv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
    const on = this.pass.sky.mat.uniforms.uCloudsOn as Uniform<number>,
      flat = this.pass.sky.mat.uniforms.uFlat as Uniform<number>,
      was = [on.value, flat.value] as const;
    on.value = 0;
    flat.value = 1;
    this.pass.sky.run(r, to, side);
    [on.value, flat.value] = was;
    this.inv.value.copy(keep);
    U.uSsr.value = ssr;
  }
  /** gives the shaders to the graphics chip before the first picture */
  async warmUp(): Promise<void> {
    await Promise.all(Object.values(this.pass).map(p => p.ready(this.r)));
  }
}
