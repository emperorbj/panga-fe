import type { Severity } from "@/lib/api/types"

export type BlockState =
  "waiting" | "checking" | "ok" | "skipped" | "found" | "fixed"

export interface CityBlock {
  id: string
  label: string
  state: BlockState
  severity?: Severity
  /** What the label says under the path. */
  note?: string
}

interface Building extends CityBlock {
  column: number
  row: number
  height: number
  speed: number
  color: string
  before: string
  /** From 0 to 1, while the color changes. */
  mix: number
  x: number
  y: number
}

interface Ring {
  x: number
  y: number
  age: number
  color: string
}

interface Shard extends Ring {
  vx: number
  vy: number
  turn: number
}

// How high a block stands, compared to its width.
const HEIGHTS: Record<BlockState, number> = {
  waiting: 0.12,
  checking: 0.5,
  ok: 0.28,
  skipped: 0.05,
  found: 0.8,
  fixed: 0.34,
}
const FOUND_HEIGHTS: Record<Severity, number> = {
  CRITICAL: 1.35,
  HIGH: 1.05,
  MEDIUM: 0.8,
  LOW: 0.6,
  INFO: 0.42,
}
const FOOTPRINT = 0.84

/** Draws an API as a city, seen from above. Knows nothing about React. */
export class CityScene {
  private readonly context: CanvasRenderingContext2D
  private buildings: Building[] = []
  private rings: Ring[] = []
  private shards: Shard[] = []
  private colors: Record<string, string> = {}
  private isDark = true
  private width = 0
  private height = 0
  private tile = 40
  private pointer: { x: number; y: number } | null = null
  private scanner = { x: 0, y: 0, alpha: 0 }

