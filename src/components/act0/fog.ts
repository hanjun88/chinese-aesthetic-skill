import * as THREE from 'three';

// 全屏体积雾：读场景深度，沿视线光线步进(raymarch)积分 高度衰减 + 3D fbm 噪声 密度，
// 带太阳方向 HG 相位散射。输出前自己做 ACES/sRGB（ShaderMaterial 走 three 的 tonemapping/colorspace chunk）。
const frag = /* glsl */ `
precision highp float;
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform mat4 invViewProj; uniform vec3 camPos; uniform vec3 sunDir; uniform vec3 sunColor; uniform vec3 skyColor;
uniform float time; uniform int steps; uniform float maxDist; uniform float baseDensity; uniform float falloff;
varying vec2 vUv;
float hash(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p*=2.03; a*=.5; } return s; }
float hg(float c,float g){ float g2=g*g; return (1.-g2)/(4.*3.14159*pow(1.+g2-2.*g*c,1.5)); }
void main(){
  vec4 scene = texture2D(tColor, vUv);
  float depth = texture2D(tDepth, vUv).x;
  vec4 w = invViewProj * vec4(vUv*2.-1., depth*2.-1., 1.); vec3 wp = w.xyz/w.w;
  vec3 rd = wp - camPos; float dist = depth >= 0.9999 ? maxDist : min(length(rd), maxDist); rd = normalize(rd);
  float jitter = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715))));
  float dl = dist/float(steps); float T = 1.0; vec3 L = vec3(0.0);
  float phase = hg(dot(rd, sunDir), 0.55) * 4.0 + 0.35;
  for(int i=0;i<64;i++){
    if(i>=steps) break;
    vec3 p = camPos + rd*(float(i)+jitter)*dl;
    float d = mix(baseDensity, baseDensity*45.0, smoothstep(1.0, -1.0, p.y)) * exp(-max(p.y,0.)*falloff*0.3);
    d *= 0.25 + 1.5*fbm(p*vec3(0.18,0.30,0.18) + vec3(time*0.03,0.,time*0.015));
    float sigma = d*dl;
    // 光照：天光环境项 + 太阳散射，高处更亮（云海顶部受光）
    vec3 lit = skyColor*(0.55+0.25*clamp(p.y*0.2,0.,1.)) + sunColor*phase*0.3;
    L += T*(1.0-exp(-sigma))*lit;
    T *= exp(-sigma);
    if(T<0.01) break;
  }
  gl_FragColor = vec4(scene.rgb*T + L, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createFogPass(quality: 'high' | 'lite') {
  const material = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: frag,
    depthTest: false, depthWrite: false,
    uniforms: {
      tColor: { value: null }, tDepth: { value: null },
      invViewProj: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() },
      sunDir: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Color(1.0, 0.72, 0.45) },
      skyColor: { value: new THREE.Color(0.62, 0.68, 0.78) },
      time: { value: 0 }, steps: { value: quality === 'lite' ? 14 : 40 },
      maxDist: { value: 90 }, baseDensity: { value: 0.008 }, falloff: { value: 0.5 },
    },
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const m = new THREE.Matrix4();
  return {
    scene, cam, material,
    update(camera: THREE.PerspectiveCamera, rt: THREE.WebGLRenderTarget, t: number) {
      const u = material.uniforms;
      u.tColor.value = rt.texture; u.tDepth.value = rt.depthTexture;
      m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      u.invViewProj.value.copy(m).invert();
      u.camPos.value.copy(camera.position); u.time.value = t;
    },
  };
}
