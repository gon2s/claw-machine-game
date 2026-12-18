import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cameraAt } from './claw-space.ts'
import { Vector3 } from './claw-three.min.mjs'
import { W, H, layouts, HOME } from './claw-engine.ts'
test('the boss crown lands at half a second and settles without delaying input', async () => {
  const { crownLift } = await import('./claw-art.ts')
  const s = { crownIntro: true, phase: 'roll', ticks: 24 }
  assert.ok(crownLift(s, false) > 0)
  assert.equal(crownLift(s, true), 0)
  assert.equal(crownLift({ ...s, phase: 'down' }, false), 0)
  assert.equal(crownLift({ ...s, ticks: 30 }, false), 0)
  assert.equal(crownLift({ ...s, ticks: 39 }, false), 24)
  assert.equal(crownLift({ ...s, ticks: 48 }, false), 0)
})
test('45 degree parallax shifts scenery while preserving every gameplay target', () => {
  for (const x of [-65, 0, 65])
    for (const y of [-39, 0, 39]) {
      const camera = cameraAt(x, y)
      assert.equal(camera.fov, 45)
      for (const pos of [...layouts, { x: 114, y: HOME }, { x: 610, y: 1090 }]) {
        const point = new Vector3(pos.x, -pos.y, 0).project(camera)
        assert.ok(Math.abs(((point.x + 1) * W) / 2 - pos.x) < 1e-8)
        assert.ok(Math.abs(((1 - point.y) * H) / 2 - pos.y) < 1e-8)
      }
      if (x !== 0) {
        const far = new Vector3(W / 2, -H / 2, -720).project(camera)
        const near = new Vector3(W / 2, -H / 2, 150).project(camera)
        assert.ok(far.x * near.x < 0)
        assert.ok(Math.abs((far.x * W) / 2) > 12)
      }
    }
})
test('projected aiming ring is aligned with Three.js for all 14 slots during parallax', async () => {
  const { project, slot } = await import('./claw-engine.ts')
  for (const x of [-65, 0, 65])
    for (const y of [-39, 0, 39]) {
      const camera = cameraAt(x, y)
      for (let i = 0; i < 14; i++) {
        const pos = slot(i, 0)
        const projected = project(pos.x, pos.y, pos.z, x, y)
        const actual = new Vector3(pos.x, -pos.y, pos.z).project(camera)
        assert.ok(Math.abs(((actual.x + 1) * W) / 2 - projected.x) < 1e-8)
        assert.ok(Math.abs(((1 - actual.y) * H) / 2 - projected.y) < 1e-8)
      }
    }
})
test('the camera reframes each crane beat but keeps the claw in the glass and respects reduced motion', async () => {
  const { directCamera } = await import('./claw-space.ts')
  const { fresh, mission } = await import('./claw-journey.ts')
  const { press, step, release, moveClaw } = await import('./claw-engine.ts')
  const p = fresh()
  p.direct = true
  let s = press(mission(p)),
    camera = cameraAt()
  moveClaw(s, 57, -229)
  s = release(s, () => 0.999)
  const angles = new Set()
  while (s.phase !== 'result') {
    s = step(s)
    directCamera(camera, s, 0, 0, false)
    if (s.phase === 'close' || s.phase === 'carry' || s.phase === 'lift' || s.phase === 'fall') {
      const point = new Vector3(s.p.x, -s.p.y, s.pz).project(camera)
      assert.ok(
        Math.abs(point.x) < 0.94 && Math.abs(point.y) < 0.74,
        s.phase + ' ' + JSON.stringify(point),
      )
      if (s.t === 6) angles.add(camera.position.x.toFixed(1))
    }
    directCamera(camera, s, 0, 0, true)
    assert.equal(camera.position.x, 405)
    assert.equal(camera.zoom, 1)
  }
  assert.equal(angles.size, 4)
})

test('studio surfaces, plush meshes and the cabinet batch budget cover every species', async () => {
  const { studio, plushMaker, rolledBox, plushColors } = await import('./claw-materials.ts')
  const { Scene, Group, Box3, Vector3 } = await import('./claw-three.min.mjs')
  const game = new Scene(),
    preview = new Scene()
  const surfaces = studio(game)
  assert.equal(studio(preview), surfaces)
  assert.equal(game.environment, preview.environment)
  assert.equal(surfaces.environment.image.width, 256)
  const owned = new Set()
  const make = plushMaker(surfaces, (o) => {
    owned.add(o)
    return o
  })
  const normals = rolledBox().getAttribute('normal')
  for (let i = 0; i < normals.count; i++)
    assert.ok(Math.abs(new Vector3().fromBufferAttribute(normals, i).length() - 1) < 0.001)
  for (let id = 0; id < plushColors.length; id++) {
    const g = new Group()
    make(g, id, 77)
    const mat = g.children.find((part) => part.material.map === surfaces.panels)?.material
    assert.ok(mat, 'missing body fabric for ' + id)
    assert.equal(mat.map, surfaces.panels)
    assert.equal(mat.normalMap, surfaces.normal)
    assert.equal(mat.metalness, 0)
    const size = new Box3().setFromObject(g, true).getSize(new Vector3())
    // Long ears and wide fins share the same usable footprint at the claw.
    const span = Math.sqrt(size.x * size.y)
    assert.ok(size.x < 195 && size.y < 186 && size.z < 160 && size.z > 55, String(id))
    assert.ok(span >= 125 && span < 175, String(id))
    const batches = new Map()
    for (const part of g.children) {
      const key = part.geometry.id + ':' + part.material.id
      batches.set(key, (batches.get(key) ?? 0) + 1)
      assert.ok(batches.get(key) <= 10)
    }
  }
  for (const resource of owned) resource.dispose()
})

