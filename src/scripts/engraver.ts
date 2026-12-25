// Draws the projects as engraved 3D objects. The page uses it for a cover that
// turns, and scripts/draw-covers.mjs for the still ones: keep it without
// imports, because that script runs this file as it is.

export interface View {
  /** A file of src/covers/. */
  model: string;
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
float stick(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float extrude(float d,float z,float h,float e){vec2 w=vec2(d+e,abs(z)-h+e);return min(max(w.x,w.y),0.)+length(max(w,0.))-e;}
float rect(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float heart(vec2 p){p.x=abs(p.x);vec2 a=p-vec2(.25,.75),b=p-vec2(0,1),c=p-.5*max(p.x+p.y,0.);if(p.y+p.x>1.)return length(a)-.35355;return sqrt(min(dot(b,b),dot(c,c)))*sign(p.x-p.y);}
vec2 add(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
`;

// Follows a ray from each pixel to the object, then writes the direction of its
// surface, how far it is, and its material plus its light.
const MARCH = `vec2 M(vec3 p){p.xz*=rot(YAW+yaw);return map(p);}
void main(){
 vec2 u=(gl_FragCoord.xy*2.-R)/R.y*SIZE;u.y+=CENTER;
 float c=cos(PITCH+pitch),s=sin(PITCH+pitch);
 mat3 C=mat3(1,0,0, 0,c,-s, 0,s,c);
 vec3 ro=C*vec3(u,5.),rd=C*vec3(0,0,-1),L=normalize(vec3(-.5,.85,.95));
 float t=1.5,m=-1.;
 for(int i=0;i<130;i++){vec2 h=M(ro+rd*t);if(h.x<.0012){m=h.y;break;}t+=h.x*.85;if(t>9.)break;}
 vec3 p,n;
 if(m<0.){t=(FLOOR-ro.y)/rd.y;p=ro+rd*t;n=vec3(0,1,0);}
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

  const prepare = (model: string) => {
    const known = programs.get(model);
    if (known) return known;
    // Mistakes are reported with their line in the file of the model.
    const program = compile(`${SHAPES}#line 1\n${model}${MARCH}`);
    programs.set(model, program);
    return program;
  };
  const done = (program: WebGLProgram) =>
    gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR);
  const works = (program: WebGLProgram) =>
    gl.getProgramParameter(program, gl.LINK_STATUS);

  return {
    /** Starts to prepare a cover. Undefined until it is known if it works. */
    ready(model: string): boolean | undefined {
      if (gl.isContextLost()) return false;
      const program = prepare(model);
      if (!done(program) || !done(engrave)) return undefined;
      return works(program) && works(engrave);
    },

    /** Its result is to be copied right away: the next cover replaces it. */
    draw(view: View, size: Size, ink: 0 | 1, paper: number): HTMLCanvasElement {
      const width = Math.round(size.width * size.ratio);
      const height = Math.round(size.height * size.ratio);
      const program = prepare(view.model);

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
        yaw: view.yaw,
        pitch: view.pitch,
        H: view.hover,
        T: view.time,
      });
      pass(null, engrave, { px: size.ratio, ink, paper });
      return canvas;
    },
  };
}
