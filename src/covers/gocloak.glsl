// A key among the members of its organization.
#define YAW 0.45
#define PITCH 0.42
#define FLOOR -1.32
#define SIZE 1.75
#define CENTER -0.33

float pawn(vec3 p){float y=clamp(p.y/.42,0.,1.);
 float b=(max(length(p.xz)-mix(.23,.09,sqrt(y)),max(p.y-.44,-p.y)))*.75;
 b=min(b,extrude(length(p.xz)-.25,p.y-.04,.05,.02));
 return min(b,length(p-vec3(0,.56,0))-.17);}
vec2 map(vec3 p){
 vec2 r=vec2(extrude(length(p.xz)-1.5,p.y+1.22,.09,.02),0.);
 r=add(r,extrude(length(p.xz)-.42,p.y+1.08,.07,.02),2.);
 vec3 k=p;k.xz*=rot(H*1.1*sin(T*1.6));k.y-=.1*H;
 float d=extrude(abs(length(k.xy-vec2(0,.82))-.36)-.13,k.z,.12,.04);
 d=min(d,extrude(length(k.xz)-.105,k.y+.27,.68,.02));
 d=min(d,extrude(length(k.xz)-.17,k.y-.3,.06,.02));
 d=min(d,box(k-vec3(.24,-.5,0),vec3(.2,.075,.075),.015));
 d=min(d,box(k-vec3(.29,-.76,0),vec3(.25,.075,.075),.015));
 r=add(r,d,0.);
 for(int i=0;i<3;i++){float a=float(i)*2.094+.52;vec3 q=p-vec3(cos(a)*1.02,-1.13+.12*H*abs(sin(T*4.+a)),sin(a)*1.02);r=add(r,pawn(q),1.);}
 return r;}
