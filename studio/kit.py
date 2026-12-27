"""Small modelling kit for the studio set. Units: 1 = 10 cm. Blender axes: x right, y away, z up."""
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler
R = math.radians
MATS = {}

def mat(name):
    if name not in MATS:
        m = bpy.data.materials.new(name); m.use_nodes = True; MATS[name] = m
    return MATS[name]

def obj(name, bm, material, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, seg=2, angle=35):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    me.materials.append(mat(material)); o.location = loc; o.rotation_euler = [R(a) for a in rot]
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = R(32); b.use_clamp_overlap = True
    o['sm'] = angle
    return o

def finish(o):
    """Apply modifiers, box-project UVs where there are none, smooth by angle."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    if not me.uv_layers:
        uv = me.uv_layers.new(name='UVMap').data
        for p in me.polygons:
            n = p.normal; a = max(range(3), key=lambda i: abs(n[i]))
            for li in p.loop_indices:
                c = me.vertices[me.loops[li].vertex_index].co
                uv[li].uv = {0: (c.y, c.z), 1: (c.x, c.z), 2: (c.x, c.y)}[a]
    ang = o.get('sm', 35)
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=R(ang))
    return o

def box(size, loc, m, bevel=0.02, rot=(0, 0, 0), seg=2, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    return obj(name, bm, m, loc, rot, min(bevel, min(size) * 0.45), seg)

def rounded(w, d, r, n=8):
    pts = []
    for cx, cy, a0 in ((w/2-r, d/2-r, 0), (-w/2+r, d/2-r, 90), (-w/2+r, -d/2+r, 180), (w/2-r, -d/2+r, 270)):
        for i in range(n + 1):
            a = R(a0 + 90 * i / n); pts.append((cx + r*math.cos(a), cy + r*math.sin(a)))
    return pts

def prism(pts, h, loc, m, bevel=0.02, rot=(0, 0, 0), seg=2, holes=(), name='prism'):
    """Extrude an outline up z; holes are inner outlines."""
    bm = bmesh.new(); edges = []
    for loop in (pts, *holes):
        vs = [bm.verts.new((x, y, 0)) for x, y in loop]
        edges += [bm.edges.new((vs[i], vs[(i+1) % len(vs)])) for i in range(len(vs))]
    if holes: bmesh.ops.triangle_fill(bm, edges=edges, use_beauty=True)
    else: bm.faces.new(bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    r = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if holes: bmesh.ops.dissolve_limit(bm, angle_limit=R(1), verts=bm.verts, edges=bm.edges)
    return obj(name, bm, m, loc, rot, bevel, seg)

def slab(w, d, h, r, loc, m, bevel=0.02, rot=(0, 0, 0), seg=2, holes=()):
    return prism(rounded(w, d, r), h, loc, m, bevel, rot, seg, holes)

def lathe(profile, loc, m, rot=(0, 0, 0), n=48, angle=35):
    """Revolve (radius, z) pairs around z."""
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((0, 0, z))] if r < 1e-5 else [bm.verts.new((r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n), z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i+1) % n
            f = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            f = list(dict.fromkeys(f))
            if len(f) > 2: bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj('lathe', bm, m, loc, rot, angle=angle)

def cyl(r, h, loc, m, rot=(0, 0, 0), bevel=0.015, n=40, r2=None):
    r2 = r if r2 is None else r2; b = min(bevel, h*.4, r*.4, r2*.4)
    return lathe([(0, 0), (r-b, 0), (r, b), (r2, h-b), (r2-b, h), (0, h)], loc, m, rot, n)

def ring(ro, ri, h, loc, m, rot=(0, 0, 0), n=56, bevel=0.012):
    b = min(bevel, h*.4, (ro-ri)*.4)
    return lathe([(ri, 0), (ro-b, 0), (ro, b), (ro, h-b), (ro-b, h), (ri+b, h), (ri, h-b), (ri, 0)], loc, m, rot, n)

def tube(pts, r, m, res=10, n=10, closed=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = max(2, n//4); c.resolution_u = res; c.use_fill_caps = True
    s = c.splines.new('NURBS'); s.points.add(len(pts)-1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.order_u = min(4, len(pts)); s.use_endpoint_u = not closed; s.use_cyclic_u = closed
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    o = bpy.data.objects.new('tube', me); bpy.context.collection.objects.link(o); me.materials.clear(); me.materials.append(mat(m)); o['sm'] = 60
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    return o

def picture(w, d, loc, m, rot=(0, 0, 0)):
    """A flat image, uv 0..1, facing +z before rotation."""
    bm = bmesh.new(); v = [bm.verts.new(p) for p in ((-w/2, -d/2, 0), (w/2, -d/2, 0), (w/2, d/2, 0), (-w/2, d/2, 0))]; f = bm.faces.new(v)
    uv = bm.loops.layers.uv.new('UVMap')
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
    return obj('pic', bm, m, loc, rot)

def spread(n, a, b): return [a + (b-a)*i/(n-1) for i in range(n)] if n > 1 else [(a+b)/2]

def group(name, objs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    """Join parts into one named object whose origin is (0,0,0) of the parts, then place it."""
    objs = [finish(o) for o in objs if o]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    o.location = loc; o.rotation_euler = [R(a) for a in rot]; o.scale = (scale,)*3
    return o
