/* Water that answers: rings around feet, a wake behind a boat (ripple simulation). A square of water follows the child;
   every dot is pulled towards its neighbours, so a push spreads out as a ring. */
import { HalfFloatType, LinearFilter, RGBAFormat, Vector2, Vector4, type WebGLRenderer, WebGLRenderTarget } from 'three-now';
import { Pass, type Uniform } from '../engine/gl';

const FS = /* glsl */ `
uniform sampler2D uWas; uniform vec2 uShift; uniform vec4 uPush[8]; uniform float uSide,uN; out vec4 o;
void main(){vec2 p=vUv+uShift,e=vec2(1./uN,0.);vec4 c=texture(uWas,p);
  vec4 a=texture(uWas,p+e.xy),b=texture(uWas,p-e.xy),d=texture(uWas,p+e.yx),f=texture(uWas,p-e.yx);
  float mean=(a.x+b.x+d.x+f.x)*.25,v=(c.y+(mean-c.x)*1.55)*.986,h=(c.x+v)*.996,foam=mix(c.z,(a.z+b.z+d.z+f.z)*.25,.35)*.988;
  for(int i=0;i<8;i++){vec4 q=uPush[i];if(q.z<=0.)continue;float r=distance(vUv*uSide,q.xy)/q.z;float k=exp(-r*r*2.2);h-=q.w*k*.09;foam=max(foam,abs(q.w)*k*.9);}
  if(uRain>.05){vec2 g=vUv*uN/7.;vec2 i=floor(g);float t=floor(uTime*9.);if(h21(i+t*1.7)<uRain*.012)h-=.016*exp(-dot(fract(g)-.5,fract(g)-.5)*22.);}
  vec2 m=smoothstep(vec2(0.),vec2(.06),vUv)*smoothstep(vec2(0.),vec2(.06),1.-vUv);float k=m.x*m.y;o=vec4(clamp(h,-.6,.6)*k,v*k,foam*k,1.);}`;

export class Ripples {
  /** middle of the square, and its side in metres */
  readonly at = new Vector4(0, 0, 44, 0);
  private a: WebGLRenderTarget;
  private b: WebGLRenderTarget;
  private readonly pass: Pass;
  private readonly push = Array.from({ length: 8 }, () => new Vector4());
  private readonly shift = new Vector2();
  private n = 0;
  private due = 0;
  constructor(
    private readonly r: WebGLRenderer,
    private readonly size: number,
  ) {
    const mk = () =>
      new WebGLRenderTarget(size, size, {
        type: HalfFloatType,
        format: RGBAFormat,
        depthBuffer: false,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
      });
    this.a = mk();
    this.b = mk();
    this.pass = new Pass(
      FS,
      {
        uWas: { value: null },
        uShift: { value: this.shift },
        uPush: { value: this.push },
        uSide: { value: this.at.z },
        uN: { value: size },
      },
      {},
      false,
    );
  }
  get texture() {
    return this.a.texture;
  }
  /** something touches the water */
  touch(x: number, z: number, wide: number, strong: number): void {
    if (this.n < 8) this.push[this.n++]!.set(x, z, wide, strong);
  }
  update(x: number, z: number, dt: number): void {
    this.due = Math.min(this.due + dt, 0.05);
    if (this.due < 1 / 60) return;
    this.due -= 1 / 60;
    const s = this.at.z,
      dot = s / this.size,
      nx = Math.round(x / dot) * dot,
      nz = Math.round(z / dot) * dot;
    this.shift.set((nx - this.at.x) / s, (nz - this.at.y) / s);
    this.at.x = nx;
    this.at.y = nz;
    this.push.forEach((p, i) => {
      if (i < this.n) p.set(p.x - nx + s / 2, p.y - nz + s / 2, p.z, p.w);
      else p.z = 0;
    });
    this.n = 0;
    (this.pass.mat.uniforms.uWas as Uniform).value = this.a.texture;
    this.pass.run(this.r, this.b);
    [this.a, this.b] = [this.b, this.a];
  }
}
