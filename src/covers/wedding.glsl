// Two linked rings, a diamond and hearts.
#define YAW 0.42
#define PITCH 0.3
#define FLOOR -0.92
#define SIZE 1.45
#define CENTER 0.16

float band(vec3 p,float R){return extrude(abs(length(p.xy)-R)-.075,p.z,.15,.05);}
vec2 map(vec3 p){
 p.x+=.12;p.y+=.12;
 vec3 a=p-vec3(-.45,0,0);
 vec2 r=vec2(band(a,.78),0.);
 vec3 b=p-vec3(.38,-.4,0);b.yz*=rot(1.15);
 r=add(r,band(b,.78),2.);
 vec3 g=a-vec3(0,1.12,0);g.xz*=rot(T*.9+.2);
 float an=atan(g.z,g.x),s=.785398;an=mod(an+s*.5,s)-s*.5;
 float l=length(g.xz);vec2 f=vec2(l*cos(an),g.y);
 float gem=max(max(dot(f,vec2(.72,.69))-.33,dot(f,vec2(.76,-.65))-.27),g.y-.2);
 r=add(r,gem*.9,0.);
 r=add(r,extrude(abs(length(a.xz)-.13)-.03,a.y-.87,.07,.02),0.);
 vec3 h=p-vec3(1.12,.42+.12*H+.05*sin(T*2.),-.1);h.xz*=rot(-.25);
 r=add(r,extrude(heart(h.xy/.62)*.62,h.z,.13,.06),1.);
 h=p-vec3(-1.62,.5+.2*H+.05*sin(T*2.+2.),0);h.xz*=rot(.4);
 return add(r,extrude(heart(h.xy/.36)*.36,h.z,.09,.04),1.);}
