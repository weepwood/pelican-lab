import { gearZ } from './transmission.js'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { createBike } from './model.js'
export function viewport(host, P) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  host.appendChild(r.domElement)
  r.setPixelRatio(Math.min(1.8, devicePixelRatio))
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 1, 5000),
    ctl = new OrbitControls(cam, r.domElement)
  ctl.enableDamping = true
  ctl.enablePan = false
  ctl.minDistance = 230
  ctl.maxDistance = 1580
  ctl.maxPolarAngle = Math.PI * 0.506
  const pm = new T.PMREMGenerator(r),
    room = new RoomEnvironment()
  scene.environment = pm.fromScene(room, 0.04).texture
  scene.environmentIntensity = 0.39
  room.dispose()
  pm.dispose()
  const sun = new T.DirectionalLight(0xfff7e9, 1.27)
  sun.position.set(210, 480, 235)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -280, right: 280, top: 300, bottom: -190, near: 1, far: 1300 })
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.62
  sun.shadow.bias = -0.00025
  const rim = new T.DirectionalLight(0xe5f3ff, 1.1)
  rim.position.set(-250, 200, -210)
  scene.add(sun, rim, new T.HemisphereLight(0xfffeff, 0xd9e1ed, 0.76))
  const plane = new T.Mesh(new T.PlaneGeometry(4500, 4500), new T.ShadowMaterial({ opacity: 0.12 }))
  plane.receiveShadow = true
  plane.rotation.x = -Math.PI / 2
  scene.add(plane)
  const grid = new T.Mesh(
    new T.PlaneGeometry(3600, 3600),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { shift: { value: new T.Vector2() }, angle: { value: 0 } },
      vertexShader:
        'varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 at; uniform vec2 shift; uniform float angle;
void main(){float c=cos(angle),s=sin(angle);vec2 p=(mat2(c,-s,s,c)*at+shift)/42.;vec2 g=abs(fract(p-.5)-.5)/fwidth(p);float line=1.-min(min(g.x,g.y),1.);gl_FragColor=vec4(.47,.59,.64,line*.27*(1.-smoothstep(120.,620.,length(at))));}`,
    }),
  )
  grid.rotation.x = -Math.PI / 2
  scene.add(grid)
  let bike,
    sh = []
  const cn = document.createElement('canvas')
  cn.width = cn.height = 128
  const ctx = cn.getContext('2d'),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#223743')
  grad.addColorStop(0.43, 'rgba(40,62,80,.5)')
  grad.addColorStop(1, 'rgba(43,65,78,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(cn)
  for (let i = 0; i < 3; i++) {
    let o = new T.Mesh(
      new T.PlaneGeometry(i ? 104 : 380, i ? 38 : 150),
      new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: i ? 0.28 : 0.11, depthWrite: false }),
    )
    o.rotation.x = -Math.PI / 2
    scene.add(o)
    sh.push(o)
  }
  let picked = null,
    cg = false,
    listener,
    start
  const canvas = r.domElement,
    ray = new T.Raycaster()
  canvas.addEventListener('pointerdown', (e) => {
    start = e.isPrimary ? [e.clientX, e.clientY] : null
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5 || e.button !== 0) return
    start = null
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      cam,
    )
    const hit = ray
      .intersectObject(bike.root, true)
      .find(({ object: o }) => bike.owners.has(o) && o.material.opacity > 0.5)
    if (hit) listener?.(bike.owners.get(hit.object), hit.point, e.clientX - rect.left, e.clientY - rect.top)
  })
  function rebuild() {
    bike?.dispose()
    bike = createBike(scene, P)
    bike.focus(picked, cg)
    bike.isolate(view === 'drive')
  }
  let ex = 0,
    goal = 0,
    cut = false,
    dist = 700,
    view = 'persp'
  function reset(v = 'persp') {
    view = v
    bike?.isolate(view === 'drive')
    if (view === 'drive') {
      ctl.target.set(28 - P.base / 2, P.radius + 9, gearZ)
      cam.position.copy(ctl.target).add(new T.Vector3(0, 0, Math.max(294, 340 / cam.aspect)))
      ctl.update()
      return
    }
    ctl.target.set(0, 119 + goal * 38, 0)
    let dir = {
      persp: [0.53, 0.21, 1],
      side: [0, 0.07, 1],
      front: [1, 0.08, 0.001],
      top: [0.01, 1, 0],
      back: [-1, 0.1, 0],
    }[v]
    cam.position.copy(ctl.target).addScaledVector(new T.Vector3(...dir).normalize(), dist * (1 + goal * 0.36))
    ctl.update()
  }
  function resize() {
    let w = host.clientWidth,
      h = host.clientHeight
    if (!h || !w) return
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    r.setSize(w, h)
    dist = Math.max(675, 790 / cam.aspect)
    reset(view)
  }
  new ResizeObserver(resize).observe(host)
  resize()
  rebuild()
  function draw(s) {
    ex += (goal - ex) * 0.13
    bike.pose(s, ex, cut)
    for (let i = 1; i <= 2; i++) sh[i].position.x = (i == 1 ? -1 : 1) * (P.base / 2 + ex * 50)
    // Position is measured at the rear contact, camera follows the wheelbase midpoint.
    grid.material.uniforms.shift.value.set(
      (s.x * 1000 + P.base * 0.5 * Math.cos(s.yaw)) % 42,
      (-s.z * 1000 - P.base * 0.5 * Math.sin(s.yaw)) % 42,
    )
    grid.material.uniforms.angle.value = s.yaw
    ctl.update()
    r.render(scene, cam)
  }
  return {
    rebuild,
    onPick(fn) {
      listener = fn
    },
    focus(id, show) {
      picked = id
      cg = show
      bike.focus(id, show)
    },
    reset,
    draw,
    explode(n) {
      goal = n
      reset(view)
    },
    cut(n) {
      cut = n
      bike.setCut(n)
    },
    grid(n) {
      grid.visible = n
    },
    files() {
      return bike.files()
    },
    photo: () => r.domElement.toDataURL(),
    rotate: (n) => (ctl.autoRotate = n),
  }
}
