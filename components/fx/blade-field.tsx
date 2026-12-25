"use client"

import * as React from "react"

import { useFrameLoop } from "@/hooks/use-frame-loop"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { cn } from "@/lib/utils"

const VERTEX = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`

// "rays" are shafts of light from above, "blades" stand on the ground.
const FRAGMENT = `
precision highp float;
uniform vec2 size; uniform float time; uniform vec2 mouse; uniform float rays;
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 uv=gl_FragCoord.xy/size.y;
  float ratio=size.x/size.y;
  vec3 deep=mix(vec3(.0,.17,.80),vec3(.012,.02,.055),rays);
  vec3 col=deep;
  for(int i=0;i<3;i++){
    float l=float(i);
    float count=mix(5.,8.,l/2.)+l*2.;
    float lean=uv.x-uv.y*.325;
    float drift=time*(.05+.035*l)*(l==1.?-1.:1.);
    float x=lean*count+drift+mouse.x*(.25+l*.3);
    float id=floor(x); float f=fract(x);
    float seed=hash(id+l*31.);
    float wave=.5+.5*sin(time*(.35+seed*.5)+seed*6.28);
    float near=exp(-pow((lean-(mouse.x*ratio-mouse.y*.325))*3.2,2.));
    float edge=smoothstep(.03,.05,f)*smoothstep(.97,.95,f);
    float shine=smoothstep(.16,.03,f);
    // Blades
    float h=.12+.5*seed*(.55+.45*wave)+near*.22-l*.04;
    float body=smoothstep(h+.003,h-.003,uv.y)*edge;
    float up=clamp(uv.y/max(h,.01),0.,1.);
    vec3 steel=mix(deep,vec3(.36,.52,1.),up*up*(.35+.3*l));
    steel+=shine*up*vec3(.35,.42,.6)+near*up*vec3(.1,.14,.25);
    col=mix(col,steel,body*(1.-rays)*(.5+.22*l));
    // Rays
    float shaft=edge*(.15+.85*seed*wave)*smoothstep(.12,1.25,uv.y+.25*seed);
    shaft*=.45+near*1.3;
    col+=rays*shaft*(vec3(.02,.09,.42)+shine*vec3(.12,.2,.5))*(.65-.12*l);
  }
  float sweep=fract(time*.07)*3.2-.8;
  float line=exp(-abs(uv.x-uv.y*.325-sweep*ratio*.6)*26.);
  col+=line*vec3(.12,.2,.5)*mix(.7,.5,rays)*smoothstep(0.,.5,uv.y);
  col+=(grain(gl_FragCoord.xy+fract(time))-.5)*.022;
  gl_FragColor=vec4(col,1.);
}`

interface Painter {
  gl: WebGLRenderingContext
  uniform: (name: string) => WebGLUniformLocation | null
}

function createPainter(canvas: HTMLCanvasElement): Painter | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false })
  const program = gl?.createProgram()
  if (!gl || !program) return null
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Blade field:", gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  // One triangle that covers everything.
  const corners = new Float32Array([-1, -1, 3, -1, -1, 3])
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(program, 0, "a")
  gl.vertexAttribPointer(
    gl.getAttribLocation(program, "a"),
    2,
    gl.FLOAT,
    false,
    0,
    0
  )
  return { gl, uniform: (name) => gl.getUniformLocation(program, name) }
}

/**
 * A field of light that follows the pointer. Without WebGL, the color behind
 * it stays.
 */
export function BladeField({
  look = "blades",
  className,
}: {
  look?: "blades" | "rays"
  className?: string
}) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const painter = React.useRef<Painter | null>(null)
  const pointer = React.useRef({ x: 0.6, y: 0.5, toX: 0.6, toY: 0.5 })
  const reduced = useReducedMotion()

  React.useEffect(() => {
    const move = (event: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect()
      if (!box?.width) return
      pointer.current.toX = (event.clientX - box.left) / box.width
      pointer.current.toY = 1 - (event.clientY - box.top) / box.height
    }
    window.addEventListener("pointermove", move, { passive: true })
    return () => window.removeEventListener("pointermove", move)
  }, [])

  const draw = React.useCallback(
    (seconds: number) => {
      const canvas = ref.current
      if (!canvas) return
      painter.current ??= createPainter(canvas)
      if (!painter.current) return
      const { gl, uniform } = painter.current
      // Soft shapes look the same at this size, and it saves battery.
      const scale = Math.min(window.devicePixelRatio, 1.25)
      const width = Math.round(canvas.clientWidth * scale)
      const height = Math.round(canvas.clientHeight * scale)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
      const at = pointer.current
      at.x += (at.toX - at.x) * 0.06
      at.y += (at.toY - at.y) * 0.06
      gl.uniform2f(uniform("size"), width, height)
      gl.uniform1f(uniform("time"), (seconds % 3600) + 40)
      gl.uniform2f(uniform("mouse"), at.x, at.y)
      gl.uniform1f(uniform("rays"), look === "rays" ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    [look]
  )
  useFrameLoop(ref, draw, reduced)

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 size-full",
        className
      )}
    />
  )
}
