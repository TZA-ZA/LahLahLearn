/* Adds up all waves of the spectrum on the graphics chip (a fast Fourier transform), many times a second. */
import {
  ClampToEdgeWrapping,
  DataTexture,
  FloatType,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  NearestFilter,
  RepeatWrapping,
  RGBAFormat,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { Pass, type Uniform } from '../engine/gl';
import { LEAN, PATCH, Spectrum, type Wind } from './spectrum';

const START = /* glsl */ `
uniform sampler2D uH0; uniform float uN,uT; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
const float P[3]=float[](${PATCH.map(p => p.toFixed(1)).join()});
vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);int n=int(uN),c=p.x/n;vec2 i=vec2(p.x-c*n,p.y);i-=uN*step(uN*.5,i);vec2 k=i*2.*PI/P[c];float l=length(k);
  vec4 h=texelFetch(uH0,p,0);float w=sqrt(9.81*l)*uT;vec2 e=vec2(cos(w),sin(w));vec2 H=mul(h.xy,e)+mul(h.zw,vec2(e.x,-e.y));if(l<1e-4)H=vec2(0.);
  vec2 iH=vec2(-H.y,H.x);float q=1./max(l,1e-4);
  /* two real pictures travel in one complex number: a + i b */
  #define TWO(a,b) ((a)+vec2(-(b).y,(b).x))
  vec2 Dx=-iH*k.x*q,Dz=-iH*k.y*q,Hx=iH*k.x,Hz=iH*k.y,Jx=H*k.x*k.x*q,Jz=H*k.y*k.y*q,Jm=H*k.x*k.y*q;
  o0=vec4(TWO(H,Dx),TWO(Dz,Jm));o1=vec4(TWO(Hx,Hz),TWO(Jx,Jz));}`;
const STEP = /* glsl */ `
uniform sampler2D uA,uB; uniform float uN,uSub,uDown; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);int n=int(uN),tile=p.x/n;bool d=uDown>.5;float i=d?float(p.y):float(p.x-tile*n);
  float e=floor(i/uSub)*uSub*.5+mod(i,uSub*.5);ivec2 a=d?ivec2(p.x,int(e)):ivec2(tile*n+int(e),p.y),b=d?a+ivec2(0,n/2):a+ivec2(n/2,0);
  float t=2.*PI*i/uSub;vec2 w=vec2(cos(t),sin(t));vec4 x=texelFetch(uA,a,0),y=texelFetch(uA,b,0),u=texelFetch(uB,a,0),v=texelFetch(uB,b,0);
  o0=x+vec4(mul(w,y.xy),mul(w,y.zw));o1=u+vec4(mul(w,v.xy),mul(w,v.zw));}`;
const END = /* glsl */ `
uniform sampler2D uA,uB; uniform float uN,uTile; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(int(uTile*uN),0);vec4 a=texelFetch(uA,p,0),b=texelFetch(uB,p,0);const float L=${LEAN.toFixed(3)};
  float J=(1.+L*b.z)*(1.+L*b.w)-L*L*a.w*a.w;o0=vec4(a.y*L,a.x,a.z*L,J);o1=vec4(b.x/max(.35,1.+L*b.z),b.y/max(.35,1.+L*b.w),J,1.);}`;

export class Waves {
  readonly spectrum: Spectrum;
  /** for every patch: how the water moved, and how it leans */
  readonly out: WebGLRenderTarget[];
  private readonly ping: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly start: Pass;
  private readonly step: Pass;
  private readonly end: Pass;
  constructor(
    private readonly r: WebGLRenderer,
    readonly n: number,
    wind: Wind,
  ) {
    this.spectrum = new Spectrum(n, wind);
    const h0 = new DataTexture(this.spectrum.data, n * 3, n, RGBAFormat, FloatType);
    h0.minFilter = h0.magFilter = NearestFilter;
    h0.needsUpdate = true;
    const type = r.extensions.has('EXT_color_buffer_float') ? FloatType : HalfFloatType,
      mk = () =>
        new WebGLRenderTarget(n * 3, n, {
          count: 2,
          type,
          format: RGBAFormat,
          depthBuffer: false,
          minFilter: NearestFilter,
          magFilter: NearestFilter,
          wrapS: ClampToEdgeWrapping,
          wrapT: ClampToEdgeWrapping,
        });
    this.ping = [mk(), mk()];
    this.out = PATCH.map(
      () =>
        new WebGLRenderTarget(n, n, {
          count: 2,
          type: HalfFloatType,
          format: RGBAFormat,
          depthBuffer: false,
          wrapS: RepeatWrapping,
          wrapT: RepeatWrapping,
          minFilter: LinearMipmapLinearFilter,
          magFilter: LinearFilter,
          generateMipmaps: true,
          anisotropy: 4,
        }),
    );
    const v = <T>(value: T) => ({ value }),
      two = () => ({ uA: v(null), uB: v(null), uN: v(n) });
    this.start = new Pass(START, { uH0: v(h0), uN: v(n), uT: v(0) }, {}, false);
    this.step = new Pass(STEP, { ...two(), uSub: v(2), uDown: v(0) }, {}, false);
    this.end = new Pass(END, { ...two(), uTile: v(0) }, {}, false);
  }
  update(t: number): void {
    const set = (p: Pass, k: string, x: unknown) => ((p.mat.uniforms[k] as Uniform).value = x),
      [a, b] = this.ping;
    set(this.start, 'uT', t);
    this.start.run(this.r, a);
    let from = a,
      to = b;
    for (let down = 0; down < 2; down++)
      for (let s = 2; s <= this.n; s *= 2) {
        set(this.step, 'uA', from.textures[0]);
        set(this.step, 'uB', from.textures[1]);
        set(this.step, 'uSub', s);
        set(this.step, 'uDown', down);
        this.step.run(this.r, to);
        [from, to] = [to, from];
      }
    set(this.end, 'uA', from.textures[0]);
    set(this.end, 'uB', from.textures[1]);
    this.out.forEach((o, i) => {
      set(this.end, 'uTile', i);
      this.end.run(this.r, o);
    });
  }
}
