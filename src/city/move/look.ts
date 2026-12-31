/* How cars, boats and planes look: paint with tiny metal flakes under a clear coat, dark glass, lights that work, and
   the thin lines of doors and lamps, drawn exactly where a designer would put them. */
import {
  type BufferGeometry,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  type Matrix4,
  Mesh,
  RawShaderMaterial,
  Sphere,
  Vector3,
  Vector4,
} from 'three-now';
import { material, type Uniform } from '../engine/gl';
import { REACH, SHADOW_LAYER } from '../engine/shadows';
import { MIRROR_LAYER, type Stage } from '../engine/stage';
import type { Rgb } from '../town/geo';
import { TRIM } from '../town/trim';
import type { CarPlan } from './shapes';

const VS = /* glsl */ `
in vec4 aPos,aNor,aCol; in vec2 aUv; in vec4 iM0,iM1,iM2,iP0,iP1,iP2,iCol,iMore;
out vec3 vP,vN,vO,vL; out vec2 vU; out vec4 vC,vI,vX; out float vAo; flat out int vM;
void main(){
  vec4 p=vec4(aPos.xyz*.001,1.);vec3 n=aNor.xyz;vO=p.xyz;vL=n;vU=aUv*.01;vC=vec4(aCol.rgb*aCol.rgb,aCol.a);vI=iCol;vX=iMore;vAo=aNor.w;vM=int(aPos.w+.5);
  vP=vec3(dot(iM0,p),dot(iM1,p),dot(iM2,p));vN=vec3(dot(iM0.xyz,n),dot(iM1.xyz,n),dot(iM2.xyz,n));
  place(vP,vec3(dot(iP0,p),dot(iP1,p),dot(iP2,p)));
}`;
const FS = /* glsl */ `
in vec3 vP,vN,vO,vL; in vec2 vU; in vec4 vC,vI,vX; in float vAo; flat in int vM; uniform vec4 uPlan[4]; uniform sampler2D uTrim,uTrimN;
float edge(float d,float w){return 1.-smoothstep(w,w+max(fwidth(d),.0008)*1.4,abs(d));}
float in1(float a,float x,float b){float w=fwidth(x)*.8+1e-4;return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x);}
void paint(inout Surf s,vec3 c,vec3 N,float far){
  s.color=c;s.rough=.46;s.metal=.35;s.coat=1.;s.n=N;
  /* flakes: every tiny cell lies a little different and flashes when it meets the sun */
  float k=smoothstep(14.,3.,far);if(k>.01){vec3 q=floor(vO*520.),h=h33(q)-.5;vec3 f=normalize(N+h*.85),H=normalize(normalize(uEye-vP)+uSun);float g=pow(sat(dot(f,H)),180.)*step(.3,h.x+.5);
    s.glow+=c*uSunE*g*k*.55*shadowAt(vP,N,0.);s.n=normalize(N+h*.07*k);}
}
void main(){
  vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 L=normalize(vL);float far=distance(vP,uEye);Surf s=surf();s.n=N;s.ao=vAo;vec3 c=vI.rgb;
  #ifdef CLIP
  if(vP.y<uClip-.05)discard;
  #endif
  #ifdef CAR
  if(vM==0){
    float bonnet=uPlan[0].x,screen=uPlan[0].y,roof=uPlan[0].z,back=uPlan[0].w,belt=uPlan[1].x,flr=uPlan[1].y,high=uPlan[1].z,F=uPlan[1].w*.5,wr=uPlan[2].z,hw=uPlan[2].w*.5,doors=uPlan[3].x,bx=uPlan[3].y,nose=uPlan[3].z,tail=uPlan[3].w;
    float z=vO.z,y=vO.y,ax=abs(vO.x),t=min(vU.x,26.-vU.x);
    float arch=min(length(vec2(z-uPlan[2].x,y-wr)),length(vec2(z-uPlan[2].y,y-wr)));bool sideways=ax>hw*.72;
    if(sideways&&arch<wr+.055&&y<belt-.08)discard;
    paint(s,c,N,far);
    float dark=0.,glass=0.,gap=0.;
    /* side windows between the pillars */
    float b0=mix(bonnet,screen,.30),mid=mix(screen+.05,roof,1./doors);
    if(bx>.5){glass=in1(8.1,t,10.5)*in1(back+.35,z,bonnet-.12);float p=fract((z+20.)/1.42);dark=glass*(1.-in1(.05,p,.95));}
    else{float end=mix(roof,back,.42);glass=in1(8.12,t,10.45)*in1(end+.05,z,b0);if(doors>1.5)dark=glass*(1.-in1(.055,abs(z-mid),9.));dark=max(dark,glass*(1.-in1(.03,abs(z-(roof+.1)),9.))*step(1.5,doors));
      if(uPlan[1].w>4.66&&uPlan[1].w<4.8)glass*=step(screen-1.05,z);}
    dark=max(dark,in1(8.02,t,10.62)*in1(bx>.5?back+.3:mix(roof,back,.42),z,b0+.05)*(1.-glass));
    /* front and back window */
    glass=max(glass,step(bx>.5?9.:11.12,t)*in1(screen+(bx>.5?-.1:.03),z,bonnet-(bx>.5?-.2:.06))*step(belt-.05,y));
    glass=max(glass,step(bx>.5?9.:11.15,t)*in1(back+.07,z,roof-.05)*step(belt-.05,y));
    if(bx>.5&&(z>F-.3||z<-F+.3))glass=max(glass,in1(belt-.1,y,high-.5)*step(ax,hw-.12));
    /* lines of doors, bonnet, boot and sill */
    if(sideways){float zf=mix(bonnet,screen,bx>.5?-.1:.45);float inD=step(flr+.17,y)*step(y,belt+.02);
      if(bx>.5){for(int i=0;i<2;i++){float dz=i==0?3.:-.6;if(vO.x<0.)gap=max(gap,max(edge(abs(z-dz)-.62,.007),edge(z-dz,.006))*step(flr+.1,y)*step(y,high-.45));}}
      else{gap=max(edge(z-zf,.0045),edge(z-(roof+(doors>1.5?-.02:.08)),.0045));if(doors>1.5)gap=max(gap,edge(z-mid,.0045));gap*=inD;gap=max(gap,edge(y-flr-.17,.0045)*in1(roof,z,zf));}
      dark=max(dark,step(y,flr+.075));dark=max(dark,1.-smoothstep(wr+.075,wr+.085,arch));}
    if(bx<.5){gap=max(gap,edge(ax-hw*.79,.004)*step(bonnet,z)*step(z,F-.34)*step(.5,L.y));gap=max(gap,edge(z-(F-.34),.004)*step(ax,hw*.79)*step(.4,L.y));gap=max(gap,edge(ax-hw*.76,.004)*step(z,back)*step(-F+.12,z)*step(.5,L.y));}
    /* lamps */
    float lu=sat((ax-.3)/(hw-.3)),lo=nose-.385+.075*lu,hi=nose-.235+.055*lu;
    float hl=in1(lo,y,hi)*step(.3,ax)*step(F-.6,z)*step(L.y,.9),tl=in1(tail-.29,y,tail-.13)*step(hw-.46,ax)*step(z,-F+.42);
    if(bx>.5){hl=in1(.72,y,.95)*step(hw-.42,ax)*step(F-.24,z);tl=in1(.8,y,1.3)*step(hw-.24,ax)*step(z,-F+.2);}
    float grill=in1(flr+.13,y,max(nose-.43,flr+.2))*step(ax,hw*.58)*step(F-.24,z)*step(.35,L.z);
    float low=step(y,flr+.15)*step(F-.45,abs(z));dark=max(dark,low);
    float plF=in1(flr+.17,y,flr+.29)*step(ax,.25)*step(F-.2,z),plB=in1(tail-.5,y,tail-.38)*step(ax,.25)*step(z,-F+.2),pl=max(plF,plB);
    if(grill>.5){s.color=vec3(.012)*(.6+.6*step(.4,fract(y*34.)));s.rough=.5;s.metal=0.;s.coat=.3;s.glow=vec3(0.);s.n=N;}
    if(dark>.5){s.color=vec3(.014);s.rough=.55;s.metal=0.;s.coat=.25;s.glow=vec3(0.);s.n=N;}
    if(glass>.5&&dark<.5){s.color=vec3(.006,.008,.009);s.rough=.04;s.metal=0.;s.coat=2.4;s.glow=around(N)*.012+vec3(.9,.8,.6)*uNight*vX.x*.03;s.n=N;}
    s.color=mix(s.color,vec3(.004),gap*.9);s.coat*=1.-gap*.8;
    if(hl>.5){
      /* dark glass, two round lenses, and a thin line of light under them */
      float mid=(lo+hi)*.5,v=(y-lo)/(hi-lo);vec2 e=vec2(min(abs(ax-.41),abs(ax-.55)),y-mid);float lens=smoothstep(.05,.042,length(e)),rim=smoothstep(.058,.05,length(e))-lens,line=max(smoothstep(.24,.16,v),smoothstep(.9,.97,lu));
      if(bx>.5){lens=smoothstep(.1,.08,length(vec2(ax-hw+.22,y-.83)));rim=0.;line=smoothstep(.76,.74,y);}
      s.color=mix(vec3(.02),vec3(.72),max(lens,rim*.6));s.metal=.7*max(lens,rim);s.rough=.14;s.coat=1.8;s.n=N;
      s.glow=vec3(1.,.96,.88)*(line*(.5+vX.x*2.2+uNight*3.*step(.5,vX.x))+lens*vX.x*(1.2+20.*uNight));}
    if(tl>.5){s.color=vec3(.32,.006,.004);s.metal=0.;s.rough=.2;s.coat=1.5;float q=step(.25,fract(y*22.));s.glow=vec3(1.,.03,.01)*(vX.x*(.25+1.6*uNight)+vX.y*7.)*q+vec3(.03,0.,0.);s.n=N;}
    float blink=vX.z*vO.x;if(abs(vX.z)>.5&&blink>hw-.36&&(z>F-.42||z<-F+.36)&&y>nose-.32&&y<nose-.2)s.glow+=vec3(1.,.42,.02)*6.*step(.5,fract(uTime*1.4));
    if(pl>.5){float u=(vO.x*sign(z)*-1.+.25)*2.,v=(y-(plF>.5?flr+.17:tail-.5))/.12;vec2 g=vec2(fract(u*8.),v);float id=floor(u*8.)+floor(vX.w*97.);float on=step(.18,v)*step(v,.82)*step(.2,g.x)*step(g.x,.82);float seg=step(.42,h21(vec2(id,floor(v*4.))+floor(g.x*3.)));s.color=mix(vec3(.01),vec3(.8),on*seg);s.metal=0.;s.rough=.4;s.coat=.4;s.glow=vec3(0.);s.n=N;}
    /* a taxi and a bus carry a second colour */
    float mud=smoothstep(flr+.5,flr,y)*texture(uNoise,vO.zy*.6).g;s.color=mix(s.color,vec3(.16,.13,.1),mud*.22);s.rough=mix(s.rough,.8,mud*.4);
  }else
  #endif
  if(vM==1||vM==0){vec3 q=vC.rgb*c;
    #ifdef STRIPE
    /* a coloured line along the body */float st=max(in1(.30,abs(vO.y-uPlan[0].x),.0)*0.,in1(uPlan[0].x-uPlan[0].y,vO.y,uPlan[0].x+uPlan[0].y));q=mix(vC.rgb*uPlan[1].rgb,c,st);if(vO.y<uPlan[0].z)q=uPlan[2].rgb;
    #endif
    paint(s,q,N,far);s.metal*=.4;}
  else if(vM==2){s.color=vec3(.01,.014,.016);s.rough=.04;s.coat=2.2;s.glow=around(N)*.015;}
  else if(vM==3){float g=abs(L.x)<.35?step(.18,abs(fract(vU.x*9.)-.5))*step(.1,abs(fract(vO.x*18.)-.5)):.4;s.color=vec3(.014)*(.55+.6*g);s.rough=.93;}
  else if(vM==4){s.color=vC.rgb;s.metal=.9;s.rough=.34;}
  else if(vM==5){s.color=vC.rgb;s.rough=.7;}
  else if(vM==13){s.color=vC.rgb*c;s.rough=.48;s.coat=.25;}
  else if(vM==6){s.color=vC.rgb*.3;s.glow=vC.rgb*(1.+7.*uNight);}
  else if(vM==7){s.color=vec3(.78);s.metal=1.;s.rough=.14;}
  else if(vM==8){s.color=vC.rgb;s.rough=.88;s.leaf=.3;float w=texture(uNoise,vO.xz*1.7).g;s.color*=.85+.3*w;}
  else if(vM==9){vec2 q=vec2(vO.z/2.4,(${TRIM.planks}.+.04+.92*fract(vO.x*.9+.5))/16.);vec4 a=texture(uTrim,q),b=texture(uTrimN,q);s.color=a.rgb*a.rgb*vC.rgb*vec3(1.25,1.1,.9);s.rough=.42;s.coat=.35;s.n=normalize(N+vec3((b.y-.5)*.5,0.,(b.x-.5)*.5));}
  #ifdef CAR
  else if(vM==12){vec2 q=abs(vO.xz)-vec2(uPlan[2].w*.5-.12,uPlan[1].w*.5-.16);float d=length(max(q,0.))+min(max(q.x,q.y),0.);if(ign(gl_FragCoord.xy+fract(uTime*7.)*61.)>.86*smoothstep(.42,-.22,d))discard;s.color=vec3(.004);s.rough=1.;s.ao=.2;}
  #endif
  #ifdef TURNS
  else if(vM==11){float r=vU.x;if(ign(gl_FragCoord.xy+fract(uTime*3.)*37.)>.16*smoothstep(1.,.96,r)*smoothstep(.1,.3,r)+.1*step(.93,r))discard;s.color=mix(vec3(.05),vec3(.7,.6,.1),step(.93,r));}
  #endif
  float shade=shadowAt(vP,N,ign(gl_FragCoord.xy)*6.28)*cloudShade(vP);
  if(uRain>.05){vec2 q=vO.xz*60.;s.n=normalize(s.n+(vec3(h22(floor(q)),h21(floor(q)+3.))-.5)*.25*step(.86,h21(floor(q)+7.))*uRain);}
  vec4 col=lit(s,vP,shade);col.rgb=through(col.rgb,vP);give(col,s);
}`;