  activeId: string | null = null

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext("2d")!
    this.readColors()
  }

  /** Again after the theme changes. */
  readColors() {
    const style = getComputedStyle(this.canvas)
    const read = (name: string) => style.getPropertyValue(`--${name}`).trim()
    this.isDark = this.canvas.closest(".dark") !== null
    this.colors = {
      waiting: this.isDark ? "#2a3347" : "#d3d9e6",
      skipped: this.isDark ? "#1c2230" : "#e6e9f0",
      checking: this.isDark ? "#8fb0ff" : "#4f7bff",
      ok: this.isDark ? "#2f5cff" : "#3b66f5",
      fixed: read("good"),
      CRITICAL: read("critical"),
      HIGH: read("high"),
      MEDIUM: read("medium"),
      LOW: read("low"),
      INFO: read("info"),
    }
    for (const building of this.buildings) {
      building.color = this.colorOf(building)
      building.mix = 1
    }
  }

  setBlocks(blocks: CityBlock[]) {
    const known = new Map(this.buildings.map((item) => [item.id, item]))
    const columns = Math.max(1, Math.ceil(Math.sqrt(blocks.length * 1.25)))
    this.buildings = blocks.map((block, index) => {
      const color = this.colorOf(block)
      const old = known.get(block.id)
      const building: Building = {
        height: 0,
        speed: 0,
        color,
        before: color,
        mix: 1,
        x: 0,
        y: 0,
        ...old,
        ...block,
        column: index % columns,
        row: Math.floor(index / columns),
      }
      if (old && old.color !== color) {
        building.before = old.color
        building.color = color
        building.mix = 0
      }
      if (old && old.state !== block.state) this.celebrate(building)
      return building
    })
    this.layOut()
  }

  setPointer(pointer: { x: number; y: number } | null) {
    this.pointer = pointer
  }

  /** The block at a point, or null. The ones in front win. */
  find(x: number, y: number): string | null {
    const half = (this.tile * FOOTPRINT) / 2
    for (const item of this.inOrder().reverse()) {
      const side = Math.abs(x - item.x) / half
      const slope = ((1 - side) * half) / 2
      const top = item.y - item.height * this.tile
      if (side <= 1 && y >= top - slope && y <= item.y + slope) return item.id
    }
    return null
  }

  /** Where the label of a block goes. */
  anchor(id: string): { x: number; y: number } | null {
    const item = this.buildings.find((building) => building.id === id)
    return item
      ? { x: item.x, y: item.y - (item.height + 0.32) * this.tile }
      : null
  }

  draw(seconds: number, delta: number, still: boolean) {
    this.resize()
    const { context: c } = this
    c.clearRect(0, 0, this.width, this.height)
    this.drawGround()

    const order = this.inOrder()
    for (const item of order) this.move(item, seconds, delta, still)
    for (const item of order) this.drawGlow(item)
    this.drawRings(delta)
    for (const item of order) this.drawBuilding(item)
    this.drawScanner(seconds, delta, still)
    this.drawShards(delta)
  }

  private colorOf({ state, severity }: CityBlock): string {
    return this.colors[state === "found" ? (severity ?? "INFO") : state]
  }

  private inOrder() {
    return [...this.buildings].sort(
      (a, b) => a.column + a.row - b.column - b.row
    )
  }

  private resize() {
    const { clientWidth, clientHeight } = this.canvas
    const scale = Math.min(window.devicePixelRatio, 2)
    const width = Math.round(clientWidth * scale)
    const height = Math.round(clientHeight * scale)
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }
    this.context.setTransform(scale, 0, 0, scale, 0, 0)
    if (this.width !== clientWidth || this.height !== clientHeight) {
      this.width = clientWidth
      this.height = clientHeight
      this.layOut()
    }
  }

  private layOut() {
    if (!this.width || this.buildings.length === 0) return
    const columns = Math.max(...this.buildings.map((item) => item.column)) + 1
    const rows = Math.max(...this.buildings.map((item) => item.row)) + 1
    const across = columns + rows
    this.tile = Math.min(
      (this.width * 0.96) / (across / 2),
      this.height / (across / 4 + 1.8),
      120
    )
    const { tile } = this
    const left = this.width / 2 - ((columns - rows) * tile) / 4
    const ground = (across * tile) / 4
    const top = (this.height - ground - tile * 1.8) / 2 + tile * 1.6
    for (const item of this.buildings) {
      item.x = left + ((item.column - item.row) * tile) / 2
      item.y = top + ((item.column + item.row + 1) * tile) / 4
    }
  }

  private move(item: Building, seconds: number, delta: number, still: boolean) {
    let target =
      item.state === "found"
        ? FOUND_HEIGHTS[item.severity ?? "INFO"]
        : HEIGHTS[item.state]
    if (still) {
      item.height = target
      item.mix = 1
      return
    }
    target +=
      0.035 * Math.sin(seconds * 1.5 + (item.column + item.row * 0.7) * 0.75)
    if (this.pointer) {
      const dx = (this.pointer.x - item.x) / this.tile
      const dy = ((this.pointer.y - item.y) / this.tile) * 2
      target += 0.3 * Math.exp(-(dx * dx + dy * dy) / 1.6)
    }
    item.speed += ((target - item.height) * 130 - item.speed * 13) * delta
    item.height = Math.max(0.02, item.height + item.speed * delta)
    item.mix = Math.min(1, item.mix + delta * 4)
  }

  /** A shock wave, and pieces when something was found or fixed. */
  private celebrate({ x, y, state, color }: Building) {
    if (state === "waiting" || state === "checking" || state === "skipped") {
      return
    }
    this.rings.push({ x, y, age: 0, color })
    if (state === "ok") return
    for (let index = 0; index < 14; index++) {
      this.shards.push({
        x,
        y: y - this.tile * 0.7,
        age: 0,
        color,
        vx: (Math.random() - 0.5) * this.tile * 5,
        vy: -(1.4 + Math.random() * 3) * this.tile,
        turn: Math.random() * 6,
      })
    }
  }

  private face(points: [number, number][]) {
    const { context: c } = this
    c.beginPath()
    points.forEach(([x, y], index) => (index ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.closePath()
  }

  private fill(color: string, shade: number) {
    const { context: c } = this
    c.fillStyle = color
    c.fill()
    if (shade > 0) {
      c.fillStyle = `rgba(4,8,26,${shade})`
      c.fill()
    }
  }

  private drawGround() {
    const { context: c, tile } = this
    c.lineWidth = 1
    c.strokeStyle = this.isDark ? "rgba(140,165,255,.1)" : "rgba(30,50,120,.1)"
    for (const { x, y } of this.buildings) {
      this.face([
        [x, y - tile / 4],
        [x + tile / 2, y],
        [x, y + tile / 4],
        [x - tile / 2, y],
      ])
      c.stroke()
    }
  }

  private drawGlow({ x, y, state, color }: Building) {
    if (state !== "found" && state !== "checking" && state !== "fixed") return
    const { context: c, tile } = this
    const size = tile * (state === "found" ? 1.7 : 1.1)
    c.save()
    c.translate(x, y)
    c.scale(1, 0.5)
    const light = c.createRadialGradient(0, 0, 0, 0, 0, size)
    light.addColorStop(0, color)
    light.addColorStop(1, "rgba(0,0,0,0)")
    c.globalAlpha = this.isDark ? 0.42 : 0.24
    c.fillStyle = light
    c.beginPath()
    c.arc(0, 0, size, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }

  private drawBuilding(item: Building) {
    if (item.mix < 1) {
      this.drawPrism(item, item.before, 1)
      this.drawPrism(item, item.color, item.mix)
    } else {
      this.drawPrism(item, item.color, 1)
    }
  }

  private drawPrism(item: Building, color: string, alpha: number) {
    const { context: c, tile, isDark } = this
    const { x, y } = item
    const w = (tile * FOOTPRINT) / 2
    const d = w / 2
    const top = y - item.height * tile
    c.globalAlpha = alpha
    this.face([
      [x - w, top],
      [x, top + d],
      [x, y + d],
      [x - w, y],
    ])
    this.fill(color, isDark ? 0.42 : 0.14)
    this.face([
      [x + w, top],
      [x, top + d],
      [x, y + d],
      [x + w, y],
    ])
    this.fill(color, isDark ? 0.62 : 0.3)
    this.face([
      [x, top - d],
      [x + w, top],
      [x, top + d],
      [x - w, top],
    ])
    this.fill(color, 0)
    c.strokeStyle = isDark ? "rgba(255,255,255,.28)" : "rgba(255,255,255,.75)"
    c.lineWidth = 1
    c.stroke()
    c.globalAlpha = 1
  }

  /** The blade that flies over the city, with a beam on the block it checks. */
  private drawScanner(seconds: number, delta: number, still: boolean) {
    const { context: c, tile, scanner } = this
    const target = this.buildings.find(({ id }) => id === this.activeId)
    const isAway = scanner.alpha < 0.01
    scanner.alpha += ((target ? 1 : 0) - scanner.alpha) * Math.min(1, delta * 7)
    if (target) {
      const speed = isAway || still ? 1 : Math.min(1, delta * 11)
      scanner.x += (target.x - scanner.x) * speed
      scanner.y += (target.y - scanner.y) * speed
    }
    if (scanner.alpha < 0.01) return

    const size = Math.max(tile * 0.3, 11)
    const bob = still ? 0 : Math.sin(seconds * 3) * tile * 0.05
    const x = scanner.x
    const y = scanner.y - tile * 1.4 + bob
    const w = (tile * FOOTPRINT) / 2
    const floor = scanner.y - (target?.height ?? 0.3) * tile
    const light = this.isDark ? "150,180,255" : "60,100,255"

    c.save()
    c.globalAlpha = scanner.alpha
    const beam = c.createLinearGradient(0, y, 0, floor + w / 2)
    beam.addColorStop(0, `rgba(${light},.75)`)
    beam.addColorStop(1, `rgba(${light},.12)`)
    c.fillStyle = beam
    this.face([
      [x, y + size * 0.5],
      [x + w, floor],
      [x, floor + w / 2],
      [x - w, floor],
    ])
    c.fill()
    // Requests on their way down.
    c.fillStyle = "#fff"
    for (let index = 0; index < 3; index++) {
      const way = still ? 0.5 : (seconds * 2.2 + index / 3) % 1
      const side = (index - 1) * w * 0.4 * way
      const at = y + size * 0.6 + (floor - y - size * 0.6) * way
      c.globalAlpha = scanner.alpha * (1 - way * 0.6)
      c.fillRect(x + side - 1, at, 2, tile * 0.13)
    }
    // The same shape as the logo.
    c.globalAlpha = scanner.alpha
    c.shadowColor = `rgba(${light},.9)`
    c.shadowBlur = this.isDark ? 22 : 10
    c.fillStyle = this.isDark ? "#fff" : "#1d4bff"
    this.face([
      [x - size * 0.1, y - size],
      [x + size, y - size],
      [x + size * 0.55, y - size * 0.1],
      [x - size * 0.55, y - size * 0.1],
    ])
    c.fill()
    c.globalAlpha = scanner.alpha * 0.7
    this.face([
      [x - size * 0.65, y + size * 0.1],
      [x + size * 0.45, y + size * 0.1],
      [x, y + size],
      [x - size * 1.1, y + size],
    ])
    c.fill()
    c.restore()
  }

  private drawRings(delta: number) {
    const { context: c, tile } = this
    this.rings = this.rings.filter((ring) => (ring.age += delta * 1.3) < 1)
    for (const { x, y, age, color } of this.rings) {
      const size = tile * (0.4 + (1 - (1 - age) ** 3) * 2)
      c.globalAlpha = (1 - age) * 0.8
      c.strokeStyle = color
      c.lineWidth = 2.5 * (1 - age) + 0.5
      this.face([
        [x, y - size / 2],
        [x + size, y],
        [x, y + size / 2],
        [x - size, y],
      ])
      c.stroke()
    }
    c.globalAlpha = 1
  }

  private drawShards(delta: number) {
    const { context: c, tile } = this
    this.shards = this.shards.filter((shard) => (shard.age += delta * 1.1) < 1)
    for (const shard of this.shards) {
      shard.vy += tile * 9 * delta
      shard.x += shard.vx * delta
      shard.y += shard.vy * delta
      const size = tile * 0.1 * (1 - shard.age * 0.6)
      c.save()
      c.translate(shard.x, shard.y)
      c.rotate(shard.turn + shard.age * 7)
      c.globalAlpha = 1 - shard.age
      c.fillStyle = shard.color
      this.face([
        [-size * 0.4, -size],
        [size, -size],
        [size * 0.4, size],
        [-size, size],
      ])
      c.fill()
      c.restore()
    }
  }
}
