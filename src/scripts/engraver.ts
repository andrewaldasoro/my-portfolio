// Draws the projects as engraved 3D objects. The page uses it for a cover that
// turns, and scripts/draw-covers.mjs for the still ones: keep it without
// imports, because that script runs this file as it is.

interface Scene {
  /** How the object is seen at rest, in radians. */
  yaw: number;
  pitch: number;
  /** Height of the ground, which only shows the shadow. */
  floor: number;
  /** Half of the height that fits in the cover, and its middle. */
  size: number;
  center: number;
  /**
   * `map` gives the distance to the object, and what it is made of: 0 is
   * paper, 1 is ink, 2 is between them. H goes from 0 to 1 while the visitor
   * points at it, and T is for how many seconds they did.
   */
  model: string;
}

export interface View {
  slug: string;
  /** Added to the angles at rest. */
  yaw: number;
  pitch: number;
  /** H and T of the models. */
  hover: number;
  time: number;
}

export interface Size {
  /** CSS pixels: the lines are as thin on every cover. */
  width: number;
  height: number;
  /** Pixels drawn per CSS pixel. */
  ratio: number;
}

const SHAPES = `#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform float yaw,pitch,H,T;out vec4 o;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float ext(float d,float z,float h,float e){vec2 w=vec2(d+e,abs(z)-h+e);return min(max(w.x,w.y),0.)+length(max(w,0.))-e;}
float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float heart(vec2 p){p.x=abs(p.x);vec2 a=p-vec2(.25,.75),b=p-vec2(0,1),c=p-.5*max(p.x+p.y,0.);if(p.y+p.x>1.)return length(a)-.35355;return sqrt(min(dot(b,b),dot(c,c)))*sign(p.x-p.y);}
vec2 U(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
`;

