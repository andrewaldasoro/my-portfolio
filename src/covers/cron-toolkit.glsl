// An alarm clock, and the five fields of a cron expression.
#define YAW 0.42
#define PITCH 0.24
#define FLOOR -1.32
#define SIZE 1.66
#define CENTER -0.12

vec2 map(vec3 p){
 vec3 c=p-vec3(0,.05,-.15);
 float l=length(c.xy);
 vec2 r=vec2(extrude(l-.86,c.z,.3,.06),0.);
 r.x=max(r.x,-extrude(l-.72,c.z-.3,.1,.01));
 r=add(r,extrude(l-.72,c.z-.17,.04,.01),0.);
 float an=atan(c.y,c.x),s=.523599;float f=mod(an+s*.5,s)-s*.5;vec2 q=l*vec2(cos(f),sin(f));
 r=add(r,box(vec3(q-vec2(.6,0),c.z-.22),vec3(.055,.022,.03),.005),1.);
 vec3 h=c;h.xy*=rot(-T*2.4-.55);r=add(r,stick(h,vec3(0,0,.26),vec3(0,.5,.26),.034),1.);
 h=c;h.xy*=rot(-T*.5-2.);r=add(r,stick(h,vec3(0,0,.26),vec3(0,.33,.26),.045),1.);
 r=add(r,extrude(l-.075,c.z-.27,.06,.02),1.);
 vec3 b=c;b.xy*=rot(.09*H*sin(T*45.));b.x=abs(b.x);
 vec3 e=b-vec3(.5,.74,0);e.xy*=rot(.58);
 r=add(r,max(abs(length(e)-.34)-.03,-e.y+.02),2.);
 r=add(r,length(e-vec3(0,.38,0))-.06,1.);
 r=add(r,stick(b,vec3(0,.8,0),vec3(0,1.16,0),.035),1.);
 r=add(r,box(b-vec3(0,1.18,0),vec3(.13,.07,.08),.03),1.);
 r=add(r,stick(b,vec3(.5,-.68,0),vec3(.68,-1.27,0),.075),1.);
 vec3 a=p-vec3(0,-1.1,.95);float i=clamp(round(a.x/.52),-2.,2.);a.x-=i*.52;
 a.y-=H*.28*max(0.,sin(T*5.-i*.8));
 float w=9.;for(int j=0;j<3;j++){float t=float(j)*1.0472+1.5708;vec3 d=vec3(cos(t),sin(t),0)*.17;w=min(w,stick(a,-d,d,.05));}
 return add(r,w,1.);}
