// A window with the selection lifted out of it.
#define YAW 0.5
#define PITCH 0.3
#define FLOOR -1.32
#define SIZE 1.74
#define CENTER -0.02

vec2 map(vec3 p){
 vec2 c=vec2(.08,-.17),h=vec2(.92,.52);vec2 s=p.xy-c;
 float hole=rect(s,h+.03,.02);
 vec2 r=vec2(max(extrude(rect(p.xy,vec2(1.6,1.08),.16),p.z,.1,.02),-hole),0.);
 r=add(r,extrude(rect(p.xy,vec2(1.5,1.),.1),p.z+.07,.02,.01),2.);
 r=add(r,max(extrude(rect(p.xy-vec2(0,.87),vec2(1.6,.21),.16),p.z-.05,.11,.02),-(p.y-.7)),0.);
 vec3 d=p-vec3(-1.32,.88,.17);d.x-=.2*clamp(round(d.x/.2),0.,2.);
 r=add(r,extrude(length(d.xy)-.06,d.z,.04,.015),1.);
 float z=p.z-.42-.4*H;
 r=add(r,extrude(rect(s,h,.02),z,.07,.015),0.);
 vec2 q=abs(s);vec3 k=vec3(.085);
 float g=min(box(vec3(q-h,z),k,.012),min(box(vec3(q.x-h.x,q.y,z),k,.012),box(vec3(q.x,q.y-h.y,z),k,.012)));
 r=add(r,g,1.);
 vec3 a=vec3(s,z-.09);
 float w=9.;vec3 u=vec3(.55,-.32,0);for(int i=1;i<8;i++){float t=float(i)/7.;vec3 v=vec3(mix(mix(.55,.38,t),mix(.38,-.42,t),t),mix(mix(-.32,.17,t),.17,t),0);w=min(w,stick(a,u,v,.05));u=v;}
 w=min(w,min(stick(a,vec3(-.42,.17,0),vec3(-.2,.34,0),.05),stick(a,vec3(-.42,.17,0),vec3(-.24,-.04,0),.05)));
 return add(r,w,1.);}