export const scenes: Record<string, Scene> = {
  // A window with the selection lifted out of it.
  "quick-snip": {
    yaw: 0.5,
    pitch: 0.3,
    floor: -1.32,
    size: 1.6,
    center: -0.1,
    model: `vec2 map(vec3 p){
 vec2 c=vec2(.08,-.17),h=vec2(.92,.52);vec2 s=p.xy-c;
 float hole=rr(s,h+.03,.02);
 vec2 r=vec2(max(ext(rr(p.xy,vec2(1.6,1.08),.16),p.z,.1,.02),-hole),0.);
 r=U(r,ext(rr(p.xy,vec2(1.5,1.),.1),p.z+.07,.02,.01),2.);
 r=U(r,max(ext(rr(p.xy-vec2(0,.87),vec2(1.6,.21),.16),p.z-.05,.11,.02),-(p.y-.7)),0.);
 vec3 d=p-vec3(-1.32,.88,.17);d.x-=.2*clamp(round(d.x/.2),0.,2.);
 r=U(r,ext(length(d.xy)-.06,d.z,.04,.015),1.);
 float z=p.z-.42-.4*H;
 r=U(r,ext(rr(s,h,.02),z,.07,.015),0.);
 vec2 q=abs(s);vec3 k=vec3(.085);
 float g=min(box(vec3(q-h,z),k,.012),min(box(vec3(q.x-h.x,q.y,z),k,.012),box(vec3(q.x,q.y-h.y,z),k,.012)));
 r=U(r,g,1.);
 vec3 a=vec3(s,z-.09);
 float w=9.;vec3 u=vec3(.55,-.32,0);for(int i=1;i<8;i++){float t=float(i)/7.;vec3 v=vec3(mix(mix(.55,.38,t),mix(.38,-.42,t),t),mix(mix(-.32,.17,t),.17,t),0);w=min(w,cap(a,u,v,.05));u=v;}
 w=min(w,min(cap(a,vec3(-.42,.17,0),vec3(-.2,.34,0),.05),cap(a,vec3(-.42,.17,0),vec3(-.24,-.04,0),.05)));
 return U(r,w,1.);}`,
  },
  // Two linked rings, a diamond and hearts.
  wedding: {
    yaw: 0.42,
    pitch: 0.3,
    floor: -0.92,
    size: 1.45,
    center: 0.16,
    model: `float band(vec3 p,float R){return ext(abs(length(p.xy)-R)-.075,p.z,.15,.05);}
vec2 map(vec3 p){
 p.x+=.12;p.y+=.12;
 vec3 a=p-vec3(-.45,0,0);
 vec2 r=vec2(band(a,.78),0.);
 vec3 b=p-vec3(.38,-.4,0);b.yz*=rot(1.15);
 r=U(r,band(b,.78),2.);
 vec3 g=a-vec3(0,1.12,0);g.xz*=rot(T*.9+.2);
 float an=atan(g.z,g.x),s=.785398;an=mod(an+s*.5,s)-s*.5;
 float l=length(g.xz);vec2 f=vec2(l*cos(an),g.y);
 float gem=max(max(dot(f,vec2(.72,.69))-.33,dot(f,vec2(.76,-.65))-.27),g.y-.2);
 r=U(r,gem*.9,0.);
 r=U(r,ext(abs(length(a.xz)-.13)-.03,a.y-.87,.07,.02),0.);
 vec3 h=p-vec3(1.12,.42+.12*H+.05*sin(T*2.),-.1);h.xz*=rot(-.25);
 r=U(r,ext(heart(h.xy/.62)*.62,h.z,.13,.06),1.);
 h=p-vec3(-1.62,.5+.2*H+.05*sin(T*2.+2.),0);h.xz*=rot(.4);
 return U(r,ext(heart(h.xy/.36)*.36,h.z,.09,.04),1.);}`,
  },
  // A key among the members of its organization.
  gocloak: {
    yaw: 0.45,
    pitch: 0.42,
    floor: -1.32,
    size: 1.75,
    center: -0.33,
    model: `float pawn(vec3 p){float y=clamp(p.y/.42,0.,1.);
 float b=(max(length(p.xz)-mix(.23,.09,sqrt(y)),max(p.y-.44,-p.y)))*.75;
 b=min(b,ext(length(p.xz)-.25,p.y-.04,.05,.02));
 return min(b,length(p-vec3(0,.56,0))-.17);}
vec2 map(vec3 p){
 vec2 r=vec2(ext(length(p.xz)-1.5,p.y+1.22,.09,.02),0.);
 r=U(r,ext(length(p.xz)-.42,p.y+1.08,.07,.02),2.);
 vec3 k=p;k.xz*=rot(H*1.1*sin(T*1.6));k.y-=.1*H;
 float d=ext(abs(length(k.xy-vec2(0,.82))-.36)-.13,k.z,.12,.04);
 d=min(d,ext(length(k.xz)-.105,k.y+.27,.68,.02));
 d=min(d,ext(length(k.xz)-.17,k.y-.3,.06,.02));
 d=min(d,box(k-vec3(.24,-.5,0),vec3(.2,.075,.075),.015));
 d=min(d,box(k-vec3(.29,-.76,0),vec3(.25,.075,.075),.015));
 r=U(r,d,0.);
 for(int i=0;i<3;i++){float a=float(i)*2.094+.52;vec3 q=p-vec3(cos(a)*1.02,-1.13+.12*H*abs(sin(T*4.+a)),sin(a)*1.02);r=U(r,pawn(q),1.);}
 return r;}`,
  },
  // An alarm clock, and the five fields of a cron expression.
  "cron-toolkit": {
    yaw: 0.42,
    pitch: 0.24,
    floor: -1.32,
    size: 1.66,
    center: -0.12,
    model: `vec2 map(vec3 p){
 vec3 c=p-vec3(0,.05,-.15);
 float l=length(c.xy);
 vec2 r=vec2(ext(l-.86,c.z,.3,.06),0.);
 r.x=max(r.x,-ext(l-.72,c.z-.3,.1,.01));
 r=U(r,ext(l-.72,c.z-.17,.04,.01),0.);
 float an=atan(c.y,c.x),s=.523599;float f=mod(an+s*.5,s)-s*.5;vec2 q=l*vec2(cos(f),sin(f));
 r=U(r,box(vec3(q-vec2(.6,0),c.z-.22),vec3(.055,.022,.03),.005),1.);
 vec3 h=c;h.xy*=rot(-T*2.4-.55);r=U(r,cap(h,vec3(0,0,.26),vec3(0,.5,.26),.034),1.);
 h=c;h.xy*=rot(-T*.5-2.);r=U(r,cap(h,vec3(0,0,.26),vec3(0,.33,.26),.045),1.);
 r=U(r,ext(l-.075,c.z-.27,.06,.02),1.);
 vec3 b=c;b.xy*=rot(.09*H*sin(T*45.));b.x=abs(b.x);
 vec3 e=b-vec3(.5,.74,0);e.xy*=rot(.58);
 r=U(r,max(abs(length(e)-.34)-.03,-e.y+.02),2.);
 r=U(r,length(e-vec3(0,.38,0))-.06,1.);
 r=U(r,cap(b,vec3(0,.8,0),vec3(0,1.16,0),.035),1.);
 r=U(r,box(b-vec3(0,1.18,0),vec3(.13,.07,.08),.03),1.);
 r=U(r,cap(b,vec3(.5,-.68,0),vec3(.68,-1.27,0),.075),1.);
 vec3 a=p-vec3(0,-1.1,.95);float i=clamp(round(a.x/.52),-2.,2.);a.x-=i*.52;
 a.y-=H*.28*max(0.,sin(T*5.-i*.8));
 float w=9.;for(int j=0;j<3;j++){float t=float(j)*1.0472+1.5708;vec3 d=vec3(cos(t),sin(t),0)*.17;w=min(w,cap(a,-d,d,.05));}
 return U(r,w,1.);}`,
  },
  // A radio tower and its waves over a town.
  blinq: {
    yaw: 0.55,
    pitch: 0.42,
    floor: -1.32,
    size: 1.85,
    center: -0.33,
    model: `float house(vec3 p,float s){p/=s;float b=box(p-vec3(0,.2,0),vec3(.22,.2,.26),.01);
 float f=max(max(abs(p.x)*.64+(p.y-.62)*.77,.36-p.y),abs(p.z)-.3);return min(b,f)*s;}
vec2 map(vec3 p){
 vec2 r=vec2(box(p-vec3(0,-1.22,0),vec3(1.5,.09,1.5),.04),0.);
 vec3 q=abs(p);q.y=p.y;if(q.x>q.z)q=q.zyx;
 float d=cap(q,vec3(.46,-1.14,.46),vec3(.07,.78,.07),.04);
 vec4 y=vec4(-1.1,-.5,.02,.42);vec4 w=.46-(y+1.14)*.2031;
 for(int i=0;i<3;i++){float a=y[i],b=y[i+1],u=w[i],v=w[i+1],m=mix(a,b,u/(u+v)),n=mix(u,v,u/(u+v));
  d=min(d,cap(q,vec3(0,b,v),vec3(v,b,v),.026));
  d=min(d,min(cap(q,vec3(u,a,u),vec3(0,m,n),.02),cap(q,vec3(0,m,n),vec3(v,b,v),.02)));}
 r=U(r,d,1.);
 r=U(r,cap(p,vec3(0,.72,0),vec3(0,1.,0),.04),1.);
 r=U(r,length(p-vec3(0,1.02,0))-.13,0.);
 float f=fract(T*.6);
 for(int i=0;i<3;i++){float a=.36+.32*(float(i)+f);
  r=U(r,length(vec2(length(p.xz)-a,p.y-1.02))-.03*smoothstep(1.34,1.1,a),2.);}
 vec3 h=p-vec3(-1.,-1.13,.75);h.xz*=rot(.2);r=U(r,house(h,1.),0.);
 h=p-vec3(1.02,-1.13,.85);h.xz*=rot(1.4);r=U(r,house(h,.85),0.);
 h=p-vec3(1.02,-1.13,-.85);r=U(r,house(h,1.05),0.);
 for(int i=0;i<4;i++){vec2 c=i==0?vec2(-.35,1.2):i==1?vec2(-1.2,-.1):i==2?vec2(1.2,.15):vec2(-.8,-1.);
  vec3 t=p-vec3(c.x,-1.13,c.y);r=U(r,max(dot(vec2(length(t.xz),t.y-.55),vec2(.93,.36)),.08-t.y),2.);r=U(r,cap(t,vec3(0),vec3(0,.1,0),.035),1.);}
 return r;}`,
  },
  // A city, and the route of a responder to the incident.
  "emergency-dispatch": {
    yaw: 0.5,
    pitch: 0.72,
    floor: -1.2,
    size: 1.8,
    center: -0.5,
    model: `vec2 way(float t){t=fract(t)*4.;vec2 a=vec2(-.52,1.45),b=vec2(-.52,.52),c=vec2(.52,.52),d=vec2(.52,-.52);
 return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):d;}
vec2 map(vec3 p){
 vec2 r=vec2(box(p-vec3(0,-1.11,0),vec3(1.6,.08,1.6),.03),0.);
 for(int i=0;i<9;i++){float x=float(i%3)-1.,z=float(i/3)-1.;
  float h=i==0?.6:i==1?.42:i==2?.26:i==3?.36:i==4?.14:i==5?.1:i==6?.2:i==7?.06:.1;
  vec3 q=p-vec3(x*1.04,-1.03+h,z*1.04);
  float b=box(q,vec3(.36,h,.36),.015);
  if(i==0||i==1)b=min(b,box(q-vec3(0,h,0),vec3(.22,.12,.22),.015));
  if(i==4||i==6)b=min(b,box(q-vec3(.1,h,-.1),vec3(.16,.07,.16),.01));
  r=U(r,b,i==3||i==8?2.:0.);}
 vec3 g=p-vec3(0,-1.01,0);
 float w=min(box(g-vec3(-.52,0,1.),vec3(.08,.03,.53),.01),min(box(g-vec3(0,0,.52),vec3(.6,.03,.08),.01),box(g-vec3(.52,0,0),vec3(.08,.03,.6),.01)));
 r=U(r,w,1.);
 vec2 c=way(T*.22);r=U(r,min(box(p-vec3(c.x,-.88,c.y),vec3(.13,.09,.13),.03),box(p-vec3(c.x,-.77,c.y),vec3(.05,.05,.05),.02)),1.);
 vec3 t=p-vec3(.52,-.95+.12*H+.06*H*sin(T*4.),-.52);
 float k=clamp((t.y-.03)/1.15,0.,1.);
 float pin=(length(t-vec3(0,.03+1.15*k,0))-mix(.02,.4,k))*.85;
 vec3 e=t-vec3(0,1.2,0);e.xz*=rot(-yaw);
 float dot_=ext(length(e.xy)-.17,e.z,.44,.03);
 r=U(r,pin,1.);
 return U(r,dot_,0.);}`,
  },
};

