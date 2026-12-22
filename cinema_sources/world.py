"""Auction house – one consistent world for every intro/outro shot (Blender 4.5, EEVEE Next).
Interior hall at the origin; exterior (village, building) in collection EXT at +X 600 m; clouds above EXT."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix
R = math.radians
HERE = os.environ.get("CINEMA_DIR", os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(HERE, "tex")
FONT_SERIF = os.environ.get("CINEMA_FONT_SERIF", r"C:\Windows\Fonts\georgiab.ttf")  # any bold serif .ttf
FONT_SANS = os.environ.get("CINEMA_FONT_SANS", r"C:\Windows\Fonts\arialbd.ttf")
GOLD = '#d9b25a'; HOUSE_GOLD = '#d9b25a'; HOUSE_RED = '#5a1220'   # public edition: burgundy + gold house colours

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1,)

def coll(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in [x.name for x in (parent or bpy.context.scene.collection).children]:
        (parent or bpy.context.scene.collection).children.link(c)
    return c

def mat(name, color='#808080', rough=0.5, metal=0.0, emit=None, strength=0.0, alpha=1.0, transmission=0.0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color) if isinstance(color, str) else color
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = lin(emit) if isinstance(emit, str) else emit
        b.inputs['Emission Strength'].default_value = strength
    if transmission:
        b.inputs['Transmission Weight'].default_value = transmission
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'BLENDED' if hasattr(m, 'surface_render_method') else None
    return m

def img_mat(name, path, rough=0.5, emit=0.0, alpha=False):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(path, check_existing=True)
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if emit:
        nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if alpha:
        nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    return m

def link(o, c):
    for x in list(o.users_collection): x.objects.unlink(o)
    c.objects.link(o); return o

_MESH = {}
def _unit(kind, *args):
    """Shared unit meshes -> objects are cheap linked duplicates (bpy.ops is far too slow for thousands of props)."""
    key = (kind,) + args
    if key in _MESH: return _MESH[key]
    me = bpy.data.meshes.new('U_' + '_'.join(map(str, key)))
    bm = bmesh.new()
    if kind == 'cube':
        bmesh.ops.create_cube(bm, size=1.0)
    elif kind == 'cyl':
        verts, ratio = args
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=1.0, radius2=ratio, depth=1.0)
    elif kind == 'sph':
        seg, = args
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(4, seg // 2), radius=1.0)
    elif kind == 'ico':
        sub, = args
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    elif kind == 'plane':
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
        for f in bm.faces: f.normal_update()
        bm.verts.ensure_lookup_table()
        uv = bm.loops.layers.uv.new()
        for f in bm.faces:
            for l in f.loops: l[uv].uv = (l.vert.co.x + 0.5, l.vert.co.y + 0.5)
    elif kind == 'torus':
        ratio, = args
        maj, mn, seg1, seg2 = 1.0, ratio, 32, 8
        vs = []
        for i in range(seg1):
            a = 2 * math.pi * i / seg1
            row = []
            for j in range(seg2):
                b = 2 * math.pi * j / seg2
                row.append(bm.verts.new(((maj + mn * math.cos(b)) * math.cos(a), (maj + mn * math.cos(b)) * math.sin(a), mn * math.sin(b))))
            vs.append(row)
        for i in range(seg1):
            for j in range(seg2):
                bm.faces.new((vs[i][j], vs[(i + 1) % seg1][j], vs[(i + 1) % seg1][(j + 1) % seg2], vs[i][(j + 1) % seg2]))
    bm.to_mesh(me); bm.free()
    if kind in ('cyl', 'sph', 'torus', 'ico'):
        for p in me.polygons: p.use_smooth = kind != 'ico'
        if kind == 'cyl':
            for p in me.polygons:
                if abs(p.normal.z) > 0.9: p.use_smooth = False
    _MESH[key] = me
    return me

def _obj(c, name, me, m, loc, rot, scale):
    o = bpy.data.objects.new(name, me); c.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.scale = scale
    if m is not None:
        o.material_slots and None
        if not me.materials: me.materials.append(None)
        o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = m
    return o

def box(c, name, loc, size, m, rot=(0, 0, 0), bevel=0.0):
    return _obj(c, name, _unit('cube'), m, loc, rot, size)

def cyl(c, name, loc, r, d, m, verts=32, rot=(0, 0, 0), r2=None):
    ratio = 1.0 if r2 is None else round(r2 / r, 3)
    return _obj(c, name, _unit('cyl', verts, ratio), m, loc, rot, (r, r, d))

def sph(c, name, loc, r, m, scale=(1, 1, 1), seg=24):
    return _obj(c, name, _unit('sph', seg), m, loc, (0, 0, 0), (r * scale[0], r * scale[1], r * scale[2]))

def ico(c, name, loc, r, m, sub=1):
    return _obj(c, name, _unit('ico', sub), m, loc, (0, 0, 0), (r, r, r))

def torus(c, name, loc, major, minor, m, rot=(0, 0, 0)):
    return _obj(c, name, _unit('torus', round(minor / major, 3)), m, loc, rot, (major, major, major))

def plane(c, name, loc, w, h, m, rot=(R(90), 0, 0)):
    return _obj(c, name, _unit('plane'), m, loc, rot, (w, h, 1))

def text(c, name, body, loc, size, m, rot=(R(90), 0, 0), font=FONT_SERIF, extrude=0.02, align='CENTER', spacing=1.0):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body; cu.size = size; cu.extrude = extrude
    cu.align_x = align; cu.align_y = 'CENTER'; cu.space_character = spacing
    if os.path.exists(font): cu.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new(name, cu); o.location = loc; o.rotation_euler = rot; c.objects.link(o)
    o.data.materials.append(m); return o

def light(c, name, kind, loc, energy, color='#ffffff', size=1.0, rot=(0, 0, 0), spot=None):
    ld = bpy.data.lights.new(name, kind); ld.energy = energy; ld.color = lin(color)[:3]
    if kind == 'AREA': ld.size = size
    if kind in ('POINT', 'SPOT'): ld.shadow_soft_size = size
    if kind == 'SPOT' and spot: ld.spot_size = spot; ld.spot_blend = 0.4
    if kind == 'POINT' and energy < 400: ld.use_shadow = False
    o = bpy.data.objects.new(name, ld); o.location = loc; o.rotation_euler = rot; c.objects.link(o); return o

# ------------------------------------------------------------------ materials (hall)
def parquet():
    m = bpy.data.materials.get('PARQUET')
    if m: return m
    m = bpy.data.materials.new('PARQUET'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 6, 1)
    br = nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 2.2; br.inputs['Mortar Size'].default_value = 0.004
    br.offset = 0.5; br.inputs['Color1'].default_value = lin('#5a3219'); br.inputs['Color2'].default_value = lin('#3e2210'); br.inputs['Mortar'].default_value = lin('#1c0f07')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40; nz.inputs['Detail'].default_value = 8
    mx = nt.nodes.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs['Fac'].default_value = 0.35
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], br.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    nt.links.new(br.outputs['Color'], mx.inputs['Color1']); nt.links.new(nz.outputs['Color'], mx.inputs['Color2'])
    nt.links.new(mx.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.22
    try: b.inputs['Coat Weight'].default_value = 0.4
    except Exception: pass
    return m

def marble(name='MARBLE', base='#e9e2d4'):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    w = nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 1.5; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 6
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = lin('#8f8778'); ramp.color_ramp.elements[1].color = lin(base)
    ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[1].position = 0.25
    nt.links.new(w.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.18; return m

def wallpanel():
    m = bpy.data.materials.get('WALL')
    if m: return m
    m = bpy.data.materials.new('WALL'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; nz.inputs['Detail'].default_value = 4
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = lin('#0f2a22'); ramp.color_ramp.elements[1].color = lin('#173b30')
    nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.6; return m

M = {}
def materials():
    M.update(
        gold=mat('GOLD', GOLD, 0.28, 1.0), darkwood=mat('DARKWOOD', '#3a2010', 0.35), wood=mat('WOOD', '#6b3d1e', 0.4),
        carpet=mat('CARPET', '#6e0d16', 0.9), velvet=mat('VELVET', '#4a0a12', 0.85), cloth=mat('TABLECLOTH', '#f3efe4', 0.7),
        black=mat('BLACK', '#0a0a0c', 0.4), ceiling=mat('CEILING', '#e8dcc4', 0.7), glass=mat('GLASS', '#ffffff', 0.02, transmission=1.0),
        bulb=mat('BULB', '#fff3d6', 0.3, emit='#ffd9a0', strength=25), screen=mat('SCREEN', '#0b0d14', 0.3, emit='#141a2e', strength=1.0),
        banner=mat('BANNER', '#f4efe2', 0.8, emit='#f4efe2', strength=0.15), house_red=mat('HOUSERED', HOUSE_RED, 0.6), house_gold=mat('HOUSEGOLD', HOUSE_GOLD, 0.5),
        tree=mat('XMAS_TREE', '#123d22', 0.8), redball=mat('BAUBLE_R', '#b3121f', 0.15, 0.6), goldball=mat('BAUBLE_G', GOLD, 0.15, 1.0),
        fairy=mat('FAIRY', '#ffe7b0', 0.3, emit='#ffcf7a', strength=40), plinth=mat('PLINTH', '#1a1410', 0.5), paddle=mat('PADDLE', '#f6f0e0', 0.5),
        metal=mat('METAL', '#b8b8b8', 0.25, 1.0), skinwood=mat('MAHOGANY', '#4a1c10', 0.3))
    M['parquet'] = parquet(); M['marble'] = marble(); M['wall'] = wallpanel()
    M['logo'] = img_mat('LOGO', os.path.join(TEX, "auction_emblem.png"), 0.4, emit=0.4, alpha=True)
    M['teamphoto'] = img_mat('TEAMPHOTO', os.path.join(TEX, "painting_landscape.jpg"), 0.5, emit=0.6)
    M['celebphoto'] = img_mat('CELEBPHOTO', os.path.join(TEX, "painting_map.jpg"), 0.5, emit=0.6)
    M['huddlephoto'] = img_mat('HUDDLEPHOTO', os.path.join(TEX, "painting_poster.jpg"), 0.5, emit=0.6)
    return M

# ------------------------------------------------------------------ hall geometry
HALL = dict(x0=-14, x1=14, y0=-20, y1=12, h=10.0, stage_y=5.0, stage_h=0.9)
SCREEN = dict(x=0.0, y=11.75, z=5.55, w=8.0, h=4.5)   # 16:9, bottom 3.3 m (above hosts' heads)

def chandelier(c, loc, rad=1.3):
    x, y, z = loc
    cyl(c, 'ch_rod', (x, y, z + 1.2), 0.03, 2.4, M['gold'])
    for k, (rr, zz, n) in enumerate([(rad, z, 16), (rad * 0.65, z + 0.45, 10), (rad * 0.35, z + 0.85, 6)]):
        torus(c, 'ch_ring', (x, y, zz), rr, 0.04, M['gold'])
        for i in range(n):
            a = 2 * math.pi * i / n
            sph(c, 'ch_bulb', (x + rr * math.cos(a), y + rr * math.sin(a), zz + 0.12), 0.07, M['bulb'], seg=10)
            cyl(c, 'ch_crys', (x + rr * math.cos(a), y + rr * math.sin(a), zz - 0.22), 0.035, 0.3, M['glass'], verts=6, r2=0.0)
    light(c, 'ch_light', 'POINT', (x, y, z + 0.2), 2600, '#ffd7a0', size=1.0)

def xmas_tree(c, loc, h=4.0):
    x, y, z = loc
    cyl(c, 'tree_trunk', (x, y, z + 0.3), 0.15, 0.6, M['darkwood'])
    rnd = random.Random(int(x * 10 + y))
    for k in range(4):
        r = h * 0.32 * (1 - k * 0.2); zz = z + 0.6 + k * h * 0.2
        cyl(c, 'tree_cone', (x, y, zz + h * 0.17), r, h * 0.38, M['tree'], verts=24, r2=r * 0.15)
        for i in range(10):
            a = rnd.random() * 6.283; rr = r * (0.55 + rnd.random() * 0.25); hh = zz + rnd.random() * h * 0.2
            sph(c, 'bauble', (x + rr * math.cos(a), y + rr * math.sin(a), hh), 0.07, M['redball' if i % 2 else 'goldball'], seg=10)
        for i in range(14):
            a = rnd.random() * 6.283; rr = r * (0.5 + rnd.random() * 0.3); hh = zz + rnd.random() * h * 0.22
            sph(c, 'fairy', (x + rr * math.cos(a), y + rr * math.sin(a), hh), 0.025, M['fairy'], seg=6)
    ico(c, 'tree_star', (x, y, z + h + 0.75), 0.22, M['fairy'])

def banner_vertical(c, name, x, y, z, w, h, rot_z, logo=True):
    """Static club banner (blue with yellow border + logo) hanging from the wall."""
    plane(c, name + '_bg', (x, y, z), w, h, M['house_red'], rot=(R(90), 0, rot_z))
    off = Vector((0, -0.015, 0)); off.rotate(Matrix.Rotation(rot_z, 3, 'Z'))
    plane(c, name + '_trim', (x - off.x * 0.5, y - off.y * 0.5, z), w + 0.12, h + 0.12, M['house_gold'], rot=(R(90), 0, rot_z)).location += Vector((-off.x, -off.y, 0)) * -0.5
    if logo:
        plane(c, name + '_logo', (x + off.x, y + off.y, z + h * 0.18), w * 0.7, w * 0.7 * 896 / 798, M['logo'], rot=(R(90), 0, rot_z))

def _n(rot_z):
    v = Vector((0, -1, 0)); v.rotate(Matrix.Rotation(rot_z, 3, 'Z')); return v

def banner_vertical(c, name, x, y, z, w, h, rot_z, logo=True):
    n = _n(rot_z); p = Vector((x, y, z))
    plane(c, name + '_trim', p - n * 0.012, w + 0.14, h + 0.14, M['house_gold'], rot=(R(90), 0, rot_z))
    plane(c, name + '_bg', p, w, h, M['house_red'], rot=(R(90), 0, rot_z))
    if logo:
        plane(c, name + '_logo', p + n * 0.012 + Vector((0, 0, h * 0.2)), w * 0.72, w * 0.72 * 896 / 798, M['logo'], rot=(R(90), 0, rot_z))

def framed_photo(c, name, x, y, z, w, h, rot_z, m):
    n = _n(rot_z); p = Vector((x, y, z))
    box(c, name + '_frame', tuple(p - n * 0.03), (w + 0.3, 0.06, h + 0.3), M['gold'], rot=(0, 0, rot_z), bevel=0.02)
    plane(c, name, p + n * 0.005, w, h, m, rot=(R(90), 0, rot_z))
    light(c, name + '_lamp', 'POINT', tuple(p + n * 0.9 + Vector((0, 0, h * 0.7))), 120, '#ffe2b8', size=0.2)

def build_hall():
    c = coll('HALL')
    H = HALL; x0, x1, y0, y1, h = H['x0'], H['x1'], H['y0'], H['y1'], H['h']
    W, D = x1 - x0, y1 - y0
    box(c, 'floor', (0, (y0 + y1) / 2, -0.05), (W, D, 0.1), M['parquet'])
    box(c, 'ceiling', (0, (y0 + y1) / 2, h + 0.1), (W, D, 0.2), M['ceiling'])
    # coffered ceiling beams
    for yy in range(int(y0) + 4, int(y1), 4): box(c, 'beam', (0, yy, h - 0.15), (W, 0.35, 0.3), M['gold'])
    for xx in (-7, 0, 7): box(c, 'beamx', (xx, (y0 + y1) / 2, h - 0.15), (0.35, D, 0.3), M['gold'])
    # walls
    box(c, 'wall_L', (x0 - 0.1, (y0 + y1) / 2, h / 2), (0.2, D, h), M['wall']); box(c, 'wall_R', (x1 + 0.1, (y0 + y1) / 2, h / 2), (0.2, D, h), M['wall'])
    box(c, 'wall_B', (0, y1 + 0.1, h / 2), (W, 0.2, h), M['wall']); box(c, 'wall_F', (0, y0 - 0.1, h / 2), (W, 0.2, h), M['wall'])
    # wainscot + gold mouldings + pilasters
    for side, xx, sgn in (('L', x0 + 0.02, 1), ('R', x1 - 0.02, -1)):
        box(c, 'wainscot', (xx + sgn * 0.05, (y0 + y1) / 2, 0.6), (0.1, D, 1.2), M['darkwood'])
        for zz in (1.22, h - 1.2): box(c, 'mould', (xx + sgn * 0.07, (y0 + y1) / 2, zz), (0.06, D, 0.08), M['gold'])
        for yy in range(int(y0) + 2, int(y1), 4):
            box(c, 'pilaster', (xx + sgn * 0.15, yy, h / 2), (0.3, 0.6, h), M['marble'])
            box(c, 'capital', (xx + sgn * 0.2, yy, h - 0.5), (0.4, 0.8, 0.3), M['gold'])
            box(c, 'base', (xx + sgn * 0.2, yy, 0.15), (0.4, 0.8, 0.3), M['gold'])
            light(c, 'sconce', 'POINT', (xx + sgn * 0.5, yy, 3.2), 120, '#ffcf8a', size=0.15)
            sph(c, 'sconce_b', (xx + sgn * 0.35, yy, 3.2), 0.09, M['bulb'], seg=10)
    box(c, 'wainscot_B', (0, y1 - 0.05, 0.6), (W, 0.1, 1.2), M['darkwood'])
    # red carpet aisle
    box(c, 'carpet', (0, (y0 + H['stage_y']) / 2, 0.006), (2.4, H['stage_y'] - y0, 0.012), M['carpet'])
    for xx in (-1.22, 1.22): box(c, 'carpet_trim', (xx, (y0 + H['stage_y']) / 2, 0.008), (0.06, H['stage_y'] - y0, 0.016), M['gold'])
    # stage
    sy, sh = H['stage_y'], H['stage_h']
    box(c, 'stage', (0, (sy + y1) / 2, sh / 2), (20, y1 - sy, sh), M['darkwood'], bevel=0.02)
    box(c, 'stage_edge', (0, sy + 0.02, sh - 0.04), (20.05, 0.08, 0.08), M['gold'])
    box(c, 'stage_floor', (0, (sy + y1) / 2, sh + 0.005), (19.8, y1 - sy - 0.1, 0.01), M['velvet'])
    for i, yy in enumerate([sy - 0.35, sy - 0.7]):
        box(c, 'step', (0, yy, sh * (2 - i) / 3 - sh / 6), (4, 0.36, sh * (2 - i) / 3), M['darkwood'])
    # curtains + proscenium
    for xx in (-10.5, 10.5):
        box(c, 'curtain', (xx, y1 - 1.2, h / 2), (3, 0.3, h), M['velvet'])
    box(c, 'pelmet', (0, y1 - 1.0, h - 0.7), (24, 0.3, 1.2), M['velvet'])
    box(c, 'pelmet_trim', (0, y1 - 1.18, h - 1.28), (24, 0.06, 0.08), M['gold'])
    # big presentation screen with gold frame (content composited live by the game -> object ANCHOR_SCREEN)
    S = SCREEN
    box(c, 'screen_frame', (S['x'], S['y'] + 0.06, S['z']), (S['w'] + 0.5, 0.1, S['h'] + 0.5), M['gold'], bevel=0.04)
    scr = plane(c, 'ANCHOR_SCREEN', (S['x'], S['y'], S['z']), S['w'], S['h'], M['screen'])
    # title plaque above screen
    text(c, 'title_top', 'THE GREAT AUCTION', (0, y1 - 0.25, h - 1.65), 0.62, M['gold'], font=FONT_SERIF, extrude=0.04)
    # club banners either side of the screen
    banner_vertical(c, 'bn_l', -6.4, y1 - 0.3, 5.6, 2.2, 4.6, 0.0)
    banner_vertical(c, 'bn_r', 6.4, y1 - 0.3, 5.6, 2.2, 4.6, 0.0)
    # championship banners on side walls (text) + framed real club photos
    for side, xx, rz in (('L', x0 + 0.25, R(-90)), ('R', x1 - 0.25, R(90))):
        for k, yy in enumerate((-12, -4)):
            banner_vertical(c, f'wb_{side}{k}', xx, yy, 6.6, 1.8, 3.6, rz)
    framed_photo(c, 'PHOTO_TEAM', x0 + 0.2, 2.0, 3.9, 4.0, 4.0 * 500 / 890, R(-90), M['teamphoto'])
    framed_photo(c, 'PHOTO_CELEB', x1 - 0.2, 2.0, 3.9, 3.4, 3.4 * 1202 / 1600, R(90), M['celebphoto'])
    framed_photo(c, 'PHOTO_HUDDLE', x0 + 0.2, -8.0, 3.9, 3.4, 3.4 * 1202 / 1600, R(-90), M['huddlephoto'])
    # chandeliers
    for yy in (-13, -5, 2.5):
        chandelier(c, (0, yy, h - 2.6), 1.4)
        for xx in (-8, 8): chandelier(c, (xx, yy, h - 2.4), 0.9)
    # christmas trees
    xmas_tree(c, (-8.6, 9.0, sh), 4.2); xmas_tree(c, (8.6, 9.0, sh), 4.2)
    xmas_tree(c, (-12.6, -18.4, 0), 4.6); xmas_tree(c, (12.6, -18.4, 0), 4.6)
    # stage lighting
    for xx in (-4, 0, 4):
        sp = light(c, 'stage_spot', 'SPOT', (xx, sy - 3.5, h - 0.4), 2600, '#fff1dc', size=0.25, spot=R(40))
        tc = sp.constraints.new('TRACK_TO'); tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'
        e = bpy.data.objects.new('spot_target', None); e.location = (xx * 0.6, sy + 2.5, sh + 1.2); c.objects.link(e); tc.target = e
    light(c, 'hall_fill', 'AREA', (0, -6, h - 0.3), 1800, '#ffe0b5', size=14, rot=(0, 0, 0))
    light(c, 'screen_bounce', 'AREA', (0, y1 - 1.5, 3.5), 120, '#9fb4ff', size=6, rot=(R(90), 0, 0))
    return c

# ------------------------------------------------------------------ props
def podium(c, loc):
    x, y, z = loc
    box(c, 'podium_body', (x, y, z + 0.55), (1.1, 0.6, 1.1), M['skinwood'], bevel=0.03)
    box(c, 'podium_top', (x, y - 0.02, z + 1.13), (1.3, 0.75, 0.07), M['darkwood'], rot=(R(-8), 0, 0), bevel=0.02)
    box(c, 'podium_trim', (x, y - 0.31, z + 0.55), (1.12, 0.02, 0.9), M['gold'])
    box(c, 'podium_panel', (x, y - 0.325, z + 0.6), (0.9, 0.02, 0.72), M['house_red'])
    plane(c, 'podium_logo', (x, y - 0.34, z + 0.62), 0.55, 0.55 * 896 / 798, M['logo'])
    # the host faces -Y, so his RIGHT hand side is -X: the sound block sits there (gavel hand), the mic on his left
    cyl(c, 'mic_stem', (x + 0.25, y - 0.15, z + 1.32), 0.008, 0.36, M['black'], verts=8, rot=(R(-25), 0, 0))
    sph(c, 'mic_head', (x + 0.25, y - 0.24, z + 1.49), 0.03, M['black'], seg=10)
    cyl(c, 'sound_block', (x - 0.25, y - 0.05, z + 1.18), 0.09, 0.04, M['darkwood'])

def _root(c, name, loc=(0, 0, 0)):
    """Unscaled EMPTY parent – props built from scaled unit meshes must never be parented to a scaled mesh."""
    r = bpy.data.objects.new(name, None); c.objects.link(r); r.location = loc; r.empty_display_size = 0.1
    return r

def _adopt(root, parts):
    from mathutils import Matrix
    for p in parts:
        p.parent = root; p.matrix_parent_inverse = Matrix.Identity(4)
    return root

def gavel(c, name='GAVEL'):
    """Auction gavel. Root = grip; handle along +Z, head across the top (along X)."""
    r = _root(c, name)
    parts = [cyl(c, name + '_handle', (0, 0, 0.1), 0.014, 0.26, M['skinwood']),
             cyl(c, name + '_head', (0, 0, 0.24), 0.042, 0.17, M['skinwood'], rot=(0, R(90), 0))]
    for xx in (-0.055, 0.055):
        parts.append(cyl(c, name + '_band', (xx, 0, 0.24), 0.044, 0.012, M['gold'], rot=(0, R(90), 0)))
    return _adopt(r, parts)

def trophy(c, loc, scale=1.0, name='TROPHY'):
    """Championship cup. Parts hang under an unscaled EMPTY root, so the root can be moved, constrained or hidden as one."""
    x, y, z = loc; s = scale
    g = mat('TROPHY_GOLD', '#ffd35a', 0.2, 1.0, emit='#ffb000', strength=0.35)
    root = bpy.data.objects.new(name, None); c.objects.link(root)
    root.empty_display_type = 'PLAIN_AXES'; root.empty_display_size = 0.2 * s; root.location = (x, y, z)
    parts = [cyl(c, name + '_base', (0, 0, 0.06 * s), 0.16 * s, 0.12 * s, M['black']),
             cyl(c, name + '_base2', (0, 0, 0.15 * s), 0.12 * s, 0.06 * s, g),
             cyl(c, name + '_stem', (0, 0, 0.27 * s), 0.035 * s, 0.2 * s, g),
             sph(c, name + '_knot', (0, 0, 0.38 * s), 0.06 * s, g),
             cyl(c, name + '_cup', (0, 0, 0.58 * s), 0.17 * s, 0.36 * s, g, r2=0.08 * s)]
    parts[-1].rotation_euler = (R(180), 0, 0)
    for sgn in (-1, 1):
        parts.append(torus(c, name + '_handle', (sgn * 0.19 * s, 0, 0.6 * s), 0.09 * s, 0.014 * s, g, rot=(R(90), 0, 0)))
    from mathutils import Matrix
    for p in parts:
        p.parent = root; p.matrix_parent_inverse = Matrix.Identity(4)
    return root

def rebuild_trophies():
    """Replace trophies saved by older builds (their parts were parented to a scaled mesh and collapsed)."""
    spec = {'TROPHY_STAGE': ((3.9, 10.0, HALL['stage_h'] + 1.05), 1.4), 'TROPHY_HELD': ((0, 0, -5), 1.0)}
    for nm, (loc, sc) in spec.items():
        old = bpy.data.objects.get(nm)
        if old and old.type == 'EMPTY' and old.get('v2'):
            continue
        coll = old.users_collection[0] if old else bpy.data.collections['EXTRAS']
        if old:
            for k in list(old.children) + [old]:
                bpy.data.objects.remove(k, do_unlink=True)
        r = trophy(coll, loc, sc, nm); r['v2'] = 1

def paddle(c, name, number_mat=None):
    """Bidding paddle. Root = grip point; handle runs up the root's +Z into the disc (disc faces root -Y)."""
    r = _root(c, name)
    parts = [cyl(c, name + '_h', (0, 0, 0.09), 0.015, 0.2, M['darkwood']),
             cyl(c, name + '_disc', (0, 0, 0.27), 0.11, 0.012, M['paddle'], rot=(R(90), 0, 0)),
             torus(c, name + '_rim', (0, 0, 0.27), 0.11, 0.006, M['gold'], rot=(R(90), 0, 0))]
    return _adopt(r, parts)

