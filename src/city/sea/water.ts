/* The sea, the river and the lake: they show the sky and the town upside down (planar reflection), let the ground shine
   through where it is shallow, and carry foam where waves break. */
import { BufferAttribute, BufferGeometry, Mesh, type Texture, Vector4, type WebGLRenderer } from 'three-now';
import { material, type Uniform } from '../engine/gl';
import { N, SPAN } from '../land/height';
import { LAKE } from '../town/plan';
import type { Ripples } from './ripples';
import { PATCH } from './spectrum';
import { SWELL_GLSL } from './swell';
import type { Waves } from './waves';

const HEAD = /* glsl */ `
uniform sampler2D uMove0,uMove1,uMove2,uLean0,uLean1,uLean2,uRip; uniform highp sampler2D uLand; uniform vec4 uRipAt; uniform float uRipOn;
float floorAt(vec2 p){vec2 q=clamp((p/${SPAN}.+.5)*${N - 1}.,vec2(0.),vec2(${N - 2}.999)),f=fract(q);ivec2 i=ivec2(q);
  return mix(mix(texelFetch(uLand,i,0).r,texelFetch(uLand,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uLand,i+ivec2(0,1),0).r,texelFetch(uLand,i+ivec2(1,1),0).r,f.x),f.y);}
float quiet(float f){return .1+.9*smoothstep(0.,1.,(-f-.4)/15.);}
${SWELL_GLSL}
vec4 rip(vec2 p){vec2 q=(p-uRipAt.xy)/uRipAt.z+.5;return uRipOn>.5&&q==clamp(q,0.,1.)?texture(uRip,q):vec4(0.);}
`;
const VS = `
in vec3 position; out vec3 vP; out vec2 vQ; out float vCalm; ${HEAD}
#ifdef POND
void main(){vP=position;vQ=vP.xz;vCalm=.02;vP.y+=rip(vQ).x*.5;place(vP,vP);}
#else
void main(){vec2 p=uEye.xz+position.xz;float d=length(position.xz);vQ=p;vCalm=quiet(floorAt(p));
  vec3 m=textureLod(uMove0,p/${PATCH[0]}.,max(0.,log2(d/90.))).xyz+textureLod(uMove1,p/${PATCH[1]}.,max(0.,log2(d/22.))).xyz*exp(-d*.004);
  if(d<60.)m+=textureLod(uMove2,p/${PATCH[2]}.,max(0.,log2(d/5.))).xyz*(1.-d/60.);
  m+=swell(p);vP=vec3(p.x,0.,p.y)+m*vCalm*exp(-d*.0002);vP.y+=rip(p).x*.6;place(vP,vP);}
#endif`;
const FS = /* glsl */ `
in vec3 vP; in vec2 vQ; in float vCalm; uniform sampler2D uSceneC,uSceneD,uMirror; uniform float uMirrorOn,uMirrorY; ${HEAD}
vec3 posAt(vec2 uv,float d){vec4 p=uInvVP*vec4(vec3(uv,d)*2.-1.,1.);return p.xyz/p.w;}
void main(){
  vec3 v=uEye-vP;float far=length(v);v/=far;vec2 uv=gl_FragCoord.xy/uSize;
  float calm=vCalm;
  vec4 r=rip(vQ);vec2 px=vec2(uRipAt.z/float(textureSize(uRip,0).x),0.),g=uRipOn>.5?vec2(rip(vQ+px).x-rip(vQ-px).x,rip(vQ+px.yx).x-rip(vQ-px.yx).x)/(2.*px.x):vec2(0.);
  vec2 lean;float fold=1.;
  #ifdef POND
  vec2 w=uTime*vec2(.021,.013);lean=(texture(uNoise,vQ*.11+w).rg-texture(uNoise,vQ*.17-w*1.3+.4).rg)*.05*(1.+uRain*2.);
  #else
  vec4 a=texture(uLean0,vQ/${PATCH[0]}.),b=texture(uLean1,vQ/${PATCH[1]}.),c=texture(uLean2,vQ/${PATCH[2]}.);
  lean=(a.xy+b.xy+swellLean(vQ))*calm+c.xy*mix(.35,1.,calm);fold=mix(1.,a.z+b.z*.8-.8+(c.z-1.)*.35,calm);
  #endif
  lean+=g*1.1;
  if(uRain>.05&&far<45.){vec2 q=vQ*2.4;for(int i=0;i<2;i++){vec2 k=floor(q),f=fract(q)-.5;float t=fract(uTime*1.1+h21(k)),d=length(f-(h22(k)-.5)*.5);lean+=normalize(f+1e-4)*sin((d-t*.45)*42.)*smoothstep(.06,0.,abs(d-t*.45))*(1.-t)*.16*uRain;q=q*1.31+7.7;}}
  vec3 n=normalize(vec3(-lean.x,1.,-lean.y));
  /* waves that are too small to see make the water rough */
  float rough=mix(.05,.2,sat(far/900.))+.06*uRain;n=normalize(mix(n,vec3(0.,1.,0.),sat(far/5000.)*.55));
  float nv=max(dot(n,v),.02),F=.02+.98*pow(1.-nv,5.);F*=mix(1.,.72,sat(far/1500.));
  /* what is under the water */
  vec2 bend=n.xz*min(.09,1.1/far);float zd=textureLod(uSceneD,uv+bend,0.).r;vec3 bed=posAt(uv+bend,zd);
  if(zd<gl_FragCoord.z){bend=vec2(0.);zd=textureLod(uSceneD,uv,0.).r;bed=posAt(uv,zd);}
  float path=zd>=1.?60.:distance(bed,vP),deep=max(vP.y-posAt(uv,textureLod(uSceneD,uv,0.).r).y,0.);
  vec3 under=textureLod(uSceneC,uv+bend,0.).rgb,k=exp(-path*vec3(.42,.085,.072));
  #ifdef POND
  k=exp(-path*vec3(1.1,.62,.95));
  #endif

  vec3 day=(uSunE*max(uSun.y,0.)*.55+around(vec3(0.,1.,0.)))/PI*cloudShade(vP),body=vec3(.008,.085,.098)*day;
  #ifdef POND
  body=vec3(.03,.06,.035)*day;
  #endif
  float sh=shadowAt(vP,vec3(0.,1.,0.),ign(gl_FragCoord.xy)*6.28);
  float back=pow(sat(dot(v,-normalize(uSun+n*.35))),4.)*sat(vP.y*.6+.35);body+=vec3(.02,.2,.17)*uSunE*back*.12*sh*calm;
  /* light dances on the ground of shallow water */
  vec2 q=bed.xz*.16;float ca=1.-abs(texture(uNoise,q+uTime*.018).g*2.-1.),cb=1.-abs(texture(uNoise,q*1.37-uTime*.021).g*2.-1.);under*=1.+pow(min(ca,cb),6.)*2.4*exp(-deep*.35)*sh*sat(uSun.y*2.)*smoothstep(.1,.6,deep);
  vec3 col=under*k+body*(1.-k);
  /* what the water mirrors */
  vec3 rr=reflect(-v,n);rr.y=abs(rr.y);vec3 sky=skyAt(normalize(rr+vec3(0.,.02,0.)));
  if(uMirrorOn>.5&&abs(vP.y-uMirrorY)<4.){vec4 m=texture(uMirror,vec2(uv.x,uv.y)+n.xz*vec2(.55,.38)*min(1.,12./far+.12));sky=mix(sky,m.rgb,sat(m.a));}
  vec3 h=normalize(v+uSun);float ar=rough*rough;
  vec3 spec=uSunE*min(D_ggx(sat(dot(n,h)),max(ar,.003))*V_smith(nv,sat(dot(n,uSun)),ar),70.)*(.02+.98*pow(1.-sat(dot(v,h)),5.))*sat(dot(n,uSun)*4.)*sh*cloudShade(vP);
  col=mix(col,sky,F)+spec;
  /* foam */
  float fo=0.;vec2 fq=vQ*.21;float tex=texture(uNoise,fq+lean*.05).b*.6+texture(uNoise,fq*2.7+.3).g*.5;
  #ifndef POND
  fo=smoothstep(.62,.2,fold)*smoothstep(.25,.6,calm);
  float line=deep+(texture(uNoise,vQ*.02).r-.5)*.5,wash=sin(line*5.2+uTime*.75+texture(uNoise,vQ*.006).g*8.)*.5+.5;
  fo=max(fo,smoothstep(.95,.0,line)*(.35+.65*wash)*smoothstep(0.,.05,deep));
  #endif
  fo=max(fo,r.z*.9);fo=smoothstep(1.-fo,1.-fo+.38,tex)*sat(fo*2.);
  col=mix(col,vec3(.82)*(uSunE*max(uSun.y,.0)*sh*cloudShade(vP)+around(vec3(0.,1.,0.)))/PI,fo*.92);
  vec4 bk=bakeAt(vP);col+=vec3(1.,.72,.42)*bk.y*uNight*.35*(F+.1);
  #ifndef POND
  col=mix(textureLod(uSceneC,uv,0.).rgb,col,smoothstep(0.,.12,deep));
  #endif
  Surf s=surf();s.n=n;s.rough=rough;s.mirror=0.;
  #ifdef POND
  s.mirror=uMirrorOn>.5?0.:.05;
  #endif
  give(vec4(through(col,vP),0.),s);
}`;