const ROWS = ['iM0', 'iM1', 'iM2', 'iP0', 'iP1', 'iP2', 'iCol', 'iMore'] as const;

/** up to how many metres a ride keeps all its parts, and half of them */
const CLOSE = [15, 52] as const,
  STRIDE = 32;

/** one shape that is drawn for many rides at once: with all parts close by, simpler further away */
export class Many {
  private readonly all: Float32Array;
  private readonly sets: { mesh: Mesh; g: InstancedBufferGeometry; buf: InstancedInterleavedBuffer; n: number }[];
  private readonly count = REACH.map(() => 0);
  private n = 0;
  /** @param shapes from all parts to the simplest shape */
  constructor(
    stage: Stage,
    shapes: readonly BufferGeometry[],
    main: RawShaderMaterial,
    shade: RawShaderMaterial,
    private readonly max: number,
    private readonly wide = 3,
  ) {
    this.all = new Float32Array(max * STRIDE);
    const make = (
      shape: BufferGeometry,
      mat: RawShaderMaterial,
      buf = new InstancedInterleavedBuffer(new Float32Array(max * STRIDE), STRIDE),
    ) => {
      const g = new InstancedBufferGeometry();
      for (const a of ['aPos', 'aNor', 'aUv', 'aCol']) g.setAttribute(a, shape.getAttribute(a));
      g.setIndex(shape.index);
      ROWS.forEach((r, i) => g.setAttribute(r, new InterleavedBufferAttribute(buf, 4, i * 4)));
      g.instanceCount = 0;
      g.boundingSphere = new Sphere(new Vector3(), 1e5);
      const mesh = new Mesh(g, mat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      stage.add(mesh, null);
      return { mesh, g, buf, n: 0 };
    };
    this.sets = shapes.map(g => make(g, main));
    // wheel arches are holes: drawn after everything that has none
    if (main.defines?.CAR) for (const q of this.sets) q.mesh.renderOrder = 1;
    // shadows and mirrors see all of them, also those behind the camera, in a simple shape
    const rough = shapes[Math.min(1, shapes.length - 1)]!,
      dark = make(rough, shade),
      upside = new RawShaderMaterial({
        glslVersion: main.glslVersion,
        vertexShader: main.vertexShader,
        fragmentShader: main.fragmentShader,
        uniforms: main.uniforms,
        side: main.side,
        defines: { ...main.defines, CLIP: 1 },
      }),
      glass = make(shapes[shapes.length - 1]!, upside, dark.buf);
    dark.mesh.layers.set(SHADOW_LAYER);
    glass.mesh.layers.set(MIRROR_LAYER);
    stage.aims.push(i => {
      if (i < 0) return;
      dark.g.instanceCount = this.count[i]!;
      dark.mesh.visible = this.count[i]! > 0;
    });
    stage.picks.push((eye, view) => {
      const a = this.all,
        L = this.sets.length;
      for (const q of this.sets) q.n = 0;
      const order = Array.from({ length: this.n }, (_, i) => {
        const o = i * STRIDE;
        return { o, d: Math.hypot(a[o + 3]! - eye.x, a[o + 7]! - eye.y, a[o + 11]! - eye.z) };
      }).sort((x, y) => x.d - y.d);
      order.forEach(({ o, d }, i) => {
        const row = a.subarray(o, o + STRIDE);
        dark.buf.array.set(row, i * STRIDE);
        if (!view.ball(row[3]!, row[7]!, row[11]!, this.wide)) return;
        const q = this.sets[Math.min(L - 1, d < CLOSE[0] ? 0 : d < CLOSE[1] ? 1 : 2)]!;
        q.buf.array.set(row, q.n++ * STRIDE);
      });
      REACH.forEach((r, i) => {
        const k = i === 3 ? 0 : order.findIndex(q => q.d > r * 1.6 + this.wide * 6);
        this.count[i] = k < 0 ? order.length : k;
      });
      const far = order.findIndex(q => q.d > 160);
      glass.g.instanceCount = far < 0 ? order.length : far;
      glass.mesh.visible = glass.g.instanceCount > 0;
      const send = (buf: InstancedInterleavedBuffer, n: number): void => {
        if (!n) return;
        buf.clearUpdateRanges();
        buf.addUpdateRange(0, n * STRIDE);
        buf.needsUpdate = true;
      };
      send(dark.buf, order.length);
      for (const q of this.sets) {
        q.g.instanceCount = q.n;
        q.mesh.visible = q.n > 0;
        send(q.buf, q.n);
      }
    });
  }
  begin(): void {
    this.n = 0;
  }
  put(m: Matrix4, was: Matrix4, c: Rgb, more: readonly [number, number, number, number]): void {
    if (this.n >= this.max) return;
    const a = this.all,
      k = this.n++ * STRIDE;
    for (let i = 0; i < 2; i++) {
      const e = (i ? was : m).elements;
      for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) a[k + i * 12 + r * 4 + j] = e[r + j * 4]!;
    }
    a[k + 24] = c[0];
    a[k + 25] = c[1];
    a[k + 26] = c[2];
    a[k + 27] = 1;
    for (let j = 0; j < 4; j++) a[k + 28 + j] = more[j]!;
  }
}