test('grab particles use a single direct draw and do not add a full-screen glow pass', async () => {
  const { stageEffects } = await import('./claw-fx.ts')
  const { Scene } = await import('./claw-three.min.mjs')
  const scene = new Scene(),
    camera = cameraAt(),
    visible = []
  const fx = stageEffects(
    {
      render(world, view) {
        assert.equal(world, scene)
        assert.equal(view, camera)
        visible.push(world.children[0].visible)
      },
    },
    scene,
  )
  const s = { phase: 'roll', latched: false, p: { x: 300, y: 700 }, pz: 0 }
  fx.draw(camera, s, 0, false)
  s.phase = 'lift'
  s.latched = true
  fx.draw(camera, s, 1, false)
  fx.draw(camera, s, 1.2, false)
  fx.draw(camera, s, 1.6, false)
  s.phase = 'carry'
  s.latched = false
  fx.draw(camera, s, 2, true)
  assert.deepEqual(visible, [false, true, true, false, false])
  fx.dispose()
  assert.equal(scene.children.length, 0)
})
test('all 192 themed models are distinct and fit the instancing budget', async () => {
  const { studio, plushMaker } = await import('./claw-materials.ts')
  const { Scene, Group, Box3, Vector3 } = await import('./claw-three.min.mjs')
  const resources = new Set()
  const make = plushMaker(studio(new Scene()), (o) => {
    resources.add(o)
    return o
  })
  for (let id = 0; id < 8; id++) {
    const widths = new Set(),
      shapes = new Set()
    for (let form = 0; form <= 24; form++) {
      const g = new Group()
      make(g, id, 77, undefined, form)
      const size = new Box3().setFromObject(g, true).getSize(new Vector3())
      if (form <= 3) widths.add(Math.round(size.x))
      shapes.add(
        JSON.stringify(
          g.children.map((o) => [...o.position.toArray(), ...o.scale.toArray(), o.rotation.z]),
        ),
      )
      const batches = new Map()
      for (const part of g.children) {
        const key = part.geometry.id + ':' + part.material.id
        batches.set(key, (batches.get(key) ?? 0) + 1)
        assert.ok(batches.get(key) <= 10)
      }
    }
    assert.equal(widths.size, 4)
    assert.equal(shapes.size, 25)
  }
  for (const resource of resources) resource.dispose()
})

test('99 crown models have different geometry, finite extents and fit the instanced cabinet', async () => {
  const { studio, plushMaker } = await import('./claw-materials.ts')
  const { Scene, Group, Box3 } = await import('./claw-three.min.mjs')
  const { royalToy, names } = await import('./claw-journey.ts')
  const all = new Set()
  const make = plushMaker(studio(new Scene()), (x) => x)
  for (let stage = 1; stage <= 99; stage++) {
    const group = new Group()
    const id = royalToy(stage)
    make(group, id, 77)
    const bounds = new Box3().setFromObject(group, true)
    assert.ok(!bounds.isEmpty() && bounds.min.y < -35 && bounds.max.y > 34, names[id])
    const batches = new Map()
    for (const part of group.children) {
      const key = part.geometry.id + ':' + part.material.id
      batches.set(key, (batches.get(key) ?? 0) + 1)
      assert.ok(batches.get(key) <= 10, names[id])
    }
    const shape = JSON.stringify(
      group.children.map((o) => [...o.position.toArray(), ...o.scale.toArray(), o.rotation.z]),
    )
    assert.ok(!all.has(shape), names[id])
    all.add(shape)
  }
  assert.equal(all.size, 99)
})