// Follows a ray from each pixel to the object, then writes the direction of its
// surface, how far it is, and its material plus its light.
const MARCH = `vec2 M(vec3 p){p.xz*=rot(yaw);return map(p);}
void main(){
 vec2 u=(gl_FragCoord.xy*2.-R)/R.y*SZ;u.y+=CY;
 float c=cos(pitch),s=sin(pitch);
 mat3 C=mat3(1,0,0, 0,c,-s, 0,s,c);
 vec3 ro=C*vec3(u,5.),rd=C*vec3(0,0,-1),L=normalize(vec3(-.5,.85,.95));
 float t=1.5,m=-1.;
 for(int i=0;i<130;i++){vec2 h=M(ro+rd*t);if(h.x<.0012){m=h.y;break;}t+=h.x*.85;if(t>9.)break;}
 vec3 p,n;
 if(m<0.){t=(FY-ro.y)/rd.y;p=ro+rd*t;n=vec3(0,1,0);}
 else{p=ro+rd*t;vec2 e=vec2(1,-1)*.0012;n=normalize(e.xyy*M(p+e.xyy).x+e.yyx*M(p+e.yyx).x+e.yxy*M(p+e.yxy).x+e.xxx*M(p+e.xxx).x);}
 float sh=1.,k=.03;
 for(int i=0;i<34;i++){float h=M(p+n*.012+L*k).x;sh=min(sh,9.*h/k);k+=clamp(h,.025,.2);if(sh<.01||k>4.)break;}
 sh=clamp(sh,0.,1.);
 float ao=0.;for(int i=1;i<5;i++){float d=.06*float(i);ao+=(d-M(p+n*d).x)/float(i);}
 ao=clamp(1.-1.7*ao,0.,1.);
 float l=m<0.?mix(sh,1.,smoothstep(1.7,2.9,length(p.xz)))*mix(.8,1.,ao)
  :(.26+.14*n.y)*ao+.72*max(dot(n,L),0.)*sh;
 vec3 v=transpose(C)*n;
 o=vec4(v.xy,m<0.?99.:t,m+1.+clamp(l,0.,.99));}`;

