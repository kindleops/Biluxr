/**
 * Fragment shaders (GLSL ES 1.00, so they run on WebGL 1 and 2).
 * Shared value noise + fbm; each shader keeps its octave count low enough to
 * hold frame rate on integrated GPUs at the render scales we use.
 */

const NOISE = /* glsl */ `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<4;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}
`;

/**
 * Liquid silk: a slowly folding sheet of dark cloth lit by a single soft lamp.
 * Height comes from domain-warped fbm; a normal from finite differences gives
 * the specular sheen. `uPointer` moves the lamp slightly; `uTint` warms the
 * highlights; `uIntensity` sets how much light is in the room.
 */
export const SILK_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uIntensity;
uniform vec3 uTint;
uniform vec3 uBase;
${NOISE}
float field(vec2 p,float t){
  vec2 q=vec2(fbm(p+vec2(0.,t)),fbm(p+vec2(5.2,1.3)-t*.8));
  return fbm(p+1.9*q+vec2(t*.3,-t*.2));
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 p=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y)*1.7;
  float t=uTime*.05;
  vec2 sp=vec2(p.x*.5+p.y*.28,p.y*1.05-p.x*.1);
  float e=.015;
  float h=field(sp,t);
  float hx=field(sp+vec2(e,0.),t);
  float hy=field(sp+vec2(0.,e),t);
  vec3 n=normalize(vec3((h-hx)/e*.55,(h-hy)/e*.55,1.));
  vec3 L=normalize(vec3(-.45+(uPointer.x-.5)*.5,.55-(uPointer.y-.5)*.5,.8));
  float diff=clamp(dot(n,L),0.,1.);
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float spec=pow(clamp(dot(n,H),0.,1.),28.);
  float sheen=pow(1.-n.z,1.35);
  vec3 cool=vec3(.66,.70,.78);
  vec3 light=mix(uTint,cool,smoothstep(.35,.75,h));
  vec3 col=uBase*(.6+diff*1.4);
  col+=light*(spec*.5+sheen*.22)*uIntensity;
  float vig=smoothstep(1.2,.1,length((uv-vec2(.5,.55))*vec2(1.1,1.25)));
  col*=mix(.3,1.,vig);
  col+=(hash(gl_FragCoord.xy+fract(uTime*7.))-.5)/180.;
  gl_FragColor=vec4(col,1.);
}
`;

/**
 * The Instrument: an obsidian disc in a machined titanium bezel. Its single
 * moving part is a leaf hinged at the centre — the Opening symbol's door — that
 * swings from closed (pointing right) to open (vertical), tracing the swing arc
 * in a hairline of light. The swept quarter can hold slow light (understanding),
 * fine concentric arcs (coordinating) or separate facets (options).
 *
 * Uniforms are set by the component from the state; nothing here animates on
 * its own except what `uFlow` advances, and the component stops advancing it at
 * rest. Output is premultiplied alpha.
 */
export const INSTRUMENT_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uSweep;
uniform float uFill;
uniform float uFlow;
uniform float uOrbit;
uniform float uFacets;
uniform float uPulse;
uniform float uWarm;
uniform float uTip;
uniform vec2 uPointer;
${NOISE}
void main(){
  float px=.5*min(uRes.x,uRes.y);
  vec2 p=(gl_FragCoord.xy-.5*uRes)/px;
  float r=length(p);
  float a=atan(p.y,p.x);
  float aa=1.4/px;
  float R=.8;
  float B=.88;
  vec2 L=normalize(vec2(-.55,.75)+uPointer*.35);

  float disc=1.-smoothstep(R-aa,R,r);
  float bezel=smoothstep(R-aa,R,r)*(1.-smoothstep(B-aa,B,r));

  /* Machined bezel: a brushed ring catching one key light, with a bright inner chamfer. */
  vec2 n=p/max(r,1e-4);
  float facing=dot(n,L);
  float brushed=.5+.5*sin(a*180.)*.04;
  vec3 metal=mix(vec3(.16,.16,.17),vec3(.86,.84,.8),pow(.5+.5*facing,1.6))*(.92+brushed*.16);
  float chamfer=exp(-abs(r-R)*px*.35)*(.35+.65*max(facing,0.));
  metal+=vec3(1.)*chamfer*.25;
  float rim=exp(-abs(r-B)*px*.5)*max(-facing,0.)*.25;
  metal+=vec3(.6,.62,.66)*rim;

  /* Obsidian: near-black glass with depth and one soft reflection. */
  vec3 obs=vec3(.01,.01,.012)+vec3(.035,.035,.04)*pow(1.-r/R,1.5);
  float refl=pow(max(0.,1.-length(p-L*.42)/.75),3.)*.09;
  obs+=vec3(refl);
  float inner=exp(-(R-r)*px*.08)*.06;
  obs+=vec3(inner);

  float lead=clamp(uSweep,0.,1.)*1.5708;
  float rho=.66;
  vec3 cool=vec3(.9,.89,.86);
  vec3 warm=vec3(.94,.8,.58);
  vec3 light=mix(cool,warm,uWarm);

  /* The swept quarter. */
  float ang=smoothstep(-.008,.008,a)*(1.-smoothstep(lead-.008,lead+.008,a));
  float within=1.-smoothstep(rho-aa,rho+aa,r);
  vec2 q=(p+uPointer*.05)*2.4+vec2(uFlow*.22,-uFlow*.16);
  float f=fbm(q+1.6*vec2(fbm(q+uFlow*.08),fbm(q+vec2(3.1,1.7))));
  float facets=1.;
  if(uFacets>0.){
    float u=a/max(lead,.001)*3.;
    float seg=fract(u);
    float gap=smoothstep(0.,.05,seg)*smoothstep(1.,.95,seg);
    float level=.55+.45*(floor(u)/2.);
    facets=mix(1.,gap*level,uFacets);
  }
  float body=ang*within*(.16+.84*f*f)*uFill*facets*(.45+.55*(1.-r/rho));
  obs+=light*body*1.1;

  if(uOrbit>0.){
    for(int i=0;i<3;i++){
      float fi=float(i);
      float ri=rho*(.38+.22*fi);
      float ring=exp(-abs(r-ri)*px*.7);
      float ph=fract(uFlow*(.05+.025*fi)+fi*.31)*lead;
      float win=smoothstep(ph-.32,ph,a)*(1.-smoothstep(ph,ph+.32,a));
      obs+=light*ring*win*ang*uOrbit*.55;
    }
  }

  /* Leaf, swing arc, hinge, and the jamb it closes against. */
  vec2 dir=vec2(cos(lead),sin(lead));
  float t=clamp(dot(p,dir),0.,rho);
  float dLeaf=length(p-dir*t);
  float leaf=1.-smoothstep(.007,.007+aa*1.3,dLeaf);
  float halo=exp(-dLeaf*px*.14)*.18;
  float arc=(1.-smoothstep(.0035,.0035+aa,abs(r-rho)))*ang;
  float jamb=(1.-smoothstep(.004,.004+aa,abs(p.y)))*step(rho+.035,p.x)*step(p.x,R-.05);
  float hinge=1.-smoothstep(.02,.02+aa,r);
  float tip=exp(-length(p-dir*rho)*px*.07)*(uTip*.7+uPulse*.85);
  vec3 line=mix(vec3(.93,.92,.89),warm,uWarm*.8);
  obs+=line*(leaf*.95+halo*.5+arc*.8+jamb*.32+hinge*.9)+line*tip;

  vec3 col=obs*disc+metal*bezel;
  float alpha=max(disc,bezel);
  float shadow=exp(-max(r-B,0.)*px*.22)*smoothstep(.995,.93,r)*(1.-alpha)*.3;
  gl_FragColor=vec4(col*alpha,alpha+shadow*(1.-alpha));
}
`;
