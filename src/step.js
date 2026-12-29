import * as T from 'three'
// ISO 10303-21, AP203 faceted solids. Preserve the geometry of the binary STL,
// share vertices, and reject open boundaries or inconsistent triangle winding.
export function stepSolid(name, bytes) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const lines = [],
    points = new Map(),
    edges = new Map(),
    vertices = new Map(),
    coordinates = new Map(),
    faces = []
  function add(record) {
    const id = '#' + (lines.length + 1)
    lines.push(id + '=' + record + ';')
    return id
  }
  const point = (at) => {
    const xyz = [0, 4, 8]
      .map((d) => (Math.round(data.getFloat32(at + d, true) * 1e5) / 1e5).toFixed(5))
      .join(',')
    if (!points.has(xyz)) {
      const loc = add("CARTESIAN_POINT('',(" + xyz + '))')
      points.set(xyz, loc)
      vertices.set(loc, add("VERTEX_POINT(''," + loc + ')'))
      coordinates.set(loc, new T.Vector3(...xyz.split(',').map(Number)))
    }
    return points.get(xyz)
  }
  for (let at = 96; at < bytes.length; at += 50) {
    const ids = [point(at), point(at + 12), point(at + 24)]
    if (new Set(ids).size < 3) continue
    const direction = (v) =>
      add(
        "DIRECTION('',(" +
          v
            .normalize()
            .toArray()
            .map((x) => x.toFixed(13))
            .join(',') +
          '))',
      )
    const oriented = ids.map((a, i) => {
      const b = ids[(i + 1) % 3]
      if (edges.has(a + b)) throw Error('Duplicate edge ' + name)
      let edge = edges.get(b + a),
        reverse = !!edge
      if (reverse) edges.delete(b + a)
      else {
        const dir = direction(coordinates.get(b).clone().sub(coordinates.get(a)))
        const vector = add("VECTOR(''," + dir + ',1.)')
        const line = add("LINE(''," + a + ',' + vector + ')')
        edge = add("EDGE_CURVE(''," + vertices.get(a) + ',' + vertices.get(b) + ',' + line + ',.T.)')
        edges.set(a + b, edge)
      }
      return add("ORIENTED_EDGE('',*,*," + edge + ',' + (reverse ? '.F.' : '.T.') + ')')
    })
    const loop = add("EDGE_LOOP('',(" + oriented.join(',') + '))')
    const [p, q, r] = ids.map((k) => coordinates.get(k))
    const u = q.clone().sub(p),
      v = r.clone().sub(p)
    const axis = add(
      "AXIS2_PLACEMENT_3D(''," + ids[0] + ',' + direction(u.clone().cross(v)) + ',' + direction(u) + ')',
    )
    const plane = add("PLANE(''," + axis + ')')
    const bound = add("FACE_OUTER_BOUND(''," + loop + ',.T.)')
    faces.push(add("ADVANCED_FACE('',(" + bound + '),' + plane + ',.T.)'))
  }
  if (edges.size) throw Error('Open mesh ' + name)
  const shell = add("CLOSED_SHELL('',(" + faces.join(',') + '))')
  const solid = add("MANIFOLD_SOLID_BREP('" + name + "'," + shell + ')')
  const app = add(
    "APPLICATION_CONTEXT('configuration controlled 3d designs of mechanical parts and assemblies')",
  )
  add("APPLICATION_PROTOCOL_DEFINITION('international standard','config_control_design',1994," + app + ')')
  const pc = add("MECHANICAL_CONTEXT(''," + app + ",'mechanical')")
  const product = add("PRODUCT('" + name + "','" + name + "','',(" + pc + '))')
  const formation = add(
    "PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE('1',''," + product + ',.NOT_KNOWN.)',
  )
  const context = add("DESIGN_CONTEXT(''," + app + ",'design')")
  const def = add("PRODUCT_DEFINITION('design',''," + formation + ',' + context + ')')
  const shape = add("PRODUCT_DEFINITION_SHAPE('',''," + def + ')')
  const mm = add('(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))')
  const rad = add('(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))')
  const sr = add('(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())')
  const tol = add(
    'UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(0.000001),' + mm + ",'distance_accuracy_value','')",
  )
  const rep = add(
    '(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((' +
      tol +
      ')) GLOBAL_UNIT_ASSIGNED_CONTEXT((' +
      [mm, rad, sr].join(',') +
      ")) REPRESENTATION_CONTEXT('','3D'))",
  )
  const model = add("ADVANCED_BREP_SHAPE_REPRESENTATION('',(" + solid + '),' + rep + ')')
  add('SHAPE_DEFINITION_REPRESENTATION(' + shape + ',' + model + ')')
  return [
    'ISO-10303-21;',
    'HEADER;',
    "FILE_DESCRIPTION(('Faceted prototype, mm'),'2;1');",
    "FILE_NAME('" + name + ".step','2026-12-29T00:00:00',('Pelican Lab'),('PB01'),'PB01','PB01','');",
    "FILE_SCHEMA(('CONFIG_CONTROL_DESIGN'));",
    'ENDSEC;',
    'DATA;',
    ...lines,
    'ENDSEC;',
    'END-ISO-10303-21;',
    '',
  ].join('\n')
}