export class Water {
  readonly sea: Mesh;
  readonly lake: Mesh;
  readonly own: Record<string, Uniform>;
  constructor(waves: Waves, ripples: Ripples | null, land: Uniform, blank: Texture) {
    const v = <T>(value: T) => ({ value }),
      own: Record<string, Uniform> = {
        uLand: land,
        uRip: v(ripples?.texture ?? blank),
        uRipAt: v(ripples?.at ?? new Vector4()),
        uRipOn: v(ripples ? 1 : 0),
        uSceneC: v(null),
        uSceneD: v(null),
        uMirror: v(null),
        uMirrorOn: v(0),
        uMirrorY: v(0),
      };
    waves.out.forEach((o, i) => {
      own[`uMove${i}`] = v(o.textures[0]);
      own[`uLean${i}`] = v(o.textures[1]);
    });
    this.own = own;
    // rings around the eye, close together near it
    const rings = 150,
      parts = 168,
      p: number[] = [0, 0, 0],
      ix: number[] = [];
    for (let i = 0; i < rings; i++) {
      const r = 0.45 * 1.0695 ** i;
      for (let k = 0; k < parts; k++) {
        const a = ((k + (i & 1) * 0.5) / parts) * Math.PI * 2;
        p.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      }
    }
    for (let k = 0; k < parts; k++) ix.push(0, 1 + ((k + 1) % parts), 1 + k);
    for (let i = 0; i + 1 < rings; i++)
      for (let k = 0; k < parts; k++) {
        const a = 1 + i * parts + k,
          b = 1 + i * parts + ((k + 1) % parts),
          c = a + parts,
          d = b + parts;
        if (i & 1) ix.push(a, b, d, a, d, c);
        else ix.push(a, b, c, b, d, c);
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    g.setIndex(ix);
    this.sea = new Mesh(g, material(VS, FS, own));
    this.sea.frustumCulled = false;
    const l = new BufferGeometry(),
      q: number[] = [LAKE.x, LAKE.y, LAKE.z],
      jx: number[] = [];
    for (let r = 1; r <= 14; r++)
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * Math.PI * 2;
        q.push(LAKE.x + (Math.cos(a) * LAKE.rx * 1.12 * r) / 14, LAKE.y, LAKE.z + (Math.sin(a) * LAKE.rz * 1.12 * r) / 14);
      }
    for (let k = 0; k < 72; k++) jx.push(0, 1 + ((k + 1) % 72), 1 + k);
    for (let r = 0; r < 13; r++)
      for (let k = 0; k < 72; k++) {
        const a = 1 + r * 72 + k,
          b = 1 + r * 72 + ((k + 1) % 72);
        jx.push(a, b, a + 72, b, b + 72, a + 72);
      }
    l.setAttribute('position', new BufferAttribute(new Float32Array(q), 3));
    l.setIndex(jx);
    l.computeBoundingSphere();
    const pond = material(VS, FS, own);
    pond.defines = { POND: 1 };
    this.lake = new Mesh(l, pond);
  }
  before(r: WebGLRenderer, colour: Texture, depth: Texture | null, mirror: Texture | null, mirrorY: number, ripples: Ripples | null): void {
    void r;
    this.own.uSceneC!.value = colour;
    this.own.uSceneD!.value = depth;
    this.own.uMirror!.value = mirror;
    this.own.uMirrorOn!.value = mirror ? 1 : 0;
    this.own.uMirrorY!.value = mirrorY;
    if (ripples) this.own.uRip!.value = ripples.texture;
  }
}