// Turns that into ink: a line where the surface breaks, and hatching that gets
// thicker in the shade. ink is 0 or 1, and paper how solid the object is.
const ENGRAVE = `#version 300 es
precision highp float;
uniform highp sampler2D G;uniform float px,ink,paper;out vec4 o;
vec3 N(vec4 a){return vec3(a.xy,sqrt(max(0.,1.-dot(a.xy,a.xy))));}
vec4 at(vec2 d){return texelFetch(G,clamp(ivec2(gl_FragCoord.xy+d),ivec2(0),textureSize(G,0)-1),0);}
float edge(vec4 a,vec2 d){
 vec4 b=at(d),c=at(-d);
 if(a.z>50.)return 0.;if(b.z>50.||c.z>50.)return 1.;
 return max(max(step(.05,abs(b.z+c.z-2.*a.z)),step(dot(N(b),N(c)),.82)),step(.5,abs(floor(b.w)-floor(c.w))));}
float hatch(float x,float k,float soft){return smoothstep(1.-k-soft,1.-k+soft,abs(fract(x)-.5)*2.);}
void main(){
 vec4 a=at(vec2(0));vec2 f=gl_FragCoord.xy/px;
 float l=fract(a.w),m=floor(a.w)-1.,w=.7*px,line=0.;
 bool hit=a.z<50.;
 if(!hit){float k=(1.-l)*.42;if(k>.06)line=hatch(f.y/4.,k,.12)*.8;}
 else{
  float tone=clamp(l*1.12,0.,1.)*(m>1.5?.62:1.),k=1.-smoothstep(.06,.7,tone);
  if(m==1.)k=1.2-.62*smoothstep(.2,.42,.02+.42*l*l);
  if(k>.05)line=hatch((f.x+f.y)/5.2,k,.14);
  if(k>.72&&k<1.)line=max(line,smoothstep(.72,.9,abs(fract((f.x-f.y)/5.2)-.5)*2.)*.9);}
 line=max(line,max(edge(a,vec2(w,0)),edge(a,vec2(0,w))));
 float p=hit?paper*(1.-line):0.;
 o=vec4(vec3(ink*line+(1.-ink)*p),line+p);}`;

