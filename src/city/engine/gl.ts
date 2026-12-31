/* What every drawing in the city shares: numbers that change with every picture, light, air and shadow. */
import {
  type Camera,
  type DataTexture,
  type Texture,
  type WebGLRenderer,
  type WebGLRenderTarget,
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  Matrix4,
  Mesh,
  NoBlending,
  OrthographicCamera,
  RawShaderMaterial,
  Scene,
  Vector2,
  Vector3,
  Vector4,
  type ShaderMaterialParameters,
} from 'three-now';

export interface Uniform<T = unknown> {
  value: T;
}
export type Uniforms = Record<string, Uniform>;
const u = <T>(value: T): Uniform<T> => ({ value });
const none = null as unknown as Texture;

/** Shared by all drawings: change it once a picture and every material has it. */
export const U = {
  uTime: u(0),
  uDt: u(0.016),
  uEye: u(new Vector3()),
  uSize: u(new Vector2(1, 1)),
  uVP: u(new Matrix4()),
  uPrevVP: u(new Matrix4()),
  uInvVP: u(new Matrix4()),
  uSun: u(new Vector3(0, 1, 0)),
  uSunFlat: u(new Vector2(1, 0)),
  /** light of the sun, or of the moon at night */
  uSunE: u(new Vector3(1, 1, 1)),
  uSH: u(Array.from({ length: 9 }, () => new Vector3())),
  uSky: u<Texture>(none),
  uNoise: u<Texture>(none),
  /** how much light the air takes away on a metre, and how thick the haze near the sea is */
  uAir: u(new Vector4(1e-5, 2e-5, 4e-5, 0.0001)),
  uNight: u(0),
  uWet: u(0),
  uRain: u(0),
  uWind: u(new Vector4(1, 0, 0.6, 0)),
  uCloud: u(new Vector4(0, 0, 0.45, 1)),
  uShadow: u<Texture>(none),
  uCasc: u(Array.from({ length: 4 }, () => new Matrix4())),
  uCascN: u(new Vector4(0.03, 0.08, 0.3, 1.2)),
  uShadowOn: u(1),
  /** baked light of the town: x = how much sky, y = light of the street lamps, z = height of the houses around */
  uBake: u<Texture>(none),
  uBakeAt: u(new Vector4(0, 0, 1, 1)),
  uProbe: u<Texture>(none),
  uProbeOn: u(0),
  uLampPos: u([new Vector4(0, -999, 0, 0), new Vector4(0, -999, 0, 0)]),
  uLampDir: u([new Vector3(0, 0, 1), new Vector3(0, 0, 1)]),
  uScan: u<Texture>(none),
  uShape: u<Texture>(none),
  uTrim: u<Texture>(none),
  uTrimN: u<Texture>(none),
  /** 1 = the drawing is for a mirror: nothing below the water */
  uClip: u(-1e6),
  uSsr: u(0),
  /** size of a photographed surface in metres, how rough it is, how deep */
  uIs: u(new Float32Array(3)),
  /** the home that is near: floor, ceiling, 0 no home / 1 near / 2 the child is in it, light of the lamps */
  uHome: u(new Vector4()),
  uRoom: u(Array.from({ length: 4 }, () => new Vector4())),
  /** light that goes from wall to wall in every room, and how bright its lamps are */
  uRoomL: u(Array.from({ length: 4 }, () => new Vector4())),
  /** its windows, three for every room: place, then which way they look and how large they are, and their light */
  uPaneA: u(Array.from({ length: 12 }, () => new Vector4())),
  uPaneB: u(Array.from({ length: 12 }, () => new Vector4())),
  uPaneL: u(Array.from({ length: 12 }, () => new Vector3())),
  /** lamps, two for every room; the last number says whether there is one */
  uBulb: u(Array.from({ length: 8 }, () => new Vector4())),
  /** size of the drawn picture as a part of the finished one */
  uFine: u(1),
};

