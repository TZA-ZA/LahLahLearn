import { UT, W } from '../three/core.js';

/* ================= underwater light: moving caustics and a blue-green depth tint ================= */
const CAUS_F = `float causT(vec2 p,float t){vec2 q=p*0.42;float a=sin(q.x*3.1+t*0.9+sin(q.y*2.3+t*0.6)*1.3);float b=sin(q.y*2.7-t*0.8+sin(q.x*1.9-t*0.5)*1.4);float c=sin((q.x+q.y)*2.2+t*0.7);return pow(clamp(1.0-abs(a+b+c)*0.42,0.0,1.0),5.0);}`;

export function causticMat(m) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = UT;
    sh.uniforms.uCaus = W.causU || (W.causU = { value: 1 });
    sh.vertexShader =
      'varying vec3 vWp;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader =
      'uniform float uT;\nuniform float uCaus;\nvarying vec3 vWp;\n' +
      CAUS_F +
      '\n' +
      sh.fragmentShader.replace(
        '#include <output_fragment>',
        'float uwD=clamp((-0.45-vWp.y)/5.0,0.0,1.0);\nif(vWp.y<-0.42){float cs=causT(vWp.xz,uT)*uCaus*(1.0-uwD*0.6)*(1.0-smoothstep(-0.9,-0.42,vWp.y));outgoingLight+=diffuseColor.rgb*cs*0.55;outgoingLight=mix(outgoingLight,outgoingLight*vec3(0.55,0.86,0.95),uwD);}\n#include <output_fragment>',
      );
  };
  m.customProgramCacheKey = () => 'caus';
  W.swayMats.push(m);
  return m;
}
