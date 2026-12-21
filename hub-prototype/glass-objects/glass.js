import * as THREE from 'three';

/* 재질 이름(sculta mat 이름) → 유리 파라미터
   attenuation: 두꺼운 곳일수록 이 색으로 진하게 물든다
   edge/center: 시선 각도에 따른 두께 배율. 가장자리(edge)가 작으면 테두리가 맑고, 크면 테두리가 진하다 */
const GLASS={
  // 하트: 맑은 유리. 가운데는 옅고 테두리만 진하게, 안쪽 면까지 그려서 속 반사가 비친다
  glass_heart: {color:'#fffafb',att:'#ff3f78',dist:1.5,thick:.55,edge:2.4,center:.13,disp:.35,iri:.3,double:true,env:1.35},
  // 나머지도 하트와 같은 맑은 유리: 가운데 비고 테두리만 진하게 + 안쪽 면 반사
  glass_star:  {color:'#fffcf3',att:'#ffb43c',dist:1.1, thick:.55,edge:2.4,center:.1,disp:.35,iri:.25,double:true,env:1.35},
  glass_clover:{color:'#fafff5',att:'#4fcf12',dist:1.9, thick:.55,edge:2.6,center:.1,disp:.3, iri:.2, double:true,env:1.35},
  glass_snow:  {color:'#fafdff',att:'#66bdf0',dist:1.8, thick:.4, edge:2.2,center:.2, disp:.45,iri:.45,double:true,env:1.35},
  glass_berry: {color:'#fff8f9',att:'#ff3355',dist:2.8,grad:['#ffffff','#ffd3da'],thick:.55,edge:2.4,center:.08,disp:.3,iri:.2,double:true,env:1.35},
  glass_apple: {color:'#fbfff5',att:'#86d22a',dist:1.5, thick:.55,edge:2.4,center:.13,disp:.3, iri:.25,double:true,env:1.35},
  glass_leaf:  {color:'#f6fff0',att:'#45a81a',dist:0.6, thick:.2, edge:2.0,center:.35,disp:.15,iri:.08,double:true,env:1.3},
  glass_stem:  {color:'#f1c39c',att:'#8a4818',dist:0.36,thick:.12,edge:.5, center:1,disp:0, iri:0,trans:.55,rough:.18},
};

export function glassMaterial(name){
  const p=GLASS[name]||GLASS.glass_snow;
  const m=new THREE.MeshPhysicalMaterial({
    color:p.color,metalness:0,roughness:p.rough??.0,
    transmission:p.trans??1,thickness:p.thick,ior:1.5,dispersion:p.disp,
    attenuationColor:p.att,attenuationDistance:p.dist,
    clearcoat:1,clearcoatRoughness:0,specularIntensity:1,
    iridescence:p.iri,iridescenceIOR:1.3,iridescenceThicknessRange:[150,420],
    envMapIntensity:p.env??1.15,
    side:p.double?THREE.DoubleSide:THREE.FrontSide,
  });
  // three.js 투과는 두께가 메시 전체에 한 값이라 납작해 보인다 → 시선 각도로 두께를 근사
  m.onBeforeCompile=sh=>{
    sh.uniforms.uEdge={value:p.edge};sh.uniforms.uCenter={value:p.center};
    // 세로 그라데이션(위→아래 색 곱하기). 범위는 메시 로드 후 m.userData.yRange로 채운다
    if(p.grad){
      const yr=m.userData.yRange||[-1,1];
      sh.uniforms.uTop={value:new THREE.Color(p.grad[0])};sh.uniforms.uBot={value:new THREE.Color(p.grad[1])};sh.uniforms.uY={value:new THREE.Vector2(...yr)};
      sh.vertexShader='varying float vGy;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n\tvGy=position.y;');
      sh.fragmentShader='varying float vGy;uniform vec3 uTop,uBot;uniform vec2 uY;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n\tdiffuseColor.rgb*=mix(uBot,uTop,smoothstep(uY.x,uY.y,vGy));');
    }
    sh.fragmentShader='uniform float uEdge,uCenter;\n'+sh.fragmentShader.replace('#include <transmission_fragment>',
      THREE.ShaderChunk.transmission_fragment.replace('material.thickness = thickness;',
        'float facingT=abs(dot(normalize(normal),normalize(vViewPosition)));\n\tmaterial.thickness = thickness*mix(uEdge,uCenter,pow(facingT,.75));'));
  };
  m.customProgramCacheKey=()=>'glass-thk'+(p.grad?'-grad':'');
  return m;
}

// 스튜디오 환경: 어두운 방 + 밝은 소프트박스 패널 → 또렷한 창문형 하이라이트
export function studioEnv(renderer){
  const env=new THREE.Scene();
  const room=new THREE.Mesh(new THREE.SphereGeometry(30,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,vertexColors:true}));
  const pos=room.geometry.attributes.position,cols=[];
  for(let i=0;i<pos.count;i++){const y=pos.getY(i)/30;const v=.42+.38*Math.max(0,y);cols.push(v,v*.98,v*1.02)}
  room.geometry.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));env.add(room);
  const panel=(w,h,x,y,z,k,tint='#ffffff')=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(tint).multiplyScalar(k),side:THREE.DoubleSide}));
    m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);
  };
  panel(14,9,0,16,4,5);            // 위 큰 소프트박스
  panel(3,14,-14,3,6,7);           // 왼쪽 스트립
  panel(3,12,14,2,-2,4.5,'#fff2fa'); // 오른쪽 스트립
  panel(4,4,-6,7,12,9);            // 앞 왼쪽 작은 박스(동그란 점 하이라이트)
  panel(10,4,0,-6,-14,2.5,'#f2f0ff'); // 뒤쪽 림
  const pm=new THREE.PMREMGenerator(renderer);
  const tex=pm.fromScene(env,0).texture;pm.dispose();
  env.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
  return tex;
}