test('11 regions have 3 routes of 3 stops each, with distinct voxel reliefs behind the glass', async () => {
  const { reliefs, sceneryBlocks, maxBlocks } = await import('./claw-scenery.ts')
  const { regions, district, mission, fresh, restore, routeLength } = await import('./claw-journey.ts')
  const { chapters } = await import('./claw-nightline.ts')
  assert.equal(regions.length, 11)
  assert.equal(chapters.length, 11)
  assert.equal(routeLength, 99)
  assert.equal(new Set(reliefs.map((rows) => rows.join(''))).size, 33)
  const themes = new Map()
  for (const { first, last, area } of regions) {
    assert.deepEqual([first, last], [area * 9 + 1, area * 9 + 9])
    for (let n = first; n <= last; n++) {
      const p = { ...fresh(), contract: n - 1, road: 4 * (n - 1) }
      assert.equal(district(p), area)
      assert.equal(district({ ...p, contract: p.contract + 99 }), area)
      const t = mission(p).rig.theme
      assert.equal(t.series, Math.floor((n - 1) / 3))
      themes.set(t.stop, (themes.get(t.stop) ?? 0) + 1)
      const blocks = sceneryBlocks(t)
      assert.ok(blocks.length > 40 && blocks.length <= maxBlocks)
      assert.ok(blocks.every((b) => b.z + b.depth / 2 < -460 && b.z - b.depth / 2 > -720))
      assert.ok(blocks.every((b) => [b.x, b.y, b.z, b.w, b.h, b.depth].every(Number.isFinite)))
    }
  }
  assert.equal(themes.size, 33)
  assert.ok([...themes.values()].every((v) => v === 3))
  const old = { ...fresh(), contract: 56, road: 224, letters: [1, 4, 7, 22, 43, 55, 73] }
  const restored = restore(JSON.stringify(old))
  assert.deepEqual(
    restored.letters.filter((n) => n >= 0),
    old.letters,
  )
  assert.deepEqual(restore(JSON.stringify(restored)).letters, restored.letters)
  assert.equal(mission(restored).rig.theme.name, '달 기지')
})

test('every window has two volumetric landmarks, with clearance behind the glass and no painted objects', async () => {
  const { makeLandscape, landscapes } = await import('./claw-landscape.ts')
  const { machine } = await import('./claw-arcade.ts')
  const { Box3, Vector3, PerspectiveCamera } = await import('./claw-three.min.mjs')
  const set = makeLandscape()
  const lobby = new PerspectiveCamera(45, 920 / 590, 1, 1400)
  lobby.position.set(405, -568, 0)
  lobby.lookAt(405, -568, -690)
  lobby.updateMatrixWorld()
  const rooms = new Set()
  for (let i = 1; i <= 99; i++) {
    const t = machine(i, 0)
    rooms.add(t.room)
    set.build(t)
    assert.equal(set.root.children.length, 4)
    const models = set.root.children.slice(2)
    assert.deepEqual(
      models.map((b) => b.name),
      landscapes[t.room],
    )
    if (i === 57)
      assert.deepEqual(
        models.map((b) => b.name),
        ['planet', 'satellite'],
      )
    const rotation = models[0].rotation.y
    for (const [s, parallax] of [
      [0, 0],
      [1, -1],
      [4, 1],
      [6, 0],
    ]) {
      set.update(s, parallax)
      for (const m of models) {
        assert.ok(m.material.isMeshStandardMaterial && !m.material.map && m.material.vertexColors)
        const b = new Box3().setFromObject(m, true)
        assert.ok(b.max.z < -460 && b.min.z > -1000 && b.max.z - b.min.z > 27, i + ' ' + m.name)
        for (const camera of [cameraAt(), lobby]) {
          const v = b.getCenter(new Vector3()).project(camera)
          assert.ok(
            Math.abs(v.x) < 0.79 && Math.abs(v.x) > 0.28 && Math.abs(v.y) < 0.5,
            i + ' ' + m.name,
          )
        }
      }
    }
    if (i === 57) assert.notEqual(rotation, models[0].rotation.y)
  }
  assert.equal(rooms.size, 35)
  set.dispose()
})

test('armor grip opens on warning and retracts without moving the gameplay socket', async () => {
  const { armorGripHeight } = await import('./claw-art.ts')
  const armor = { kind: 'core', hp: [100, 100], side: 1, offset: 0 }
  const event = { armor }
  const s = { ticks: 80, rig: { event } }
  const idle = armorGripHeight(s, false)
  assert.ok(idle > 0 && idle < 1)
  const original = structuredClone(armor)
  for (const kind of ['warn', 'hit', 'shift', 'miss']) {
    s.strike = { kind, since: 80 }
    const start = kind === 'warn' ? idle : 1
    const end = kind === 'warn' ? 1 : idle
    let last = start
    for (s.ticks = 80; s.ticks <= 88; s.ticks++) {
      const height = armorGripHeight(s, false)
      if (s.ticks === 80) assert.equal(height, start)
      assert.ok((height - last) * (end - start) >= 0 && Math.abs(height - last) < 0.1)
      assert.equal(armorGripHeight(s, true), end)
      last = height
    }
    assert.equal(last, end)
  }
  event.frozen = true
  assert.equal(armorGripHeight(s, false), 1)
  assert.deepEqual(armor, original)
})