const VERTEX = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1);}`;

/** With a decimal point, as GLSL needs. */
const float = (n: number) => n.toFixed(3);

/** Null where the browser cannot draw them, or would freeze while it prepares. */
export function createEngraver() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false });
  const parallel = gl?.getExtension("KHR_parallel_shader_compile");
  if (!gl || !parallel || !gl.getExtension("EXT_color_buffer_float"))
    return null;

  const compile = (fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) continue; // Only when the context is lost.
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
  };
  const programs = new Map<string, WebGLProgram>();
  const engrave = compile(ENGRAVE);
  const surface = gl.createTexture();
  const frame = gl.createFramebuffer();
  let surfaceSize = "";

  const model = (slug: string) => {
    const known = programs.get(slug);
    const scene = scenes[slug];
    if (known || !scene) return known;
    const program = compile(
      `${SHAPES}
#define FY ${float(scene.floor)}
#define SZ ${float(scene.size)}
#define CY ${float(scene.center)}
${scene.model}
${MARCH}`,
    );
    programs.set(slug, program);
    return program;
  };
  const done = (program: WebGLProgram) =>
    gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR);
  const works = (program: WebGLProgram) =>
    gl.getProgramParameter(program, gl.LINK_STATUS);

  return {
    /** Starts to prepare a cover. Undefined until it is known if it works. */
    ready(slug: string): boolean | undefined {
      const program = model(slug);
      if (!program || gl.isContextLost()) return false;
      if (!done(program) || !done(engrave)) return undefined;
      return works(program) && works(engrave);
    },

    /** Its result is to be copied right away: the next cover replaces it. */
    draw(view: View, size: Size, ink: 0 | 1, paper: number): HTMLCanvasElement {
      const width = Math.round(size.width * size.ratio);
      const height = Math.round(size.height * size.ratio);
      const program = model(view.slug);
      const scene = scenes[view.slug];
      if (!program || !scene) return canvas;

      if (surfaceSize !== `${width} ${height}`) {
        surfaceSize = `${width} ${height}`;
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
        gl.bindTexture(gl.TEXTURE_2D, surface);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA16F,
          width,
          height,
          0,
          gl.RGBA,
          gl.HALF_FLOAT,
          null,
        );
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D, filter, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          surface,
          0,
        );
      }

      const pass = (
        target: WebGLFramebuffer | null,
        used: WebGLProgram,
        values: Record<string, number>,
      ) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.useProgram(used);
        for (const [name, value] of Object.entries(values))
          gl.uniform1f(gl.getUniformLocation(used, name), value);
        gl.uniform2f(gl.getUniformLocation(used, "R"), width, height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      pass(frame, program, {
        yaw: scene.yaw + view.yaw,
        pitch: scene.pitch + view.pitch,
        H: view.hover,
        T: view.time,
      });
      pass(null, engrave, { px: size.ratio, ink, paper });
      return canvas;
    },
  };
}
