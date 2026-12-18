uniform sampler2D uPrint;
uniform float uRadius;
uniform float uReach;
uniform float uGap;
uniform float uArc;
uniform float uExposure;
uniform float uSeed;

float fall(float r, float size) {
  return exp(-r*r/(size*size));
}

// Turbulence moves only the middle of a streamer. Its terminals remain fixed.
float path(float t, float seed) {
  vec2 p=vec2(t*4.4+seed*8.4,seed+uTime*1.2);
  float a=fbm2(p)-.5;
  float b=fbm2(p*7.5+.27)-.5;
  return (a*1.22+b*.32)*uGap*.38*(4.*t*(1.-t));
}
vec3 spark(vec2 q,float seed,float width,float shift) {
  float t=clamp(q.y/uGap,0.,1.);
  float offset=path(t,seed)+shift*(4.*t*(1.-t));
  float r=length(vec2(q.x-offset,q.y-uGap*t));
  vec3 light=vec3(.12,.28,1.4)*fall(r,width*8.);
  light+=vec3(.27,1.,2.6)*fall(r,width*2.8);
  light+=vec3(4.,4.6,5.)*fall(r,width+.3*pixelOf());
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
    float power=.74+.32*uExposure+uArc*.65;
    vec3 ink=vec3(.046,.19,.85)*channel.b*1.45;
    ink+=vec3(.044,.51,1.55)*channel.g;
    ink+=vec3(.90,1.72,2.2)*channel.r*2.8;
    light+=power*ink*fade;
    float pool=fall(d,72.)*(1.-smoothstep(100.,114.,d));
    light+=vec3(.012,.105,.35)*pool*(.58*uExposure+.72*uArc);
    light+=uArc*vec3(.035,.24,.69)*fall(d-113.,3.3)*(1.-smoothstep(123.,130.,d));
  }
  if(uArc>0.) {
    vec3 core=spark(pin,uSeed,1.36,0.)+
      .44*spark(pin,uSeed+2.,.59,-.143*uGap)+
      .34*spark(pin,uSeed+6.4,.48,.19*uGap);
    float a=length(pin);
    float b=length(pin-vec2(0.,uGap));
    core+=vec3(.10,.43,1.18)*(fall(a,23.)+.87*fall(b,13.));
    core+=vec3(2.65,3.6,5.2)*(fall(a,5.)+fall(b,3.5));
    core+=vec3(.32,.76,1.6)*fall(pin.y,1.3)*fall(pin.x,32.);
    light+=uArc*core;
  }
  vec2 edge=min(vb,uView-vb);
  float alpha=smoothstep(10.,27.,min(edge.x,edge.y));
  vec3 col=tonemap(light,1.25)*alpha;
  col+=min(col,vec3(.015))*(hash12(gl_FragCoord.xy)-.5)*.24;
  col=clamp(col,0.,1.);
  gl_FragColor=vec4(col,max(col.r,max(col.g,col.b)));
}
