/** A small path tracer for the still lifes of the templates. Every scene is a distance function in GLSL, so a picture can be made again, changed or made larger at any time. */
export const HEAD = `#version 300 es
precision highp float; precision highp int; uniform vec2 R; uniform float SEED; uniform vec2 OFF; out vec4 outC;
uint rs; float rnd(){ rs = rs*747796405u+2891336453u; uint w = ((rs>>((rs>>28u)+4u))^rs)*277803737u; return float((w>>22u)^w)/4294967296.; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cyl(vec3 p, float h, float r, float e){ vec2 d=vec2(length(p.xz)-r+e, abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float tor(vec3 p, float R1, float r){ return length(vec2(length(p.xz)-R1,p.y))-r; }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
float ell(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 hex(int c){ vec3 v=vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.; return pow(v,vec3(2.2)); }
vec2 mn(vec2 a, vec2 b){ return a.x<b.x?a:b; }
`;
export const TAIL = `
vec3 nrm(vec3 p){ vec2 e=vec2(.0006,0.); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
vec2 hit(vec3 ro, vec3 rd, float far){ float t=.002; vec2 h; for(int i=0;i<170;i++){ h=map(ro+rd*t); if(h.x<.0004*max(t,.4)) return vec2(t,h.y); t+=h.x*STEP; if(t>far) break; } return vec2(-1.); }
vec3 cosine(vec3 n){ float a=rnd()*6.2831853, z=rnd()*2.-1.; vec3 u=vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z); return normalize(n+u*.999); }
vec3 sunAt(vec3 p, vec3 n){ float a=rnd()*6.2831853, r=sqrt(rnd())*SOFT; vec3 u=normalize(cross(SUN,vec3(.1,1.,.2))), v=cross(SUN,u), l=normalize(SUN+u*cos(a)*r+v*sin(a)*r); float d=dot(n,l); if(d<=0.) return vec3(0.); vec3 g=gobo(p,l); if(g.x+g.y+g.z<.001) return vec3(0.); return hit(p+n*.003,l,30.).x<0.?SUNC*d*g:vec3(0.); }
void main(){ vec2 px=gl_FragCoord.xy+OFF; rs=uint(px.x)*1973u+uint(px.y)*9277u+uint(SEED)*26699u+1u; rnd(); rnd(); vec2 uv=(px+vec2(rnd(),rnd())-.5*R)/R.y; vec3 ro=EYE, w=normalize(AIM-ro), u=normalize(cross(w,vec3(0.,1.,.0001))), v=cross(u,w), rd=normalize(uv.x*u+uv.y*v+LENS*w); vec3 col=vec3(0.), k=vec3(1.);
  for(int b=0;b<4;b++){ vec2 h=hit(ro,rd,60.); if(h.x<0.){ col+=k*sky(rd,b); break; } vec3 p=ro+rd*h.x, n=nrm(p); if(dot(n,rd)>0.) n=-n; float gl=0.; vec3 em=vec3(0.); vec3 a=mat(h.y,p,n,gl,em); col+=k*em; float f=.04+.96*pow(1.-max(dot(-rd,n),0.),5.); if(rnd()<gl*(f+.06)*1.6){ ro=p+n*.003; rd=normalize(reflect(rd,n)+(vec3(rnd(),rnd(),rnd())-.5)*(1.-gl)*.5); if(dot(rd,n)<0.) break; continue; } k*=a; col+=k*sunAt(p,n); ro=p+n*.003; rd=cosine(n); }
  outC=vec4(pow(clamp(col*EXPO/4.,0.,1.),vec3(1./2.2)),1.); }`;