def pen(c, name):
    r = _root(c, name)
    return _adopt(r, [cyl(c, name + '_body', (0, 0, 0.06), 0.006, 0.13, mat('PEN', '#14182a', 0.3, 0.6)),
                      cyl(c, name + '_tip', (0, 0, -0.008), 0.003, 0.012, M['gold'])])

def display_case(c, name, loc, content_fn=None, locked=False):
    x, y, z = loc
    box(c, name + '_plinth', (x, y, z + 0.5), (0.8, 0.8, 1.0), M['plinth'], bevel=0.02)
    box(c, name + '_trim', (x, y, z + 1.01), (0.84, 0.84, 0.04), M['gold'])
    box(c, name + '_glass', (x, y, z + 1.45), (0.74, 0.74, 0.84), mat('CASE_GLASS', '#dfefff', 0.05, alpha=0.06))
    for dx in (-0.37, 0.37):
        for dy in (-0.37, 0.37):
            box(c, name + '_post', (x + dx, y + dy, z + 1.45), (0.025, 0.025, 0.84), M['gold'])
    sl = light(c, name + '_light', 'SPOT', (x, y + 0.9, z + 2.7), 220, '#fff0d8', size=0.05, rot=(R(-32), 0, 0), spot=R(34)); sl.data.use_shadow = False
    if locked:
        box(c, name + '_lid', (x, y, z + 1.89), (0.78, 0.78, 0.04), M['gold'])
        box(c, name + '_cover', (x, y, z + 1.45), (0.72, 0.72, 0.82), mat('VELVET_DARK', '#2a0710', 0.85))
        lk = box(c, name + '_lock', (x, y + 0.38, z + 1.42), (0.14, 0.04, 0.12), M['gold'], bevel=0.01)
        torus(c, name + '_shackle', (x, y + 0.38, z + 1.5), 0.045, 0.011, M['gold'], rot=(R(90), 0, 0))
    if content_fn: content_fn(c, (x, y, z + 1.05))

