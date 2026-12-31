/* Thousands of tiny things that fly: spray behind a boat, dust and leaves, sparks of a small firework, steam. The
   graphics chip moves them itself (GPU particles): two pictures hold where each one is and how fast it goes. */
import {
  BufferAttribute,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NearestFilter,
  RGBAFormat,
  Sphere,
  type Texture,
  Vector3,
  Vector4,
  FloatType,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { material, Pass, type Uniform } from './gl';

export const SPARK = { spray: 0, dust: 1, smoke: 2, party: 3, leaf: 4, steam: 5 } as const;
const MOVE = /* glsl */ `
uniform sampler2D uA,uB; uniform vec4 uAt[8],uGo[8],uIs[8]; uniform float uStep; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(uA,p,0),b=texelFetch(uB,p,0);float id=float(p.x+p.y*textureSize(uA,0).x);vec3 h=h33(vec3(id*.137,fract(uTime)*91.,id*.071)),g=h33(vec3(fract(uTime*1.7)*53.,id*.093,3.1));
  if(a.w<=0.){a=vec4(0.,-999.,0.,0.);b=vec4(0.);float r=h21(vec2(id,fract(uTime*3.1)*77.)),sum=0.;
    for(int i=0;i<8;i++){if(uIs[i].y<=0.)continue;sum+=uIs[i].y;if(r<sum){float k=uIs[i].x;a=vec4(uAt[i].xyz+(h-.5)*vec3(2.,.4,2.)*uAt[i].w,1.);b=vec4(uGo[i].xyz+(g-.5)*2.*uGo[i].w,k+.1+.8*h.x);break;}}
    o0=a;o1=b;return;}
  float k=floor(b.w),life=k<.5?1.5:k<1.5?1.6:k<2.5?4.:k<3.5?2.6:k<4.5?6.:1.5;a.w-=uStep/life;
  vec3 v=b.xyz;if(k<.5)v.y-=9.8*uStep;else if(k<1.5)v=mix(v,vec3(uWind.x,.25,uWind.y)*uWind.z,uStep*1.4);else if(k<2.5)v=mix(v,vec3(uWind.x*1.6,1.1,uWind.y*1.6)*max(uWind.z,.3),uStep*.7);
  else if(k<3.5){v*=exp(-1.2*uStep);v.y-=3.2*uStep;}else if(k>4.5)v=mix(v,vec3(0.,.35,0.),uStep);else{v=mix(v,vec3(uWind.x*2.,-.7,uWind.y*2.)+vec3(sin(uTime*3.+id),0.,cos(uTime*2.7+id))*.7,uStep*1.8);}
  a.xyz+=v*uStep;if(k<.5&&a.y<-.1)a.w=0.;o0=a;o1=vec4(v,b.w);}`;
const VS = /* glsl */ `
in vec2 position; in vec2 iId; uniform sampler2D uA,uB; out vec2 vQ; out vec3 vP; flat out vec3 vK;
void main(){vec4 a=texelFetch(uA,ivec2(iId),0),b=texelFetch(uB,ivec2(iId),0);float k=floor(b.w),h=fract(b.w),t=1.-a.w;vQ=position;vK=vec3(k,a.w,h);
  float s=k<.5?.018+.034*h+t*.075:k<1.5?.12+t*.55:k<2.5?.25+t*1.5:k<3.5?.048:k<4.5?.07:.03+t*.13;vec3 to=normalize(uEye-a.xyz+1e-4),X=normalize(cross(vec3(0.,1.,0.),to)),Y=cross(to,X);
  if(k<.5){vec3 v=normalize(b.xyz-to*dot(b.xyz,to)+1e-4);Y=v;X=normalize(cross(Y,to));vP=a.xyz+(X*position.x+Y*position.y*(1.+length(b.xyz)*.12))*s;}
  else{float r=h*6.28+(k>3.5&&k<4.5?uTime*3.:t);vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position;vP=a.xyz+(X*q.x+Y*q.y)*s;}
  if(a.w<=0.)vP=vec3(0.,-9e3,0.);place(vP,vP-b.xyz*uDt);}`;
const FS = /* glsl */ `
in vec2 vQ; in vec3 vP; flat in vec3 vK; uniform sampler2D uSceneD;
void main(){float r=length(vQ);if(r>1.)discard;float a=1.-r*r,k=vK.x,l=vK.y;vec3 c;float d=textureLod(uSceneD,gl_FragCoord.xy/uSize,0.).r;vec4 q=uInvVP*vec4(vec3(gl_FragCoord.xy/uSize,d)*2.-1.,1.);float soft=sat((distance(q.xyz/q.w,uEye)-distance(vP,uEye))/(k<.5?.15:.8));
  float sh=shadowAt(vP,vec3(0.),0.);vec3 lgt=uSunE*sh/PI+around(vec3(0.,1.,0.))/PI;int room=roomAt(vP);if(room>=0)lgt=indoor(vP,vec3(0.,1.,0.),room)/PI;
  if(k>4.5){c=vec3(.95)*lgt;a*=.2*sat(l*2.)*sat((1.-l)*6.);}else if(k<.5){c=vec3(.82,.86,.9)*lgt;a*=a*.42*sat(l*2.4);}else if(k<1.5){c=vec3(.42,.36,.28)*lgt;a*=.16*l;}else if(k<2.5){c=vec3(.7)*lgt;a*=.10*sat(l*2.)*sat((1.-l)*5.);}
  else if(k<3.5){c=.5+.5*cos(6.28*(vK.z*1.3+vec3(0.,.33,.67)));c*=3.+9.*uNight;a=smoothstep(1.,.2,r)*sat(l*2.);}else{c=mix(vec3(.20,.30,.05),vec3(.42,.24,.04),vK.z)*lgt;a=step(abs(vQ.y),.45*(1.-vQ.x*vQ.x))*sat(l*4.);}
  a*=soft;Surf s=surf();o0=vec4(through(c,vP),a);o1=vec4(oct(vec3(0.,1.,0.)),1.,0.)*0.;o2=vec4(0.);}`;

export class Sparks {
  readonly mesh: Mesh;
  private a: WebGLRenderTarget;
  private b: WebGLRenderTarget;
  private readonly pass: Pass;
  private readonly at = Array.from({ length: 8 }, () => new Vector4());
  private readonly go = Array.from({ length: 8 }, () => new Vector4());
  private readonly is = Array.from({ length: 8 }, () => new Vector4());
  private readonly own: Record<string, Uniform>;
  private n = 0;
  private readonly all: number;
  constructor(
    private readonly r: WebGLRenderer,
    side: number,
  ) {
    this.all = side * side;
    const mk = () =>
      new WebGLRenderTarget(side, side, {
        count: 2,
        type: r.extensions.has('EXT_color_buffer_float') ? FloatType : HalfFloatType,
        format: RGBAFormat,
        depthBuffer: false,
        minFilter: NearestFilter,
        magFilter: NearestFilter,
      });
    this.a = mk();
    this.b = mk();
    this.pass = new Pass(
      MOVE,
      {
        uA: { value: null },
        uB: { value: null },
        uAt: { value: this.at },
        uGo: { value: this.go },
        uIs: { value: this.is },
        uStep: { value: 0 },
      },
      {},
      false,
    );
    const g = new InstancedBufferGeometry(),
      id = new Float32Array(side * side * 2);
    for (let i = 0; i < side * side; i++) id.set([i % side, Math.floor(i / side)], i * 2);
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iId', new InstancedBufferAttribute(id, 2));
    g.instanceCount = side * side;
    g.boundingSphere = new Sphere(new Vector3(), 1e5);
    this.own = { uA: { value: null }, uB: { value: null }, uSceneD: { value: null } };
    const m = material(VS, FS, this.own, { transparent: true, depthWrite: false });
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 9;
  }
  /** @param count how many start now */
  from(
    kind: keyof typeof SPARK,
    x: number,
    y: number,
    z: number,
    wide: number,
    vx: number,
    vy: number,
    vz: number,
    wild: number,
    count: number,
  ): void {
    if (this.n >= 8 || count <= 0) return;
    this.at[this.n]!.set(x, y, z, wide);
    this.go[this.n]!.set(vx, vy, vz, wild);
    this.is[this.n]!.set(SPARK[kind], count / this.all, 0, 0);
    this.n++;
  }
  update(dt: number, depth: Texture | null): void {
    for (let i = this.n; i < 8; i++) this.is[i]!.y = 0;
    const u = this.pass.mat.uniforms as Record<string, Uniform>;
    u.uA!.value = this.a.textures[0];
    u.uB!.value = this.a.textures[1];
    u.uStep!.value = Math.min(dt, 0.05);
    this.pass.run(this.r, this.b);
    [this.a, this.b] = [this.b, this.a];
    this.own.uA!.value = this.a.textures[0];
    this.own.uB!.value = this.a.textures[1];
    this.own.uSceneD!.value = depth;
    this.n = 0;
  }
}