export interface RideLook {
  main: RawShaderMaterial;
  shade: RawShaderMaterial;
}
const shadeOf = (own: Record<string, Uniform>): RawShaderMaterial => {
  const m = material(VS, 'flat in int vM; void main(){if(vM==11||vM==12)discard;o0=vec4(1.);}', own);
  m.side = 2;
  return m;
};
export function carLook(c: CarPlan): RideLook {
  const own = {
      uPlan: {
        value: [
          new Vector4(c.bonnet, c.screen, c.roof, c.back),
          new Vector4(c.belt, c.floor, c.high, c.long),
          new Vector4(c.front, c.rear, c.wheel, c.wide),
          new Vector4(c.doors, c.box ? 1 : 0, c.nose, c.tail),
        ],
      },
    },
    main = material(VS, FS, own);
  main.defines = { CAR: 1 };
  main.side = 2;
  return { main, shade: shadeOf(own) };
}
/** @param line height of the coloured line, half its width, height below which the hull has another colour */
export function plainLook(
  line?: [number, number, number],
  base: Rgb = [0.86, 0.86, 0.84],
  below: Rgb = [0.05, 0.08, 0.12],
  turns = false,
): RideLook {
  const own = {
      uPlan: { value: [new Vector4(...(line ?? [0, 0, -9]), 0), new Vector4(...base, 0), new Vector4(...below, 0), new Vector4()] },
    },
    main = material(VS, FS, own);
  main.defines = { ...(line && { STRIPE: 1 }), ...(turns && { TURNS: 1 }) };
  main.side = 2;
  return { main, shade: shadeOf(own) };
}