# ------------------------------------------------------------------ fictional demo collectibles (NOT catalogue items)
def obj_pocketwatch(c, p, s=1.0, name='DEMO_WATCH'):
    x, y, z = p
    w = cyl(c, name, (x, y, z + 0.12 * s), 0.09 * s, 0.025 * s, M['gold'], rot=(R(75), 0, 0))
    face = cyl(c, name + '_face', (x, y - 0.013 * s, z + 0.123 * s), 0.075 * s, 0.006 * s, mat('ENAMEL', '#f5efe0', 0.2), rot=(R(75), 0, 0))
    face.parent = w; face.matrix_parent_inverse = w.matrix_world.inverted()
    crown = sph(c, name + '_crown', (x, y + 0.005, z + 0.225 * s), 0.016 * s, M['gold']); crown.parent = w; crown.matrix_parent_inverse = w.matrix_world.inverted()
    for i in range(10):
        t = torus(c, name + '_chain', (x + 0.02 * i * s, y + 0.02 * s, z + 0.02 * s), 0.012 * s, 0.003 * s, M['gold']); t.parent = w; t.matrix_parent_inverse = w.matrix_world.inverted()
    return w

def obj_football(c, p, s=1.0, name='DEMO_BALL'):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.11 * s); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); c.objects.link(o); o.location = (p[0], p[1], p[2] + 0.11 * s)
    o.data.materials.append(mat('LEATHER_L', '#e9dcc0', 0.6)); o.data.materials.append(mat('LEATHER_D', '#3b2414', 0.6))
    for i, f in enumerate(o.data.polygons):
        f.material_index = 1 if (i % 7 == 0) else 0
        f.use_smooth = False
    o.modifiers.new('bv', 'BEVEL').width = 0.004
    return o

