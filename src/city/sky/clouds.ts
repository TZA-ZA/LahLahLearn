/* Real clouds: they have a shape in all three directions, and the light finds its way through them step by step
   (volumetric ray marching). Drawn small, and made smooth over a few pictures. */
import {
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
  WebGL3DRenderTarget,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { Pass, type Uniform } from '../engine/gl';

const SHAPE = /* glsl */ `
uniform float uSlice; out vec4 o;
vec3 g3(vec3 p,float n){p=mod(p,n);return h33(p+17.)*2.-1.;}
float perlin(vec3 p,float n){vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;
  #define C(a,b,c) dot(g3(i+vec3(a,b,c),n),f-vec3(a,b,c))
  return mix(mix(mix(C(0,0,0),C(1,0,0),u.x),mix(C(0,1,0),C(1,1,0),u.x),u.y),mix(mix(C(0,0,1),C(1,0,1),u.x),mix(C(0,1,1),C(1,1,1),u.x),u.y),u.z);}
float bubble(vec3 p,float n){vec3 i=floor(p),f=p-i;float d=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 c=vec3(x,y,z),q=c+h33(mod(i+c,n)+3.7)-f;d=min(d,dot(q,q));}return 1.-sat(sqrt(d));}
void main(){
  vec3 p=vec3(vUv,uSlice);
  float a=perlin(p*4.,4.)*.6+perlin(p*8.,8.)*.28+perlin(p*16.,16.)*.14;
  float w=bubble(p*4.,4.)*.6+bubble(p*9.,9.)*.27+bubble(p*18.,18.)*.13;
  float d=bubble(p*8.,8.)*.55+bubble(p*17.,17.)*.3+bubble(p*31.,31.)*.15;
  float base=sat(.5+a*.75);
  o=vec4(sat((base-(w-1.)*-.55)/1.*.9+w*.28),w,d,sat(.5+perlin(p*8.+3.,8.)*.8));
}`;

const MARCH = /* glsl */ `
uniform sampler3D uVol; uniform sampler2D uPast; uniform float uSteps,uFrame,uKeep; uniform mat4 uInv; out vec4 o;
const float LOW=900.,HIGH=2100.;
float dense(vec3 p,bool fine){
  float h=(p.y-LOW)/(HIGH-LOW);if(h<0.||h>1.)return 0.;
  float c=coverSoft(p.xz);if(c<.02)return 0.;
  vec3 q=(p+vec3(uCloud.x,0.,uCloud.y)*1.15)/3600.;
  float b=textureLod(uVol,q,0.).r;
  float shape=smoothstep(0.,.07,h)*smoothstep(.18+.82*c,.05+.3*c,h);
  float d=sat((b-(1.-c*.72))/.34)*shape;d=sat(d*1.5);
  if(fine&&d>0.){vec3 e=textureLod(uVol,(p+vec3(uCloud.x,uTime*2.5,uCloud.y)*1.4)/760.,0.).rgb;float k=mix(e.b,1.-e.b,sat(h*5.));d=sat(d-(1.-d)*k*.42);}
  return d*uCloud.w;
}
float hg(float c,float g){float a=1.+g*g-2.*g*c;return (1.-g*g)/(4.*PI*a*sqrt(a));}
void main(){
  vec4 f=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(f.xyz/f.w-uEye);
  vec4 res=vec4(0.,0.,0.,1.);
  if(d.y>.012){
    float t0=max((LOW-uEye.y)/d.y,0.),t1=(HIGH-uEye.y)/d.y,far=26000.;
    if(t0<far){
      t1=min(t1,t0+7000.);
      float n=uSteps,big=(t1-t0)/n,fine=big*.28,st=big,t=t0+big*fract(ign(gl_FragCoord.xy)+uFrame*.61803),T=1.,c=dot(d,uSun),dist=0.,w=0.,empty=9.;vec3 L=vec3(0.);
      float ph=mix(hg(c,.72),hg(c,-.18),.45)+.06;
      vec3 up=around(vec3(0.,1.,0.))/PI,dn=around(vec3(0.,-1.,0.))/PI;
      /* long steps through clear air, short ones inside a cloud */
      for(float i=0.;i<n*2.6&&t<t1;i++){
        vec3 p=uEye+d*t;float s=dense(p,empty<8.);
        if(empty>8.&&s>0.){t-=big*.8;empty=0.;st=fine;continue;}
        if(s>.002){empty=0.;
          float od=0.,ls=60.;vec3 q=p;
          for(int j=0;j<5;j++){q+=uSun*ls;od+=dense(q,j<2)*ls;ls*=1.75;}
          float hh=sat((p.y-LOW)/(HIGH-LOW)),ex=s*.045;
          float beer=max(exp(-od*.03),exp(-od*.008)*.45)*(1.-.5*exp(-s*9.));
          vec3 lgt=uSunE*(beer*ph*3.4)+mix(dn,up,hh*.6+.4)*(.6+.4*hh);
          float a=1.-exp(-ex*st);L+=T*a*lgt;dist+=t*T*a;w+=T*a;T*=1.-a;if(T<.02){T=0.;break;}
        }else if(empty<8.){empty+=1.;if(empty>=8.){empty=9.;st=big;}}
        t+=st;
      }
      if(w>.001){float D=dist/w,fade=exp(-max(D-3000.,0.)/9000.);
        vec3 tr=exp(-(uAir.xyz*.55+uAir.w*.35)*min(D,16000.)*.62);
        L=L*tr+skyAt(d)*(1.-tr)*(1.-T);
        res=vec4(L*fade,1.-(1.-T)*fade);}
    }
  }
  /* mix with what was seen here a picture ago */
  vec4 b=uPrevVP*vec4(uEye+d*6000.,1.);vec2 q=b.xy/b.w*.5+.5;
  if(uKeep>0.&&b.w>0.&&q==clamp(q,0.,1.)){vec4 old=texture(uPast,q);res=mix(res,old,uKeep);}
  o=res;
}`;

export class Clouds {
  readonly noise: WebGL3DRenderTarget;
  private a: WebGLRenderTarget;
  private b: WebGLRenderTarget;
  private readonly march: Pass;
  private readonly past: Uniform;
  private n = 0;
  /** the wind moves the clouds */
  constructor(
    r: WebGLRenderer,
    steps: number,
    private readonly inv: Uniform,
    size = 64,
  ) {
    this.noise = new WebGL3DRenderTarget(size, size, size, { type: UnsignedByteType, format: RGBAFormat, depthBuffer: false });
    const t = this.noise.texture;
    t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
    t.magFilter = LinearFilter;
    t.minFilter = LinearFilter;
    const slice = { value: 0 },
      make = new Pass(SHAPE, { uSlice: slice }, {}, false);
    for (let i = 0; i < size; i++) {
      slice.value = (i + 0.5) / size;
      make.run(r, this.noise, i);
    }
    const mk = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
    this.a = mk();
    this.b = mk();
    this.past = { value: this.a.texture };
    this.march = new Pass(MARCH, {
      uVol: { value: t },
      uPast: this.past,
      uSteps: { value: steps },
      uFrame: this.frame,
      uKeep: this.keep,
      uInv: this.inv,
    });
  }
  private readonly frame = { value: 0 };
  private readonly keep = { value: 0 };
  get picture(): WebGLRenderTarget {
    return this.a;
  }
  resize(w: number, h: number): void {
    this.a.setSize(w, h);
    this.b.setSize(w, h);
    this.n = 0;
  }
  draw(r: WebGLRenderer): void {
    this.frame.value = this.n % 64;
    this.keep.value = this.n < 2 ? 0 : this.n < 8 ? 0.7 : 0.9;
    this.n++;
    this.past.value = this.a.texture;
    this.march.run(r, this.b);
    [this.a, this.b] = [this.b, this.a];
  }
  fresh(): void {
    this.n = 0;
  }
}
export const mip = LinearMipmapLinearFilter;
