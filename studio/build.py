"""Builds the studio, bakes its light, and writes studio.glb.   python build.py <work> [preview|bake|export] ..."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *; import props as P, numpy as np
W = os.path.abspath(sys.argv[1]); MODE = sys.argv[2:]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
wx = W + '/'
# ---- layout -----------------------------------------------------------------------------------
S = []            # still props
def put(name, parts, loc, rot=0, scale=1, keep=False):
    o = group(name, parts, loc, (0, 0, rot), scale); (KEEP if keep else S).append(o); return o
KEEP = []         # things the page moves
put('lamp', P.lamp(), (-3.0, 2.7, 0), -14)
put('laptop', P.laptop(), (-8.9, 1.5, 0), 13)
put('solder', P.soldering(), (-12.2, 3.2, 0), 10)
put('sketch', P.drafting(), (-9.4, -2.6, 0), -7)
put('caliper', P.caliper(), (-9.0, -2.15, .015), 24)
put('esp', P.esp32(), (-4.15, -1.15, 0), 28)
put('pi', P.pi(), (-3.55, .35, 0), -16)
put('bits', P.printed_bits(), (-12.6, -1.5, 0), -20)
put('mug', P.mug(), (-6.35, 3.2, 0), 25)
put('pencils', P.pencils(), (-10.9, 3.6, 0)) if False else None
HERO = (-6.05, -1.75, 0)
for n, f, z in (('proto_bottom', P.proto_bottom, 0), ('proto_battery', P.proto_battery, .06), ('proto_board', P.proto_board, .24), ('proto_top', P.proto_top, .34), ('proto_screws', P.proto_screws, .47)):
    o = put(n, f(), HERO, 0, 1, True); o.location.z = z
put('speakerL', P.speaker(), (-1.75, 3.05, 0), 12, .92); put('speakerR', P.speaker(), (4.6, 3.05, 0), -12, .92)
put('interface', P.interface(), (3.35, -.2, 0), -10, .92)
put('phones', P.headphones(), (4.75, -.35, 0), -28) if False else put('phones', P.headphones(), (5.25, .7, 0), -24)
put('notebook', P.notebook(), (-1.15, -2.9, 0), 14)
def mic():
    M = [lathe([(0, .3), (.13, .285), (.235, .2), (.265, .07), (.262, 0)], (0, 0, 0), 'grille', n=56, angle=80), lathe([(.262, -.055), (.245, -.16), (.2, -.25)], (0, 0, 0), 'grille', n=56), cyl(.275, .055, (0, 0, -.055), 'steel', n=56),
         lathe([(.2, -.25), (.205, -.3), (.19, -.36), (.125, -1.55), (.11, -1.6), (0, -1.6)], (0, 0, 0), 'graphite', n=56), ring(.17, .13, .3, (0, 0, -1.2), 'rubber')]
    g = group('tmp', M); g.matrix_world = Matrix.Translation((0, 0, 2.9)) @ Matrix.Rotation(R(-62), 4, 'X') @ Matrix.Rotation(R(0), 4, 'Z')
    b = Matrix.Translation((0, 0, 2.9)) @ Matrix.Rotation(R(-62), 4, 'X') @ Vector((0, 0, -1.05))
    return [g, cyl(.85, .12, (0, 1.0, 0), 'graphite', bevel=.04, n=72), ring(.86, .8, .02, (0, 1.0, .1), 'copper', n=72), cyl(.05, b.z-.1, (0, b.y, .1), 'graphite'), cyl(.09, .3, (0, b.y, b.z-.35), 'copper', n=32)]
put('mic', mic(), (-.35, .1, 0), 18)
MON = put('monitor', P.monitor(), (10.1, 2.7, 0), -14)
CAM = put('camera', P.camera(), (7.55, -1.0, .43), 24, 1.0)
put('lensA', P.small_lens(.42, 1.05), (9.15, -.75, 0)); put('lensB', P.small_lens(.36, .62), (9.95, -1.05, 0)); put('lensC', P.small_lens(.4, 1.5), (8.55, .1, 0))
for n, w, d, x, y, r in (('photo_carousel', 1.9, 1.52, 9.1, -2.75, 9), ('photo_road', 1.27, 1.9, 7.15, -3.0, -11), ('photo_geese', 1.9, 1.52, 11.3, -2.2, -14), ('photo_ridge', 1.27, 1.9, 10.55, -3.15, 22), ('photo_elder', 1.6, 1.28, 12.1, -.55, 8)):
    S.append(P.print_(w, d, n, (x, y, .001 + .014*len([k for k in S if k.name.startswith('tmp')])), r)); S[-1].name = n
# Wall
shelf = [box((7.4, 1.7, .16), (-8.6, 5.1, 6.6), 'walnut_small', .02), *[box((.05, 1.5, .5), (x, 5.2, 6.3), 'copper', .008) for x in (-11.4, -5.8)]]
put('shelf', shelf, (0, 0, 0)) if False else S.append(group('shelf', shelf))
put('books', P.books([(.42, 2.3, 'cloth_ink'), (.3, 2.0, 'cloth_rust'), (.5, 2.42, 'cloth_grey'), (.26, 2.1, 'cloth_ink'), (.36, 1.9, 'cloth_sand')]), (-12.0, 5.75, 6.68))
f = put('spoolA', P.filament('fil_copper'), (-8.2, 5.35, 7.69)); f.rotation_euler = (R(90), 0, R(12))
f = put('spoolB', P.filament('fil_dark'), (-6.35, 5.3, 7.69)); f.rotation_euler = (R(90), 0, R(-8))
put('frameA', P.frame(2.4, 3.2, 'photo_bridge'), (8.2, 5.88, 8.3)); put('frameB', P.frame(3.4, 2.6, 'photo_village'), (11.9, 5.88, 8.55))
S.append(group('pegs', [cyl(.12, .5, (.9, 5.5, 11.0), 'copper', rot=(-90, 0, 0)), tube([(.55, 5.0, 11.35), (.55, 5.0, 11.0), (.9, 5.35, 10.95), (1.25, 5.0, 11.0), (1.25, 5.0, 11.35)], .06, 'rubber')]))
def load(name, loc, rot, scale):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=wx+name+'.glb'); new = [o for o in bpy.data.objects if o not in before]
    ms = [o for o in new if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in ms:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw; o.data = o.data.copy(); o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    for e in new:
        try:
            if e.type != 'MESH': bpy.data.objects.remove(e)
        except ReferenceError: pass
    o.name = name; o.location = loc; o.rotation_euler = (0, 0, R(rot)); o.scale = (scale,)*3; return o
GT = load('guitar', (.9, 4.72, 5.35), 0, 1); PED = load('pedals', (1.2, -2.35, 0), 4, .72); S.append(PED)
for m in bpy.data.materials: MATS.setdefault(m.name, m)
# ---- the room: large surfaces that carry baked light --------------------------------------------
DX, DY = 14.2, 4.6
room = [box((DX*2, DY*2, .42), (0, 0, -.21), 'walnut', .05, seg=3), ]
shell = [box((52, .3, 26), (0, 6.15, 5.4), 'plaster', 0), box((52, 26, .2), (0, -6.8, -7.5), 'floor', 0)]
shell += [box((.2, .36, 21), (x, 5.86, 4), 'slat', .02, seg=1) for x in [ -3.1 + i*.42 for i in range(20)]]
shell += [box((.16, .16, 7.1), (x, y, -3.95), 'graphite', .02) for x in (-13.4, 13.4) for y in (-4, 4)] + [box((.16, 8, .16), (x, 0, -.55), 'graphite', .02) for x in (-13.4, 13.4)]
ROOM = group('desk', room); SHELL = group('shell', shell)
# ---- look (only used for the bake and previews) --------------------------------------------------
def look(name, color, rough=.5, metal=0, emit=0, img=None):
    m = mat(name); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = emit
    if img:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img); m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
        if emit: m.node_tree.links.new(t.outputs[0], b.inputs['Emission Color'])
for n in list(MATS):
    if not n.startswith(('pedal_', 'guitar_')): look(n, (.05, .05, .055), .45)
for n, c, r, me in (('copper', (.72, .36, .2), .3, 1), ('alu', (.45, .46, .48), .35, 1), ('alutrack', (.42, .43, .45), .3, 1), ('steel', (.6, .6, .62), .3, 1), ('steel_dark', (.2, .2, .21), .35, 1), ('alu_dark', (.12, .12, .13), .4, 1), ('gold', (.8, .56, .25), .3, 1), ('can', (.6, .6, .62), .35, 1), ('paperedge', (.8, .77, .7), .8, 0), ('mat_board', (.75, .73, .69), .9, 0), ('paper_plain', (.8, .77, .7), .8, 0), ('print', (.09, .095, .1), .6, 0), ('print_copper', (.5, .22, .11), .55, 0), ('fil_copper', (.5, .2, .1), .4, 0), ('cloth_rust', (.3, .1, .05), .9, 0), ('cloth_sand', (.42, .34, .25), .9, 0), ('cloth_grey', (.13, .13, .14), .9, 0), ('ceramic', (.09, .09, .095), .35, 0), ('leather', (.09, .05, .035), .6, 0), ('battery', (.55, .56, .58), .4, 1), ('lampinner', (.85, .8, .72), .5, 0), ('sponge', (.6, .4, .15), .9, 0), ('smd', (.5, .4, .28), .5, 0), ('wire_red', (.5, .05, .03), .5, 0)): 
    if n in MATS: look(n, c, r, me)
for n in ('screen_code', 'screen_photo', 'screen_solder'): look(n, (1, 1, 1), .4, 0, 1.2, wx+n+'.png')
for n in ('tex_board', 'tex_boardback', 'tex_esp32', 'tex_can', 'tex_pi', 'tex_battery', 'paper_sketch', 'tex_canon', 'tex_r7'): look(n, (1, 1, 1), .5, 0, 0, wx+n+'.png')
PH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/photos/')
for n in ('carousel', 'road', 'geese', 'ridge', 'elder', 'bridge', 'village'): look('photo_'+n, (1, 1, 1), .5, 0, 0, PH+n+'-m.jpg')
def uvscale(o, mname, sx, sy, ox=0, oy=0, swap=False):
    i = [m.name for m in o.data.materials].index(mname); uv = o.data.uv_layers[0].data
    for p in o.data.polygons:
        if p.material_index == i:
            for l in p.loop_indices: u, v = uv[l].uv; uv[l].uv = ((v if swap else u)*sx+ox, (u if swap else v)*sy+oy)
uvscale(ROOM, 'walnut', 1/28.4, 1/9.85, .5, .5); uvscale(SHELL, 'slat', 1/28, .1, 0, 0, True); uvscale(SHELL, 'plaster', 1/9, 1/9); uvscale(SHELL, 'floor', 1/9, 1/9)
look('walnut', (1, 1, 1), .42, 0, 0, wx+'walnut.png'); look('slat', (1, 1, 1), .5, 0, 0, wx+'walnut.png'); look('plaster', (1, 1, 1), .9, 0, 0, wx+'plaster.png'); look('floor', (.035, .033, .032), .6)
# ---- three groups of light ------------------------------------------------------------------------
def light(kind, loc, tgt, power, color, size=1, spot=60, blend=.6):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = color; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if kind == 'AREA': l.size = size
    if kind == 'SPOT': l.spot_size = R(spot); l.spot_blend = blend; l.shadow_soft_size = size
    if kind == 'POINT': l.shadow_soft_size = size
    return o
bpy.context.view_layer.update()
hd = bpy.data.objects['lamp'].matrix_world @ Vector((-2.13, 0, 5.62)); dn = bpy.data.objects['lamp'].matrix_world @ Vector((-2.4, 0, 0)); print('LAMP', tuple(hd), tuple(dn))
G = {'lamp': [light('SPOT', hd, dn, 5200, (1, .72, .44), .22, 128, .5), light('POINT', hd + Vector((0, 0, -.1)), dn, 150, (1, .7, .42), .2)],
     'amber': [light('AREA', (.9, 1.5, 15.5), (.9, 5.4, 6), 2600, (1, .62, .3), 3.0), light('SPOT', (6.5, -8, 13), (1, .5, 1), 9000, (1, .66, .36), 1.0, 46, .9), light('POINT', (-3.4, 5.0, 3.6), (0, 0, 0), 260, (1, .5, .2), .4), light('POINT', (5.9, 5.0, 3.6), (0, 0, 0), 260, (1, .5, .2), .4)],
     'cool': [light('AREA', (15.5, -9, 13), (8.6, 0, 1), 7600, (.86, .93, 1), 5.0), light('AREA', (9.5, 1.5, 14.5), (9.8, 5.9, 8), 900, (1, .93, .84), 2.4), light('AREA', (-6, -16, 16), (-3, 2, 2), 2600, (.8, .88, 1), 9)]}
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.caustics_reflective = False; sc.cycles.sample_clamp_indirect = 8
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast' if True else 'None'
def only(names):
    for k, ls in G.items():
        for l in ls: l.hide_render = k not in names
def shot(name, pos, at, fov, spp=40, w=960, h=540, names=('lamp', 'amber', 'cool')):
    only(names); c = bpy.data.cameras.new('c'); c.angle = R(fov); c.clip_start = .05; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(at)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = o; sc.cycles.samples = spp; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.filepath = wx+'r_'+name+'.png'; bpy.ops.render.render(write_still=True)
for m in bpy.data.materials:
    if m.name.startswith('guitar_'): look(m.name, (.26, .11, .045), .3)
if 'preview' in MODE:
    shot('wide', (0, -21, 9.5), (0, 1.5, 3.2), 60, 48, 1280, 640)
    shot('eng', (-6.8, -7.6, 3.6), (-7.0, 0, .8), 48); shot('mus', (2.2, -9.2, 3.4), (1.6, 1.5, 2.9), 52); shot('pho', (7.6, -8.0, 3.2), (9.2, 0, 1.3), 48)

if 'bake' in MODE:
    import oidn, time
    from PIL import Image
    bpy.ops.object.select_all(action='DESELECT')
    for o in S: o.select_set(True)
    bpy.context.view_layer.objects.active = S[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); STILL = bpy.context.view_layer.objects.active; STILL.name = STILL.data.name = 'still'
    print('still tris', sum(len(p.vertices)-2 for p in STILL.data.polygons))
    for o in KEEP: o.hide_render = True
    for m in bpy.data.materials:   # light only: no glow from screens, no black metal
        if m.node_tree:
            b = m.node_tree.nodes.get('Principled BSDF')
            if b: b.inputs['Metallic'].default_value = 0; b.inputs['Emission Strength'].default_value = 0
    QUICK = 'quick' in MODE
    info = {}
    for o, w, h, spp in ((ROOM, 2048, 1024, 48), (SHELL, 1024, 1024, 64), (STILL, 2048, 2048, 28)):
        if QUICK: w //= 4; h //= 4; spp = 12
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        me = o.data; lm = me.uv_layers.new(name='lm'); me.uv_layers.active = lm
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=R(60), island_margin=.0015 if o is STILL else .004, area_weight=0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        if o is ROOM:      # give the table top the sheet to itself
            uv = me.uv_layers['lm'].data
            for p in me.polygons:
                for l in p.loop_indices:
                    c = me.vertices[me.loops[l].vertex_index].co; up = p.normal.z > .4
                    uv[l].uv = ((c.x/28.6*.99+.5), .30+(c.y/9.4+.5)*.69) if up else ((c.x/28.6*.99+.5), .02+(c.z+.45)*.4) if abs(p.normal.y) > .4 else (.002, .28)
        img = bpy.data.images.new('lm_'+o.name, w, h, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
        for s in o.material_slots:
            nt = s.material.node_tree; n = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = img
            u = nt.nodes.get('BUV') or nt.nodes.new('ShaderNodeUVMap'); u.name = 'BUV'; u.uv_map = 'lm'; nt.links.new(u.outputs[0], n.inputs[0]); nt.nodes.active = n
            for t in nt.nodes:     # colour maps keep using the first layer
                if t.type == 'TEX_IMAGE' and t.name != 'BAKE' and not t.inputs[0].is_linked:
                    q = nt.nodes.new('ShaderNodeUVMap'); q.uv_map = me.uv_layers[0].name; nt.links.new(q.outputs[0], t.inputs[0])
        sc.render.bake.use_pass_color = False; sc.render.bake.margin = 6 if not QUICK else 2; sc.cycles.samples = spp
        chans = []
        for g in ('lamp', 'amber', 'cool'):
            t0 = time.time(); only((g,)); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
            a = np.empty(w*h*4, np.float32); img.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3].copy(); np.save(f'{wx}bake_{o.name}_{g}.npy', a); chans.append(a); print('BAKED', o.name, g, round(time.time()-t0), float(a.max()), flush=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in (ROOM, SHELL, STILL, *KEEP): o.select_set(True)
    for o in (*KEEP,): pass
    for m in bpy.data.materials:   # the page has its own material library; only names travel
        if m.node_tree:
            for n in [n for n in m.node_tree.nodes if n.type in ('TEX_IMAGE', 'UVMAP')]: m.node_tree.nodes.remove(n)
    bpy.ops.export_scene.gltf(filepath=wx+'studio_raw.glb', use_selection=True, export_apply=True, export_yup=True, export_texcoords=True, export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False)
    print('EXPORTED')