def obj_boots(c, p, s=1.0, name='DEMO_BOOTS'):
    out = []
    for k, dx in enumerate((-0.07, 0.07)):
        b = box(c, f'{name}_{k}', (p[0] + dx * s, p[1], p[2] + 0.05 * s), (0.09 * s, 0.26 * s, 0.09 * s), mat('BOOT', '#1c120b', 0.35), bevel=0.03)
        b.rotation_euler = (0, 0, R(8 if k else -8)); out.append(b)
        for j in range(3): cyl(c, 'stud', (p[0] + dx * s, p[1] - 0.08 * s + j * 0.08 * s, p[2] + 0.003), 0.012 * s, 0.01, M['metal'], verts=8)
    return out[0]

def obj_medal(c, p, s=1.0, name='DEMO_MEDAL'):
    m = cyl(c, name, (p[0], p[1], p[2] + 0.14 * s), 0.07 * s, 0.01 * s, M['gold'], rot=(R(80), 0, 0))
    plane(c, name + '_ribbon', (p[0], p[1] + 0.01, p[2] + 0.3 * s), 0.05 * s, 0.22 * s, M['house_red'], rot=(R(80), 0, 0))
    return m

def obj_coins(c, p, s=1.0, name='DEMO_COINS'):
    rnd = random.Random(3)
    for i in range(7):
        cyl(c, f'{name}_{i}', (p[0] + rnd.uniform(-0.05, 0.05) * s, p[1] + rnd.uniform(-0.05, 0.05) * s, p[2] + 0.006 + i * 0.008 * s), 0.035 * s, 0.007 * s, M['gold'] if i % 3 else M['metal'])

def obj_vase(c, p, s=1.0, name='DEMO_VASE'):
    v = cyl(c, name, (p[0], p[1], p[2] + 0.22 * s), 0.11 * s, 0.44 * s, mat('PORCELAIN', '#eef2f7', 0.15), verts=32)
    v.data = v.data.copy()
    me = v.data
    for vert in me.vertices:
        zz = vert.co.z + 0.5
        f = 0.75 + 0.45 * math.sin(zz * 3.1) - 0.25 * (zz > 0.85)
        vert.co.x *= f; vert.co.y *= f
    v.modifiers.new('sub', 'SUBSURF').levels = 2
    band = cyl(c, name + '_band', (p[0], p[1], p[2] + 0.25 * s), 0.13 * s, 0.05 * s, mat('COBALT', '#1f3c8f', 0.2), verts=32)
    return v

