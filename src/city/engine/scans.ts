/* How the shaders read the photographed surfaces, with real depth in their bumps (parallax occlusion mapping). */
import { U } from './gl';
import { SCAN, SCAN_IS, type Scan } from './textures';

const names = Object.keys(SCAN) as Scan[];
U.uIs.value = new Float32Array(names.flatMap(n => [...SCAN_IS[n]]));
export const SCANS = /* glsl */ `
uniform sampler2DArray uScan,uShape;
${names.map(n => `#define ${n.toUpperCase()} ${SCAN[n]}`).join('\n')}
/* a table inside a shader is copied for every single dot, a table from outside is not */
uniform vec3 uIs[${names.length}];
#define IS uIs
struct Leaf{vec3 c;vec3 n;float h,r;};
Leaf scan(int i,vec2 m,vec2 gx,vec2 gy){
  vec3 is=IS[i];float k=1./is.x;vec3 q=vec3(m*k,i);gx*=uFine;gy*=uFine;
  vec4 s=textureGrad(uShape,q,gx*k,gy*k);Leaf l;l.c=textureGrad(uScan,q,gx*k,gy*k).rgb;l.n=vec3(s.xy*2.-1.,1.);l.h=s.z;l.r=clamp(is.y+(.5-s.z)*.12,.05,1.);return l;}
/* the same surface twice, small and large: from far away nobody sees it repeat */
Leaf scan2(int i,vec2 m,vec2 gx,vec2 gy,float far){Leaf a=scan(i,m,gx,gy);float k=smoothstep(20.,160.,far);if(k<.01)return a;vec2 q=mat2(.8,.6,-.6,.8)*m*.137;Leaf b=scan(i,q+.37,mat2(.8,.6,-.6,.8)*gx*.137,mat2(.8,.6,-.6,.8)*gy*.137);
  a.c=mix(a.c,sqrt(a.c*b.c)*.5+b.c*.5,k);a.n=mix(a.n,vec3(mat2(.8,-.6,.6,.8)*b.n.xy,b.n.z)*.9+a.n*.25,k);a.h=mix(a.h,b.h,k);return a;}
Leaf blend(Leaf a,Leaf b,float k){k=sat((k-.5+(b.h-a.h)*.45)*2.2+.5);a.c=mix(a.c,b.c,k);a.n=mix(a.n,b.n,k);a.h=mix(a.h,b.h,k);a.r=mix(a.r,b.r,k);return a;}
#ifndef DEEP
#define DEEP 0
#endif
/* walks along the line of sight into the bumps; v looks from the surface to the eye, z = away from the surface */
vec2 deeper(int i,vec2 m,vec3 v,float steps,vec2 gx,vec2 gy,out float shade){
  vec3 is=IS[i];shade=1.;float k=1./is.x,size=float(textureSize(uShape,0).x),lod=max(0.,.5*log2(max(dot(gx,gx),dot(gy,gy))*k*k*size*size));vec2 all=v.xy/max(v.z,.18)*is.z;
  #if DEEP>12
  /* many small steps, for the best pictures */
  if(steps<1.)return m;float n=mix(steps,steps*.5,sat(v.z)),h=1.,dh=1./n;vec2 st=all/n,p=m;
  float b=textureLod(uShape,vec3(p*k,i),lod).z,was=b;
  for(float a=0.;a<n;a++){if(b>=h)break;h-=dh;p-=st;was=b;b=textureLod(uShape,vec3(p*k,i),lod).z;}
  float x=b-h,y=(h+dh)-was;p+=st*sat(x/max(x+y,1e-4));shade=mix(.55,1.,sat(1.-(1.-h)*.6));return p;
  #else
  /* four large steps and a straight line between the last two: a loop of unknown length slows down every dot of a street,
     also those far away that never go into it */
  vec4 b;b.x=textureLod(uShape,vec3((m-all*.25)*k,i),lod).z;b.y=textureLod(uShape,vec3((m-all*.5)*k,i),lod).z;b.z=textureLod(uShape,vec3((m-all*.75)*k,i),lod).z;b.w=0.;
  float top=textureLod(uShape,vec3(m*k,i),lod).z;vec4 h=vec4(.75,.5,.25,0.),was=vec4(top,b.xyz);
  float t=1.;for(int j=3;j>=0;j--){float x=b[j]-h[j],y=h[j]+.25-was[j];if(x>=0.)t=float(j)*.25+.25*(1.-sat(x/max(x+y,1e-4)));}
  shade=mix(.7,1.,1.-t);return m-all*t;
  #endif
}
`;