/** numbers and noise */
export const BASE = /* glsl */ `
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DArray; precision highp sampler2DArrayShadow;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
uniform float uTime,uDt,uNight,uWet,uRain,uShadowOn,uProbeOn,uClip,uSsr,uFine;
uniform vec3 uEye,uSun,uSunE; uniform vec2 uSunFlat,uSize; uniform vec4 uAir,uWind,uCloud,uCascN,uBakeAt;
uniform mat4 uVP,uPrevVP,uInvVP,uCasc[4]; uniform vec3 uSH[9];
uniform sampler2D uSky,uNoise,uBake; uniform sampler2DArrayShadow uShadow; uniform samplerCube uProbe;
uniform vec4 uLampPos[2]; uniform vec3 uLampDir[2]; uniform vec4 uHome,uRoom[4],uRoomL[4],uPaneA[12],uPaneB[12],uBulb[8]; uniform vec3 uPaneL[12];
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 s=vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return (n.y>=0.?n.xz:(1.-abs(n.zx))*s)*.5+.5;}
vec3 deoct(vec2 e){e=e*2.-1.;vec3 n=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);float t=max(-n.y,0.);n.x+=n.x>=0.?-t:t;n.z+=n.z>=0.?-t:t;return normalize(n);}
`;

/** sky, air, light and shadow */
export const LIGHT = /* glsl */ `
vec3 skyAt(vec3 d){
  float el=asin(clamp(d.y,-1.,1.)),v=.5+.5*sign(el)*sqrt(abs(el)/1.5707963),l=length(d.xz);
  float c=l>1e-4?dot(d.xz/l,uSunFlat):1.;
  return texture(uSky,vec2(acos(clamp(c,-1.,1.))/PI,v)).rgb;
}
/* light from the whole sky that falls on a surface */
vec3 around(vec3 n){
  float x=dot(n.xz,uSunFlat),z=n.x*-uSunFlat.y+n.z*uSunFlat.x,y=n.y;
  return max(vec3(0.),uSH[0]+uSH[1]*y+uSH[2]*z+uSH[3]*x+uSH[4]*x*y+uSH[5]*y*z+uSH[6]*(3.*z*z-1.)+uSH[7]*x*z+uSH[8]*(x*x-y*y));
}
/* the same clouds that hang in the sky throw their shadow on the land */
float cover(vec2 p){
  vec2 q=(p+uCloud.xy)*.00009;
  vec4 a=texture(uNoise,q),b=texture(uNoise,q*3.7+.31);
  float d=a.r*.62+b.g*.26+a.b*.12;
  return smoothstep(1.-uCloud.z,1.-uCloud.z+.22,d);
}
/* the big shapes only: where a cloud stands, without its edges */
float coverSoft(vec2 p){vec2 q=(p+uCloud.xy)*.00009;float d=textureLod(uNoise,q,3.6).r*.72+textureLod(uNoise,q*3.7+.31,5.).g*.28;return smoothstep(1.-uCloud.z,1.-uCloud.z+.2,d);}
float cloudShade(vec3 p){vec2 q=p.xz+uSun.xz/max(uSun.y,.15)*(1200.-p.y);return 1.-.72*cover(q)*uCloud.w;}
float shadowAt(vec3 p,vec3 n,float turn){
  if(uShadowOn<.5)return 1.;
  for(int i=0;i<4;i++){
    vec3 q=(uCasc[i]*vec4(p+n*uCascN[i],1.)).xyz;
    if(q.x>.012&&q.x<.988&&q.y>.012&&q.y<.988&&q.z>0.&&q.z<1.){
      float px=1./float(textureSize(uShadow,0).x),s=0.,w=i==0?2.3:1.5,c=float(i);
      float ca=cos(turn),sa=sin(turn);mat2 R=mat2(ca,sa,-sa,ca)*px*w;
      s+=texture(uShadow,vec4(q.xy+R*vec2(-.38,-.78),c,q.z));s+=texture(uShadow,vec4(q.xy+R*vec2(.76,-.3),c,q.z));
      s+=texture(uShadow,vec4(q.xy+R*vec2(.34,.7),c,q.z));s+=texture(uShadow,vec4(q.xy+R*vec2(-.7,.28),c,q.z));
      return s*.25;
    }
  }
  return 1.;
}
/* the sun on a surface: what looks away from it, or stands in the shade, needs no second question */
float sunOn(vec3 p,vec3 n,float turn,float leaf){
  if(leaf<=0.&&dot(n,uSun)<-.03)return 0.;
  float s=shadowAt(p,n,turn);return s>0.?s*cloudShade(p):0.;
}
/* the air between the eye and a thing: far away things turn into the colour of the sky */
vec3 through(vec3 col,vec3 p){
  vec3 d=p-uEye;float l=length(d);
  /* a few steps away there is no haze yet */
  if(l<26.&&uAir.w<2e-4)return col;
  d/=max(l,1e-3);
  float k=max(1e-4,abs(d.y)*l/900.),thick=l*exp(-max(uEye.y,0.)/900.)*(d.y>0.?(1.-exp(-k))/k:(exp(k)-1.)/k);
  thick=min(thick,l*2.5);
  vec3 T=exp(-(uAir.xyz+uAir.w)*thick);
  vec3 g=normalize(vec3(d.x,max(d.y,.015),d.z));
  return col*T+skyAt(g)*(1.-T);
}
vec4 bakeAt(vec3 p){vec2 q=(p.xz-uBakeAt.xy)*uBakeAt.zw;vec2 e=smoothstep(vec2(0.),vec2(.02),q)*smoothstep(vec2(0.),vec2(.02),1.-q);return mix(vec4(1.,0.,0.,0.),texture(uBake,q),e.x*e.y);}
float D_ggx(float nh,float a){float d=(nh*a*a-nh)*nh+1.;return a*a/(PI*d*d);}
float V_smith(float nv,float nl,float a){return .5/(mix(2.*nl*nv,nl+nv,a)+1e-4);}
vec2 dfg(float nv,float r){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04),q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;return vec2(-1.04,1.04)*a+q.zw;}
struct Surf{vec3 color,n,glow;float rough,metal,ao,mirror,coat,leaf;};
Surf surf(){return Surf(vec3(.5),vec3(0.,1.,0.),vec3(0.),.8,0.,1.,0.,0.,0.);}
vec3 envAt(vec3 r,float rough,float open){
  if(uProbeOn>.5)return textureLod(uProbe,r,rough*5.).rgb*open;
  vec3 far=mix(skyAt(normalize(vec3(r.x,abs(r.y)+.01,r.z))),around(r)/PI,rough*rough);
  if(r.y<0.)far=mix(far,around(vec3(0.,-1.,0.))/PI,sat(-r.y*6.));
  return far*open;
}
/* in which room of the home that is near lies this dot? */
int roomAt(vec3 p){if(uHome.z<.5||p.y<uHome.x-.2||p.y>uHome.y+.05)return -1;for(int i=0;i<4;i++){vec4 b=uRoom[i];if(p.x>b.x&&p.z>b.y&&p.x<b.z&&p.z<b.w)return i;}return -1;}
/* light in a room: from its windows, from the lamps in the evening, and from wall to wall */
vec3 indoor(vec3 p,vec3 n,int room){
  vec3 E=uRoomL[room].rgb*(1.-.12*n.y);
  /* three windows and two lamps at most in every room; what they give is worked out once for the whole picture */
  for(int i=room*3;i<room*3+3;i++){vec4 b=uPaneB[i];if(b.z<=0.)break;vec3 d=uPaneA[i].xyz-p;float d2=dot(d,d);vec3 w=d*inversesqrt(max(d2,1e-4));
    E+=uPaneL[i]*sat(dot(w.xz,b.xy)+.12)*sat(dot(n,w)*.86+.14)/(d2+b.z*.4);}
  if(uRoomL[room].w>0.)for(int i=room*2;i<room*2+2;i++){vec4 b=uBulb[i];if(b.w<=0.)break;vec3 d=b.xyz-p;float d2=dot(d,d);E+=vec3(1.,.78,.52)*uRoomL[room].w*(sat(dot(n,d*inversesqrt(max(d2,1e-4)))*.8+.2)/(d2+.5)+.05);}
  return E;
}
/* all light on one dot. open: how much of the sky it sees; .a tells how much of it is light from all sides (for soft corners) */
vec4 lit(Surf s,vec3 p,float shade){
  vec3 v=normalize(uEye-p),n=s.n;float nv=max(dot(n,v),1e-3);
  vec4 bk=bakeAt(p);
  float under=sat((p.y-4.)/max(bk.z*90.,4.)),open=s.ao*mix(bk.x,1.,under*under);
  if(n.y<.5)open*=mix(.72,1.,sat((p.y-3.8)/5.));
  int room=roomAt(p+n*.07);bool in1=room>=0;if(in1)open=s.ao;
  vec3 f0=mix(vec3(.04),s.color,s.metal),dif=s.color*(1.-s.metal);
  float a=max(s.rough*s.rough,.002),nl=dot(n,uSun);
  vec3 sunny=uSunE*shade;
  vec3 h=normalize(v+uSun);float nh=sat(dot(n,h)),vh=sat(dot(v,h));
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
  vec3 direct=(dif/PI*(1.-F)+D_ggx(nh,a)*V_smith(nv,max(nl,1e-3),a)*F)*max(nl,0.);
  /* light that shines through a leaf */
  if(s.leaf>0.)direct+=dif/PI*vec3(1.25,1.35,.55)*s.leaf*(max(-nl,0.)*.75+.9*pow(sat(dot(-v,uSun)),6.));
  if(s.coat>0.){float dc=D_ggx(nh,.0025*4.)*V_smith(nv,max(nl,1e-3),.01);direct+=vec3(min(dc,60.))*s.coat*(.04+.96*pow(1.-vh,5.))*max(nl,0.);}
  vec3 col=direct*sunny;
  vec3 E=in1?indoor(p,n,room)*s.ao:around(n)*open*1.3;bool dull=in1&&(uProbeOn<.5||uHome.z<1.5);
  vec2 ab=dfg(nv,s.rough);
  vec3 r=reflect(-v,n);
  float so=sat(pow(nv+open,exp2(-16.*s.rough-1.))-1.+open);
  vec3 soft=dif/PI*E;
  vec3 glossy=(dull?E*.32:envAt(r,s.rough,so))*(f0*ab.x+ab.y)*(1.-uSsr*step(.02,s.mirror));
  if(s.coat>0.){float fc=min((.04+.96*pow(1.-nv,5.))*max(s.coat,1.)*min(s.coat,1.),1.);glossy=glossy*(1.-fc)+(dull?E*.32:envAt(r,.03,so))*fc;}
  /* street lamps at night, and the lamps of the car */
  vec3 lamp=in1?vec3(0.):vec3(1.,.72,.42)*bk.y*uNight*4.6*exp(-max(p.y-4.,0.)*.2)*(.35+.65*max(n.y,0.)+.3*(1.-abs(n.y)));
  soft+=dif/PI*lamp;
  for(int i=0;i<2;i++){vec3 L=uLampPos[i].xyz-p;float d2=dot(L,L);if(uLampPos[i].w>0.&&d2<4900.){L*=inversesqrt(d2);
    float c=smoothstep(.86,.97,dot(-L,uLampDir[i]));soft+=dif/PI*vec3(1.,.94,.82)*uLampPos[i].w*c*max(dot(n,L),0.)/(1.+d2*.09);}}
  float share=lum(soft)/max(lum(col+soft+glossy),1e-4);
  return vec4(col+soft+glossy+s.glow,sat(share));
}
`;