def obj_painting(c, p, s=1.0, name='DEMO_PAINTING', rot_z=0.0):
    pm = bpy.data.materials.get('LANDSCAPE_PAINT')
    if not pm:
        pm = bpy.data.materials.new('LANDSCAPE_PAINT'); pm.use_nodes = True; nt = pm.node_tree; b = nt.nodes['Principled BSDF']
        tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['UV'], sep.inputs[0])
        ramp = nt.nodes.new('ShaderNodeValToRGB'); r = ramp.color_ramp
        r.elements[0].color = lin('#2d4a1f'); r.elements[1].color = lin('#9fb6d6'); r.elements[0].position = 0.42; r.elements[1].position = 0.55
        e = r.elements.new(0.8); e.color = lin('#e8c890')
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6
        add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'; mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 0.12
        nt.links.new(nz.outputs['Fac'], mul.inputs[0]); nt.links.new(sep.outputs['Y'], add.inputs[0]); nt.links.new(mul.outputs[0], add.inputs[1])
        nt.links.new(add.outputs[0], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    n = _n(rot_z); pp = Vector(p)
    box(c, name + '_frame', tuple(pp - n * 0.02), (0.7 * s, 0.05, 0.55 * s), M['gold'], rot=(0, 0, rot_z), bevel=0.02)
    return plane(c, name, tuple(pp + n * 0.01), 0.6 * s, 0.45 * s, pm, rot=(R(90), 0, rot_z))

def obj_shirt(c, p, s=1.0, name='DEMO_SHIRT', rot_z=0.0, color='#e9e1cf', collar='#1d4d2e'):
    """Plain vintage football shirt (fictional, no badge or sponsor) on a stand."""
    me = bpy.data.meshes.new(name)
    pts = [(-0.18, 0), (0.18, 0), (0.2, 0.42), (0.38, 0.36), (0.44, 0.48), (0.22, 0.62), (0.08, 0.64), (0, 0.6), (-0.08, 0.64), (-0.22, 0.62), (-0.44, 0.48), (-0.38, 0.36), (-0.2, 0.42)]
    bm = bmesh.new(); vs = [bm.verts.new((x * s, 0, z * s)) for x, z in pts]; bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); c.objects.link(o); o.location = (p[0], p[1], p[2] + 0.25); o.rotation_euler = (0, 0, rot_z)
    sol = o.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.04 * s
    o.modifiers.new('sub', 'SUBSURF').levels = 1
    o.data.materials.append(mat('SHIRT_' + color, color, 0.75))
    cyl(c, name + '_collar', (p[0], p[1] - 0.01, p[2] + 0.25 + 0.61 * s), 0.06 * s, 0.03 * s, mat('COLLAR_' + collar, collar, 0.7), rot=(R(90), 0, rot_z))
    cyl(c, name + '_stand', (p[0], p[1] + 0.03, p[2] + 0.13), 0.012, 0.26, M['metal'])
    return o

# ------------------------------------------------------------------ people
import sys
sys.path.insert(0, HERE)
import chars

PALETTE_TOP = ['#1f2a44', '#3c4a3e', '#5b2a2a', '#2f5d8a', '#4a4a4f', '#6b5537', '#22313f', '#7a1f2b', '#2e5e4e', '#40343f', '#1b1b1f', '#8a6f45', '#33507a', '#5a6470']
PALETTE_PANTS = ['#1d1f26', '#2a3550', '#3b3a36', '#1c1c1c', '#4a4136', '#262b33']
HAIRS_M = ['Hair_SimpleParted', 'Hair_Buzzed', 'Hair_SimpleParted', 'Hair_Long', 'Hair_Buzzed']
HAIRCOL = ['#1a120c', '#2a1c12', '#3b2a1a', '#6b4a2b', '#a88560', '#111111', '#8d8d8d']
STYLES = ['sweater', 'jacket', 'polo', 'sweater', 'shirt', 'jacket', 'sweater']

def person_spec(seed, role='player'):
    r = random.Random(seed)
    sp = dict(sex='M', skin=r.choice(['light', 'light', 'light', 'dark']), hair=r.choice(HAIRS_M), hair_color=r.choice(HAIRCOL),
              beard=r.random() < 0.35, top=r.choice(PALETTE_TOP), pants=r.choice(PALETTE_PANTS), shirt=r.choice(['#f2f2f2', '#dfe6ee', '#f3ead8']),
              style=r.choice(STYLES), shoe=r.choice(['#15110e', '#1a1a1a', '#3a2516', '#e8e8e8']), scale=r.uniform(0.96, 1.04))
    if role == 'coach':
        sp.update(style='jacket', top='#22262e', hair_color='#8d8d8d', tie=None)
    if role == 'manager':
        sp.update(sex='F', hair=r.choice(['Hair_Buns', 'Hair_Long']), hair_color=r.choice(HAIRCOL[:5]), style='jacket', top=r.choice(['#2b2f3a', '#40343f', '#5b2a2a']), beard=False, scale=0.97)
    return sp

HOSTS = {
    'MAAZ': dict(sex='M', skin='light', tint='m', hair='Hair_SimpleParted', hair_color='#140d08', beard=True, top='#101218', shirt='#f4f4f4', tie='#c9a227', pants='#101218', style='suit', shoe='#0b0b0b', scale=1.02),
    'AFFAN': dict(sex='M', skin='light', tint='a', hair='Hair_Buzzed', hair_color='#1a120c', beard=True, top='#1b2b5c', shirt='#f4f4f4', tie=None, pants='#151a2a', style='jacket', shoe='#2a1a10', scale=1.0),
}

def chair(c, loc, rot_z):
    x, y, z = loc
    seat = box(c, 'chair_seat', (x, y, 0.46), (0.46, 0.46, 0.06), M['velvet'], rot=(0, 0, rot_z), bevel=0.01)
    back = Vector((0, 0.22, 0)); back.rotate(Matrix.Rotation(rot_z, 3, 'Z'))
    box(c, 'chair_back', (x + back.x, y + back.y, 0.78), (0.46, 0.05, 0.62), M['gold'], rot=(0, 0, rot_z), bevel=0.01)
    for dx in (-0.2, 0.2):
        for dy in (-0.2, 0.2):
            v = Vector((dx, dy, 0)); v.rotate(Matrix.Rotation(rot_z, 3, 'Z'))
            cyl(c, 'chair_leg', (x + v.x, y + v.y, 0.22), 0.02, 0.44, M['gold'], verts=8)

SEAT_BACK = 0.10   # sitting animation: pelvis sits this far behind the armature origin (tuned in look test)

STAGE_FOCUS = Vector((0.0, 7.4))   # where the audience looks during presentations (podium / screen centre)

def seat_layout(x, y, n=5):
    """Cabaret seating: chairs in an arc on the side of the table AWAY from the stage, everybody facing the
    stage across their own table. Returns [(px, py, face)] – face = rot z (characters face -Y at rotation 0)."""
    to_stage = (STAGE_FOCUS - Vector((x, y))).normalized()
    base = math.atan2(-to_stage.y, -to_stage.x)           # direction from the table centre to the back side
    offs = [-68, -34, 0, 34, 68][:n] if n <= 5 else [-80, -48, -16, 16, 48, 80][:n]
    out = []
    for k, d in enumerate(offs):
        a = base + math.radians(d)
        px, py = x + 1.12 * math.cos(a), y + 1.12 * math.sin(a)
        to_tab = (Vector((x, y)) - Vector((px, py))).normalized()
        to_stg = (STAGE_FOCUS - Vector((px, py))).normalized()
        f = (to_tab * 0.45 + to_stg * 0.55).normalized()
        face = math.atan2(f.x, -f.y) + math.radians(random.Random(int(x * 13 + y * 7) + k).uniform(-6, 6))
        out.append((px, py, face))
    return out

