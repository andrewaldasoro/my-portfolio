// A city, and the route of a responder to the incident.
#define YAW 0.5
#define PITCH 0.72
#define FLOOR -1.2
#define SIZE 2.05
#define CENTER -0.48

vec2 way(float t){t=fract(t)*4.;vec2 a=vec2(-.52,1.45),b=vec2(-.52,.52),c=vec2(.52,.52),d=vec2(.52,-.52);
 return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):d;}
vec2 map(vec3 p){
 vec2 r=vec2(box(p-vec3(0,-1.11,0),vec3(1.6,.08,1.6),.03),0.);
 for(int i=0;i<9;i++){float x=float(i%3)-1.,z=float(i/3)-1.;
  float h=i==0?.6:i==1?.42:i==2?.26:i==3?.36:i==4?.14:i==5?.1:i==6?.2:i==7?.06:.1;
  vec3 q=p-vec3(x*1.04,-1.03+h,z*1.04);
  float b=box(q,vec3(.36,h,.36),.015);
  if(i==0||i==1)b=min(b,box(q-vec3(0,h,0),vec3(.22,.12,.22),.015));
  if(i==4||i==6)b=min(b,box(q-vec3(.1,h,-.1),vec3(.16,.07,.16),.01));
  r=add(r,b,i==3||i==8?2.:0.);}
 vec3 g=p-vec3(0,-1.01,0);
 float w=min(box(g-vec3(-.52,0,1.),vec3(.08,.03,.53),.01),min(box(g-vec3(0,0,.52),vec3(.6,.03,.08),.01),box(g-vec3(.52,0,0),vec3(.08,.03,.6),.01)));
 r=add(r,w,1.);
 vec2 c=way(T*.22);r=add(r,min(box(p-vec3(c.x,-.88,c.y),vec3(.13,.09,.13),.03),box(p-vec3(c.x,-.77,c.y),vec3(.05,.05,.05),.02)),1.);
 vec3 t=p-vec3(.52,-.95+.12*H+.06*H*sin(T*4.),-.52);
 float k=clamp((t.y-.03)/1.15,0.,1.);
 float pin=(length(t-vec3(0,.03+1.15*k,0))-mix(.02,.4,k))*.85;
 vec3 e=t-vec3(0,1.2,0);e.xz*=rot(-YAW-yaw);
 float dot_=extrude(length(e.xy)-.17,e.z,.44,.03);
 r=add(r,pin,1.);
 return add(r,dot_,0.);}
