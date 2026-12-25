// A radio tower and its waves over a town.
#define YAW 0.55
#define PITCH 0.42
#define FLOOR -1.32
#define SIZE 2.02
#define CENTER -0.33

float house(vec3 p,float s){p/=s;float b=box(p-vec3(0,.2,0),vec3(.22,.2,.26),.01);
 float f=max(max(abs(p.x)*.64+(p.y-.62)*.77,.36-p.y),abs(p.z)-.3);return min(b,f)*s;}
vec2 map(vec3 p){
 vec2 r=vec2(box(p-vec3(0,-1.22,0),vec3(1.5,.09,1.5),.04),0.);
 vec3 q=abs(p);q.y=p.y;if(q.x>q.z)q=q.zyx;
 float d=stick(q,vec3(.46,-1.14,.46),vec3(.07,.78,.07),.04);
 vec4 y=vec4(-1.1,-.5,.02,.42);vec4 w=.46-(y+1.14)*.2031;
 for(int i=0;i<3;i++){float a=y[i],b=y[i+1],u=w[i],v=w[i+1],m=mix(a,b,u/(u+v)),n=mix(u,v,u/(u+v));
  d=min(d,stick(q,vec3(0,b,v),vec3(v,b,v),.026));
  d=min(d,min(stick(q,vec3(u,a,u),vec3(0,m,n),.02),stick(q,vec3(0,m,n),vec3(v,b,v),.02)));}
 r=add(r,d,1.);
 r=add(r,stick(p,vec3(0,.72,0),vec3(0,1.,0),.04),1.);
 r=add(r,length(p-vec3(0,1.02,0))-.13,0.);
 float f=fract(T*.6);
 for(int i=0;i<3;i++){float a=.36+.32*(float(i)+f);
  r=add(r,length(vec2(length(p.xz)-a,p.y-1.02))-.03*smoothstep(1.34,1.1,a),2.);}
 vec3 h=p-vec3(-1.,-1.13,.75);h.xz*=rot(.2);r=add(r,house(h,1.),0.);
 h=p-vec3(1.02,-1.13,.85);h.xz*=rot(1.4);r=add(r,house(h,.85),0.);
 h=p-vec3(1.02,-1.13,-.85);r=add(r,house(h,1.05),0.);
 for(int i=0;i<4;i++){vec2 c=i==0?vec2(-.35,1.2):i==1?vec2(-1.2,-.1):i==2?vec2(1.2,.15):vec2(-.8,-1.);
  vec3 t=p-vec3(c.x,-1.13,c.y);r=add(r,max(dot(vec2(length(t.xz),t.y-.55),vec2(.93,.36)),.08-t.y),2.);r=add(r,stick(t,vec3(0),vec3(0,.1,0),.035),1.);}
 return r;}