def table_group(c, idx, loc, seed, n=5, seated_anim=True, banner=True, open_dir=+1):
    """A team table: cloth, chairs, n seated people (cabaret arc facing the stage), paddles, cards, pen,
    glasses; ANCHOR_BANNER_{idx} plane on a pole beside the table."""
    x, y, z = loc
    g = coll(f'TABLE_{idx}', c)
    cyl(g, f'table_{idx}', (x, y, 0.74), 0.82, 0.04, M['cloth'], verts=48)
    cyl(g, f'tablecloth_{idx}', (x, y, 0.37), 0.85, 0.72, M['cloth'], verts=48, r2=0.9)
    torus(g, f'table_rim_{idx}', (x, y, 0.72), 0.86, 0.012, M['gold'])
    cyl(g, f'candle_{idx}', (x, y, 0.85), 0.03, 0.18, mat('WAX', '#f6efe0', 0.4), verts=12)
    sph(g, f'flame_{idx}', (x, y, 0.96), 0.015, M['fairy'], scale=(1, 1, 1.8), seg=8)
    light(g, f'candle_light_{idx}', 'POINT', (x, y, 1.0), 6, '#ffb060', size=0.05)
    # small fir sprig + baubles as a table decoration
    for k in range(3):
        a = k * 2.1 + 0.4
        sph(g, f'tbauble_{idx}', (x + 0.16 * math.cos(a), y + 0.16 * math.sin(a), 0.8), 0.035, M['redball'] if k % 2 else M['goldball'])
    rnd = random.Random(seed)
    people = []
    seats = seat_layout(x, y, n)
    for k, (px, py, face) in enumerate(seats):
        chair(g, (px, py, 0), face)
        role = 'player'
        if k == 4 and idx in (1, 3): role = 'manager'          # one or two club managers in the hall
        elif k == 0 and rnd.random() < 0.6: role = 'coach'
        sp = person_spec(seed * 31 + k, role)
        off = Vector((0, -SEAT_BACK, 0)); off.rotate(Matrix.Rotation(face, 3, 'Z'))
        ch = chars.make_character(f'T{idx}P{k}', sp, coll=g, loc=(px + off.x, py + off.y, 0), rot_z=face)
        ch['seat'] = (px + off.x, py + off.y, face); ch['chair'] = (px, py); ch['table'] = idx; ch['captain'] = 1 if k == len(seats) // 2 else 0
        people.append(ch)
        # each place: a glass; the captain's place: bid card + pen
        fx, fy = math.sin(face), -math.cos(face)
        gx, gy = px + fx * 0.52, py + fy * 0.52
        cyl(g, f'glass_{idx}', (gx + 0.12 * fy, gy - 0.12 * fx, 0.81), 0.03, 0.11, mat('GLASSW', '#e8f2ff', 0.05, alpha=0.25), verts=12)
        if ch['captain']:
            cd = box(g, f'CARD_{idx}', (gx, gy, 0.765), (0.12, 0.08, 0.003), mat('CARD', '#fbf8ef', 0.6), rot=(0, 0, face))
            pn = pen(g, f'PEN_{idx}'); pn.location = (gx + 0.1 * fy, gy - 0.1 * fx, 0.77); pn.rotation_euler = (R(90), 0, face + R(70))
    # paddles lying on the table in front of the captain (handle towards him)
    cx, cy, cf = seats[len(seats) // 2]
    fx, fy = math.sin(cf), -math.cos(cf)
    for k in range(2):
        pd = paddle(g, f'PADDLE_{idx}_{k}')
        pd.location = (cx + fx * (0.45 + 0.05 * k) + (k - 0.5) * 0.3 * fy, cy + fy * (0.45 + 0.05 * k) - (k - 0.5) * 0.3 * fx, 0.775)
        pd.rotation_euler = (R(90), 0, cf + R(180))
    if banner:
        side = 1.0 if x >= 0 else -1.0
        bx, by = x + side * 1.45, y + 0.15
        cyl(g, f'pole_{idx}', (bx, by, 1.6), 0.025, 3.2, M['gold'], verts=12)
        sph(g, f'pole_top_{idx}', (bx, by, 3.22), 0.05, M['gold'])
        box(g, f'bar_{idx}', (bx, by, 3.12), (1.35, 0.04, 0.04), M['gold'])
        bn = plane(g, f'ANCHOR_BANNER_{idx}', (bx, by, 2.68), 1.2, 0.8, M['banner'], rot=(R(90), 0, 0))
        bn['team_slot'] = idx
    return g, people

# ------------------------------------------------------------------ exterior (village + auction house), offset +600 m in X
EXT = Vector((600, 0, 0))

def snow_mat():
    m = bpy.data.materials.get('SNOW')
    if m: return m
    m = bpy.data.materials.new('SNOW'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.4; nz.inputs['Detail'].default_value = 6
    ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = lin('#c9d3e0'); ramp.color_ramp.elements[1].color = lin('#f7f9fc')
    nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.55
    try: b.inputs['Subsurface Weight'].default_value = 0.1
    except Exception: pass
    return m

def pine(c, loc, h, rnd):
    x, y, z = loc
    cyl(c, 'pine_trunk', (x, y, z + h * 0.08), h * 0.03, h * 0.16, M['darkwood'], verts=8)
    for k in range(3):
        r = h * 0.28 * (1 - k * 0.25); zz = z + h * (0.15 + k * 0.25)
        cyl(c, 'pine', (x, y, zz + h * 0.18), r, h * 0.42, M['pine'], verts=10, r2=0.0)
        cyl(c, 'pine_snow', (x, y, zz + h * 0.3), r * 0.55, h * 0.18, M['snow'], verts=10, r2=0.0)

def house(c, loc, w, d, h, rot_z, rnd):
    x, y, z = loc
    wall = rnd.choice(['WALL_EXT1', 'WALL_EXT2', 'WALL_EXT3'])
    b = box(c, 'house', (x, y, z + h / 2), (w, d, h), M[wall], rot=(0, 0, rot_z))
    # gabled roof
    me = bpy.data.meshes.new('roof'); bm = bmesh.new()
    pts = [(-w / 2 - 0.3, -d / 2 - 0.3, h), (w / 2 + 0.3, -d / 2 - 0.3, h), (w / 2 + 0.3, d / 2 + 0.3, h), (-w / 2 - 0.3, d / 2 + 0.3, h), (-w / 2 - 0.3, 0, h + d * 0.45), (w / 2 + 0.3, 0, h + d * 0.45)]
    v = [bm.verts.new(p) for p in pts]
    for f in ((0, 1, 5, 4), (3, 2, 5, 4), (0, 4, 3), (1, 2, 5)): bm.faces.new([v[i] for i in f])
    bm.to_mesh(me); bm.free()
    ro = bpy.data.objects.new('roof', me); c.objects.link(ro); ro.location = (x, y, z); ro.rotation_euler = (0, 0, rot_z)
    ro.data.materials.append(M['snow'])
    for i in range(int(w // 2)):
        v = Vector((-w / 2 + 1.2 + i * 2, -d / 2 - 0.01, h * 0.55)); v.rotate(Matrix.Rotation(rot_z, 3, 'Z'))
        box(c, 'window', (x + v.x, y + v.y, z + v.z), (0.7, 0.05, 0.9), M['window'], rot=(0, 0, rot_z))

def build_exterior():
    c = coll('EXT'); rnd = random.Random(7)
    M.update(pine=mat('PINE', '#1c3a2a', 0.85), snow=snow_mat(), window=mat('WINDOW_WARM', '#ffcc80', 0.3, emit='#ff9d3c', strength=2.2),
             WALL_EXT1=mat('WALL_EXT1', '#e8dcc6', 0.8), WALL_EXT2=mat('WALL_EXT2', '#d9c2a3', 0.8), WALL_EXT3=mat('WALL_EXT3', '#c9b08f', 0.8),
             stone=mat('STONE', '#e6dcc8', 0.7), road=mat('ROAD', '#5d6168', 0.7), lamp=mat('LAMP', '#ffd38a', 0.3, emit='#ffc46b', strength=30))
    O = EXT
    sun = light(c, 'SUN', 'SUN', tuple(O + Vector((0, 0, 50))), 3.0, '#ffd9b0', rot=(R(78), 0, R(210)))
    sun.data.angle = R(2)
    # terrain with hills
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=120, y_subdivisions=120, size=1600, location=O)
    t = link(bpy.context.object, c); t.name = 'terrain'
    for v in t.data.vertices:
        d = Vector((v.co.x, v.co.y)).length
        v.co.z = max(0, (d - 90)) * 0.06 * (1 + 0.6 * math.sin(v.co.x * 0.008) * math.cos(v.co.y * 0.011)) + 3 * math.sin(v.co.x * 0.03) * math.sin(v.co.y * 0.025) * min(1, max(0, (d - 60) / 60))
    for p in t.data.polygons: p.use_smooth = True
    t.data.materials.append(M['snow'])
    # plaza + road
    box(c, 'plaza', tuple(O + Vector((0, -18, 0.02))), (46, 34, 0.04), M['road'])
    box(c, 'road', tuple(O + Vector((0, -160, 0.02))), (9, 260, 0.04), M['road'])
    # the auction house: neoclassical, 34 m wide, portico with 8 columns
    bx, by = O.x, O.y + 8
    box(c, 'ah_body', (bx, by + 8, 8), (34, 22, 16), M['stone'])
    box(c, 'ah_plinth', (bx, by - 3.5, 0.9), (30, 7, 1.8), M['stone'])
    for i in range(4): box(c, 'ah_step', (bx, by - 7.2 - i * 0.45, 0.22 + 0.45 * (3 - i) / 2), (26, 0.45, 0.45 * (4 - i)), M['stone'])
    for i in range(8):
        xx = bx - 12.25 + i * 3.5
        cyl(c, 'ah_col', (xx, by - 5.5, 1.8 + 5.6), 0.62, 11.2, M['stone'], verts=24)
        box(c, 'ah_cap', (xx, by - 5.5, 13.2), (1.6, 1.6, 0.4), M['stone'])
    box(c, 'ah_entab', (bx, by - 5, 14.0), (30, 2.6, 1.6), M['stone'])
    # pediment
    me = bpy.data.meshes.new('ped'); bm = bmesh.new()
    v = [bm.verts.new(p) for p in ((-15.5, -1.3, 0), (15.5, -1.3, 0), (0, -1.3, 5.2), (-15.5, 1.3, 0), (15.5, 1.3, 0), (0, 1.3, 5.2))]
    for f in ((0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)): bm.faces.new([v[i] for i in f])
    bm.to_mesh(me); bm.free(); ped = bpy.data.objects.new('ah_pediment', me); c.objects.link(ped); ped.location = (bx, by - 5, 14.8); ped.data.materials.append(M['stone'])
    # house emblem in the pediment, gold title on the frieze, championship banner between the middle columns
    plane(c, 'ah_logo', (bx, by - 6.33, 16.7), 3.2, 3.2 * 896 / 798, M['logo'])
    text(c, 'ah_title', 'AUCTION  HOUSE', (bx, by - 6.35, 14.0), 1.15, M['gold'], extrude=0.05, spacing=1.15)
    plane(c, 'ah_banner_bg', (bx, by - 5.9, 9.6), 6.6, 4.2, M['house_red'])
    plane(c, 'ah_banner_trim', (bx, by - 5.88, 9.6), 6.9, 4.5, M['house_gold'])
    text(c, 'ah_banner_t1', 'THE GREAT AUCTION', (bx, by - 5.95, 10.75), 0.5, M['house_gold'], font=FONT_SANS, extrude=0.01)
    text(c, 'ah_banner_t2', 'CHAMPIONSHIP', (bx, by - 5.95, 9.95), 0.5, M['house_gold'], font=FONT_SANS, extrude=0.01)
    text(c, 'ah_banner_t3', 'DIE GROSSE AUKTIONSMEISTERSCHAFT', (bx, by - 5.95, 9.05), 0.24, mat('WHITE_EMIT', '#ffffff', 0.5, emit='#ffffff', strength=0.6), font=FONT_SANS, extrude=0.005)
    # doors + warm light
    box(c, 'ah_door', (bx, by - 2.95, 3.6), (3.6, 0.1, 5.2), M['window'])
    light(c, 'door_glow', 'AREA', (bx, by - 3.6, 3.6), 900, '#ffb35c', size=4, rot=(R(90), 0, 0))
    for i in range(10):
        xx = bx - 14 + i * 3.1
        for zz in (4.5, 9.5):
            box(c, 'ah_winframe', (xx, by - 2.97, zz), (1.0, 0.05, 1.9), M['darkwood'])
            box(c, 'ah_win', (xx, by - 3.0, zz), (0.8, 0.05, 1.7), M['window'])
    # fairy-light garlands on the columns
    for i in range(8):
        xx = bx - 12.25 + i * 3.5
        for k in range(14):
            a = k * 0.9; sph(c, 'col_light', (xx + 0.66 * math.cos(a), by - 5.5 + 0.66 * math.sin(a), 2.2 + k * 0.75), 0.06, M['fairy'], seg=6)
    # flag poles with club flags
    for xx in (-20, 20):
        cyl(c, 'flagpole', (bx + xx, by - 12, 6), 0.08, 12, M['metal'], verts=12)
        plane(c, 'flag', (bx + xx + 1.3, by - 12, 10.8), 2.4, 1.6, M['house_red'])
        plane(c, 'flag_logo', (bx + xx + 1.3, by - 12.01, 10.8), 1.0, 1.0 * 896 / 798, M['logo'])
    # lanterns + big christmas tree on the plaza
    for xx in (-10, -5, 5, 10):
        for yy in (-14, -26):
            cyl(c, 'lantern_pole', (bx + xx, by + yy, 1.8), 0.06, 3.6, M['black'], verts=10)
            sph(c, 'lantern', (bx + xx, by + yy, 3.7), 0.22, M['lamp'], seg=12)
            light(c, 'lantern_l', 'POINT', (bx + xx, by + yy, 3.6), 250, '#ffc46b', size=0.2)
    xmas_tree(c, (bx + 15, by - 22, 0), 9.0)
    # village: houses + pines
    for i in range(60):
        a = rnd.uniform(0, 6.283); r = rnd.uniform(45, 260)
        hx, hy = bx + r * math.cos(a), by + r * math.sin(a)
        if abs(hx - bx) < 9 and hy < by: continue
        house(c, (hx, hy, 0), rnd.uniform(7, 12), rnd.uniform(6, 9), rnd.uniform(5, 8), rnd.uniform(0, 3.14), rnd)
    # church
    box(c, 'church', (bx - 70, by + 90, 7), (10, 22, 14), M['WALL_EXT1'])
    box(c, 'church_tower', (bx - 70, by + 76, 14), (5, 5, 28), M['WALL_EXT1'])
    cyl(c, 'church_spire', (bx - 70, by + 76, 32), 3.6, 8, mat('ROOF_GREEN', '#3e6e5c', 0.5, 0.6), verts=8, r2=0.0)
    for i in range(380):
        a = rnd.uniform(0, 6.283); r = rnd.uniform(40, 700)
        px, py = bx + r * math.cos(a), by + r * math.sin(a)
        if abs(px - bx) < 25 and -60 < py - by < 30: continue
        d = r; z = max(0, (d - 90)) * 0.06
        pine(c, (px, py, z - 0.5), rnd.uniform(6, 16), rnd)
    return c

def build_clouds():
    """Volumetric cloud deck between 160 m and 260 m above the village (EEVEE volumes)."""
    c = coll('CLOUDS')
    m = bpy.data.materials.get('CLOUD')
    if not m:
        m = bpy.data.materials.new('CLOUD'); m.use_nodes = True; nt = m.node_tree
        nt.nodes.remove(nt.nodes['Principled BSDF'])
        out = nt.nodes['Material Output']; vol = nt.nodes.new('ShaderNodeVolumePrincipled')
        vol.inputs['Color'].default_value = (1, 0.97, 0.94, 1); vol.inputs['Anisotropy'].default_value = 0.4
        geo = nt.nodes.new('ShaderNodeNewGeometry'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.008
        nz.inputs['Detail'].default_value = 5; nz.inputs['Roughness'].default_value = 0.55
        ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.46; ramp.color_ramp.elements[1].position = 0.62
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 0.06
        nt.links.new(geo.outputs['Position'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], mul.inputs[0]); nt.links.new(mul.outputs[0], vol.inputs['Density'])
        nt.links.new(vol.outputs[0], out.inputs['Volume'])
    o = box(c, 'cloud_deck', tuple(EXT + Vector((0, -120, 210))), (900, 900, 90), m)
    return c

# ------------------------------------------------------------------ assembly
TABLE_SLOTS = [(-4.8, -1.2), (4.8, -1.2), (-4.8, -6.6), (4.8, -6.6), (-10.0, -3.9), (10.0, -3.9), (-10.0, -9.3), (10.0, -9.3)]

def table_positions(n):
    return TABLE_SLOTS[:max(1, min(n, len(TABLE_SLOTS)))]

def render_settings(w=1280, h=720, samples=32):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.fps = 24
    e = sc.eevee
    e.taa_render_samples = samples
    for attr, val in (('use_raytracing', True), ('use_shadows', True), ('volumetric_end', 1500.0), ('volumetric_tile_size', '8'),
                      ('use_volumetric_shadows', True), ('fast_gi_method', 'GLOBAL_ILLUMINATION'), ('use_fast_gi', True)):
        try: setattr(e, attr, val)
        except Exception: pass
    try:
        sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    sc.render.film_transparent = False

def world_interior(strength=0.15):
    w = bpy.data.worlds.get('W_INT') or bpy.data.worlds.new('W_INT'); w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.03, 0.025, 0.02, 1); w.node_tree.nodes['Background'].inputs[1].default_value = strength
    return w

def world_sky(sun_elev=8, sun_rot=210, strength=0.6):
    """Painterly winter-dusk gradient sky (deep blue zenith -> warm peach horizon); lighting comes from the SUN lamp."""
    w = bpy.data.worlds.get('W_SKY')
    if w: return w
    w = bpy.data.worlds.new('W_SKY'); w.use_nodes = True; nt = w.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); r = ramp.color_ramp
    r.elements[0].position = 0.0; r.elements[0].color = lin('#f7c896'); r.elements[1].position = 0.5; r.elements[1].color = lin('#27457c')
    e = r.elements.new(0.07); e.color = lin('#e8b3a4'); e2 = r.elements.new(0.2); e2.color = lin('#8ea6cc')
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    bg = nt.nodes['Background']; nt.links.new(ramp.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 1.1
    return w

def build_world(n_tables=4, people=True, exterior=True, seed=11):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)
    materials()
    if people: chars.library()
    hall = build_hall()
    podium(hall, (-1.6, 6.4, HALL['stage_h']))
    trophy(hall, (3.9, 10.0, HALL['stage_h'] + 1.05), 1.4, 'TROPHY_STAGE')
    box(hall, 'trophy_plinth', (3.9, 10.0, HALL['stage_h'] + 0.52), (0.6, 0.6, 1.04), M['plinth'], bevel=0.02)
    tables, people_by_table = [], []
    if people:
        for i, (x, y) in enumerate(table_positions(n_tables)):
            g, ppl = table_group(hall, i, (x, y, 0), seed * 100 + i * 7, n=5)
            tables.append(g); people_by_table.append(ppl)
        hosts = {k: chars.make_character(k, v, coll=hall) for k, v in HOSTS.items()}
        hosts['MAAZ'].location = (-1.6, 7.05, HALL['stage_h']); hosts['AFFAN'].location = (1.4, 7.0, HALL['stage_h'])
        for hname, h in hosts.items(): h.rotation_euler = (0, 0, 0)
    else:
        hosts = {}
    build_extras(hall)
    if exterior:
        build_exterior(); build_clouds()
    render_settings()
    bpy.context.scene.world = world_interior()
    return dict(hall=hall, tables=tables, people=people_by_table, hosts=hosts)

def camera(name, loc, target, lens=30):
    cam = bpy.data.objects.get(name)
    if not cam:
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name)); bpy.context.scene.collection.objects.link(cam)
    cam.location = loc; cam.data.lens = lens; cam.data.clip_end = 3000
    d = Vector(target) - Vector(loc); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam

# ------------------------------------------------------------------ extras: showcase row, demo pedestals, host desk, confetti
SHOWCASE_Y = -17.6
SHOWCASE_X = [-10.2, -7.8, -5.4, -3.0, 3.0, 5.4, 7.8, 10.2]

def build_extras(hall):
    c = coll('EXTRAS', hall)
    contents = [lambda cc, p: obj_coins(cc, p, 1.6), lambda cc, p: obj_vase(cc, p, 1.0), lambda cc, p: obj_pocketwatch(cc, p, 1.4, 'SHOW_WATCH'),
                lambda cc, p: obj_medal(cc, p, 1.3), None, lambda cc, p: obj_football(cc, p, 1.3, 'SHOW_BALL'), lambda cc, p: obj_boots(cc, p, 1.2, 'SHOW_BOOTS'),
                lambda cc, p: obj_shirt(cc, p, 0.75, 'SHOW_SHIRT', 0.0, '#7a1f2b', '#f2f2f2')]
    for i, (x, fn) in enumerate(zip(SHOWCASE_X, contents)):
        display_case(c, f'CASE_{i}', (x, SHOWCASE_Y, 0), fn, locked=(fn is None))
    for wx in (-8.0, 0.0, 8.0):
        gw = light(c, 'gallery_wash', 'AREA', (wx, -16.0, 6.5), 900, '#ffe2b8', size=4.0, rot=(R(55), 0, R(180))); gw.data.use_shadow = False
    obj_painting(c, (-1.2, -19.85 + 0.12, 3.2), 3.0, 'SHOW_PAINTING', R(180))
    text(c, 'gallery_sign', 'SCHATZKAMMER  ·  TREASURY', (7.5, -19.82, 3.6), 0.32, M['gold'], rot=(R(90), 0, R(180)), font=FONT_SERIF)
    # demo pedestal on stage (watch / shirt are toggled per shot)
    box(c, 'demo_plinth', (0.25, 8.2, HALL['stage_h'] + 0.5), (0.7, 0.7, 1.0), M['plinth'])
    box(c, 'demo_plinth_top', (0.25, 8.2, HALL['stage_h'] + 1.01), (0.78, 0.78, 0.03), M['gold'])
    w = obj_pocketwatch(c, (0.25, 8.2, HALL['stage_h'] + 1.02), 1.6, 'DEMO_WATCH')
    s = obj_shirt(c, (0.25, 8.2, HALL['stage_h'] + 1.02), 0.9, 'DEMO_SHIRT', 0.0, '#e9e1cf', '#1d4d2e')
    light(c, 'demo_spot', 'SPOT', (0.25, 6.4, HALL['stage_h'] + 4.2), 900, '#fff2dc', size=0.1, spot=R(26), rot=(R(-35), 0, 0))
    # host desk with laptop (stage right)
    # standing-height host desk (1.0 m). The assistant host works it from the stage side, facing the hall (lit by the front light);
    # the hinge is on the hall side, so the screen faces HIM and stays private.
    box(c, 'host_desk', (5.2, 6.4, HALL['stage_h'] + 0.5), (1.4, 0.7, 1.0), M['skinwood'])
    box(c, 'laptop_base', (5.2, 6.45, HALL['stage_h'] + 1.02), (0.34, 0.24, 0.015), M['black'])
    box(c, 'laptop_lid', (5.2, 6.32, HALL['stage_h'] + 1.13), (0.34, 0.015, 0.22), M['black'], rot=(R(12), 0, 0))
    plane(c, 'laptop_screen', (5.2, 6.33, HALL['stage_h'] + 1.13), 0.31, 0.19, mat('LAPTOP_SCR', '#8aa8ff', 0.3, emit='#6f8fe0', strength=2.0), rot=(R(-78), 0, 0))
    # held props (visibility keyed per shot)
    card = box(c, 'CARD', (0, 0, -5), (0.12, 0.003, 0.08), mat('CARD', '#fbf8ef', 0.6))
    th = trophy(c, (0, 0, -5), 1.0, 'TROPHY_HELD')
    # confetti emitter
    em = plane(c, 'CONFETTI_EMIT', (0, 7.5, HALL['h'] - 0.3), 14, 6, M['black'], rot=(R(180), 0, 0))
    em.hide_render = True
    pc = plane(coll('_PROTO', hall), 'confetto', (0, 0, -20), 0.035, 0.022, mat('CONFETTI', GOLD, 0.25, 1.0, emit='#ffcf6a', strength=0.6), rot=(0, 0, 0))
    pc2 = plane(coll('_PROTO', hall), 'confetto2', (0, 0, -20), 0.03, 0.03, mat('CONFETTI2', '#f4f0e6', 0.4, 0.3), rot=(0, 0, 0))
    bpy.data.collections['_PROTO'].hide_render = True
    ps = em.modifiers.new('confetti', 'PARTICLE_SYSTEM').particle_system
    st = ps.settings; st.count = 2500; st.frame_start = 100000; st.frame_end = 100060; st.lifetime = 260
    st.emit_from = 'FACE'; st.normal_factor = 0.4; st.render_type = 'COLLECTION'; st.instance_collection = bpy.data.collections['_PROTO']
    st.particle_size = 1.0; st.size_random = 0.5; st.use_rotations = True; st.rotation_mode = 'GLOB_X'; st.angular_velocity_mode = 'RAND'; st.angular_velocity_factor = 6
    st.effector_weights.gravity = 0.12; st.brownian_factor = 0.6; st.physics_type = 'NEWTON'
    em.show_instancer_for_render = False
    return c

def confetti_at(frame, dur=60, count=2500):
    em = bpy.data.objects['CONFETTI_EMIT']; st = em.particle_systems[0].settings
    st.count = count; st.frame_start = frame; st.frame_end = frame + dur

def show_only(names_visible, names_hidden):
    for n in names_hidden:
        for o in bpy.data.objects:
            if o.name == n or o.name.startswith(n + '_') or (o.parent and o.parent.name == n):
                o.hide_render = True
    for n in names_visible:
        for o in bpy.data.objects:
            if o.name == n or o.name.startswith(n + '_') or (o.parent and o.parent.name == n):
                o.hide_render = False