/** what a drawing hands over: colour, shape of the surface, and where the dot was a picture ago */
export const OUT = /* glsl */ `
in vec4 vNow,vWas; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void give(vec4 c,Surf s){o0=uClip>-1e5?vec4(c.rgb,1.):c;o1=vec4(oct(s.n),s.rough,s.mirror);vec2 v=vNow.xy/vNow.w-vWas.xy/vWas.w;o2=vec4(v*.5,0.,1.);}
`;
export const VERT = /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix,modelMatrix; out vec4 vNow,vWas;
void place(vec3 w,vec3 was){gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);vNow=uVP*vec4(w,1.);vWas=uPrevVP*vec4(was,1.);}
`;

export function material(vertex: string, fragment: string, own: Uniforms = {}, more: ShaderMaterialParameters = {}): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: BASE + VERT + vertex,
    fragmentShader: BASE + LIGHT + OUT + fragment,
    uniforms: { ...U, ...own },
    ...more,
  });
}

const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const corner = new BufferGeometry();
corner.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

/** A drawing that covers the whole picture: used for everything that happens after the world is drawn. */
export class Pass {
  readonly mat: RawShaderMaterial;
  private readonly scene = new Scene();
  constructor(fragment: string, own: Uniforms = {}, more: ShaderMaterialParameters = {}, light = true) {
    this.mat = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: 'in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: BASE + (light ? LIGHT : '') + 'in vec2 vUv;\n' + fragment,
      uniforms: { ...U, ...own },
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      ...more,
    });
    const m = new Mesh(corner, this.mat);
    m.frustumCulled = false;
    this.scene.add(m);
  }
  run(r: WebGLRenderer, to: WebGLRenderTarget | null, layer = 0): void {
    r.setRenderTarget(to, layer);
    // a graphics chip that works in tiles need not fetch the old picture when all of it is painted over
    if (!this.mat.depthTest && !this.mat.transparent) r.clear(true, false, false);
    r.render(this.scene, flat);
  }
  /** hands the drawing to the graphics chip early, so the first real picture does not have to wait */
  ready(r: WebGLRenderer): Promise<unknown> {
    return r.compileAsync(this.scene, flat);
  }
}
export type { Camera, DataTexture };
