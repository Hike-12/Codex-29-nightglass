uniform sampler2D uPrint;
uniform float uRadius;
uniform float uReach;
uniform float uGap;
uniform float uArc;
uniform float uExposure;
uniform float uSeed;
uniform float uLight;

float fall(float r, float size) {
  return exp(-r*r/(size*size));
}

// Turbulence moves only the middle of a streamer. Its terminals remain fixed.
float path(float t, float seed) {
  vec2 p=vec2(t*4.4+seed*8.4,seed+uTime*1.2);
  float a=fbm2(p)-.5;
  float b=fbm2(p*7.5+.27)-.5;
  return (a*1.22+b*.32)*uGap*.51*(4.*t*(1.-t));
}
vec3 spark(vec2 q,float seed,float width,float shift) {
  float t=clamp(q.y/uGap,0.,1.);
  float offset=path(t,seed)+shift*(4.*t*(1.-t));
  float r=length(vec2(q.x-offset,q.y-uGap*t));
  vec3 light=vec3(.29,.14,1.6)*fall(r,width*9.);
  light+=vec3(.83,.58,3.7)*fall(r,width*3.3);
  light+=vec3(5.2,5.9,6.4)*fall(r,width+.42*pixelOf());
  return light;
}
void main() {
  vec2 vb=viewOf(gl_FragCoord.xy);
  vec2 plate=onFloor(vb,46.).xy-vec2(0.,17.);
  vec2 pin=onWallY(vb,17.).xz-vec2(0.,46.);
  float d=length(plate);
  vec3 light=vec3(0.);
  if (d<135.) {
    vec2 uv=plate/(2.2*uReach)+.5;
    vec3 channel=texture2D(uPrint,clamp(uv,.001,.999)).rgb;
    float front=1.-smoothstep(uRadius-3.,uRadius+4.,d);
    float fade=(1.-smoothstep(107.,112.,d))*front*smoothstep(0.,.08,uExposure);
    float power=1.+.14*uExposure+uArc*.48;
    vec3 ink=vec3(.034,.13,.76)*channel.b;
    ink+=vec3(.02,.33,1.1)*channel.g;
    ink+=vec3(.82,1.98,2.83)*channel.r*1.95;
    // The positive column casts a saturated violet veil on top of the blue plate.
    float column=fall(pin.x,11.)*window(pin.y,3.,uGap,3.);
    light+=power*ink*fade*(1.-min(.93,1.15*uArc*column));
    float pool=fall(d,68.)*(1.-smoothstep(100.,114.,d));
    light+=vec3(.009,.048,.25)*pool*(.66*uExposure+.82*uArc);
    float caustic=fall(d-111.,.94)+.66*fall(d-113.5,2.1)+.16*fall(d-116.,7.);
    light+=uArc*vec3(.086,.31,.66)*caustic*(1.-smoothstep(123.,130.,d));
  }
  if(uArc>0. && abs(pin.x)<100. && abs(pin.y)<uGap+85.) {
    vec3 core=spark(pin,uSeed,1.35,0.)+
      .43*spark(pin,uSeed+2.,.54,-.18*uGap)+
      .35*spark(pin,uSeed+6.4,.48,.21*uGap);
    float a=length(pin);
    float b=length(pin-vec2(0.,uGap));
    core+=vec3(.15,.29,1.18)*(fall(a,23.)+1.3*fall(b,14.));
    core+=vec3(2.65,3.6,5.2)*(fall(a,5.)+fall(b,3.5));
    core+=vec3(.32,.76,1.6)*fall(pin.y,1.3)*fall(pin.x,32.);
    if(pin.y<0. && d<114.) {
      float reflected=fall(pin.y,26.)*(1.-smoothstep(93.,109.,d));
      core+=.14*reflected*smoothstep(0.,4.,-pin.y)*spark(vec2(pin.x,-pin.y),uSeed,2.5,0.);
    }
    float bounds=(1.-smoothstep(88.,98.,abs(pin.x)))*
      (1.-smoothstep(uGap+73.,uGap+83.,abs(pin.y)));
    light+=uArc*core*bounds;
  }
  vec2 edge=min(vb,uView-vb);
  float alpha=smoothstep(10.,27.,min(edge.x,edge.y));
  vec3 col=tonemap(light,1.25)*alpha;
  col+=min(col,vec3(.015))*(hash12(gl_FragCoord.xy)-.5)*.24;
  col=clamp(col,0.,1.);
  float coverage=max(col.r,max(col.g,col.b));
  // The paper proof uses normal premultiplied compositing. Retain the
  // dark glass contribution under the discharge and its blue outer fringe.
  vec3 glass=vec3(7.,23.,43.)/255.;
  gl_FragColor=vec4(col+uLight*glass*(coverage-col),coverage);
}
