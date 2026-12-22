"""Character factory for the auction-house film (Blender 4.5).
Quaternius Universal Base Characters (CC0) + Universal Animation Library 1/2 (CC0), same rig.
Clothes = a smoothed, slightly inflated shell of the body mesh with per-region materials."""
import bpy, os, math, random
import zlib as _zlib
def _h(x): return _zlib.crc32(str(x).encode())   # stable across processes (resumable renders stay identical)
from mathutils import Vector

ROOT = os.environ.get("CINEMA_CHARS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "chars"))   # Quaternius UBC + UAL downloads (CC0)
UBC = ROOT + r"\Universal_Base_Characters_Standard_\Universal Base Characters[Standard]"
GL = UBC + r"\Base Characters\Godot - UE"
HAIR = UBC + r"\Hairstyles\Origin at 0\glTF (Godot)"
UAL = [ROOT + r"\Universal_Animation_Library_Standard_\Universal Animation Library[Standard]\Unreal-Godot\UAL1_Standard.glb",
       ROOT + r"\Universal_Animation_Library_2_Standard_\Universal Animation Library 2[Standard]\Unreal-Godot\UAL2_Standard.glb"]

def _fix_missing():
    import shutil
    for d in (GL, HAIR):
        for f in os.listdir(d):
            if f.endswith('.png') and not f.endswith('_png.png'):
                t = os.path.join(d, f[:-4] + '_png.png')
                if not os.path.exists(t):
                    try: shutil.copy(os.path.join(d, f), t)
                    except Exception: pass
    src = UBC + r"\Base Characters\Textures"
    for f in os.listdir(src):
        if f.endswith('.png') and not os.path.exists(os.path.join(GL, f)):
            try: shutil.copy(os.path.join(src, f), os.path.join(GL, f))
            except Exception: pass

_LIB = {}
def library():
    """Import the base bodies + all animations once into hidden library objects."""
    if _LIB: return _LIB
    lc = bpy.data.collections.get('_LIB')
    if lc is not None and lc.get('ready'):
        import json as _j
        _LIB['Male'] = [o for o in lc.objects if o.get('lib_sex') == 'Male']
        _LIB['Female'] = [o for o in lc.objects if o.get('lib_sex') == 'Female']
        _LIB['actions'] = {n: bpy.data.actions[n] for n in _j.loads(lc['actions']) if n in bpy.data.actions}
        hairs = {}
        for o in lc.objects:
            if o.get('hair_key'): hairs.setdefault(o['hair_key'], []).append(o)
        _LIB['hair'] = hairs
        return _LIB
    _fix_missing()
    coll = bpy.data.collections.new('_LIB'); bpy.context.scene.collection.children.link(coll)
    def imp(path):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=path)
        new = [o for o in bpy.data.objects if o not in before]
        for o in new:
            for c in list(o.users_collection): c.objects.unlink(o)
            coll.objects.link(o)
        return new
    for sex in ('Male', 'Female'):
        objs = imp(GL + rf"\Superhero_{sex}_FullBody.gltf")
        for o in objs: o['lib_sex'] = sex
        _LIB[sex] = objs
    acts_before = set(bpy.data.actions)
    for f in UAL:
        imp(f)
    _LIB['actions'] = {a.name: a for a in bpy.data.actions if a not in acts_before}
    for a in _LIB['actions'].values(): a.use_fake_user = True
    hairs = {}
    for f in os.listdir(HAIR):
        if f.endswith('.gltf'):
            hairs[f[:-5]] = imp(os.path.join(HAIR, f))
            for o in hairs[f[:-5]]: o['hair_key'] = f[:-5]
    _LIB['hair'] = hairs
    import json as _j
    coll['actions'] = _j.dumps(list(_LIB['actions'].keys())); coll['ready'] = 1
    coll.hide_render = True; coll.hide_viewport = True
    return _LIB

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1,)

def fabric(name, color, rough=0.8, sheen=0.3, pattern=None):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    col = lin(color) if isinstance(color, str) else color
    b.inputs['Base Color'].default_value = col
    b.inputs['Roughness'].default_value = rough
    try:
        b.inputs['Sheen Weight'].default_value = sheen
    except Exception: pass
    # subtle woven variation
    tex = nt.nodes.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = 260
    mix = nt.nodes.new('ShaderNodeMixRGB'); mix.blend_type = 'MULTIPLY'; mix.inputs['Fac'].default_value = 0.12
    mix.inputs['Color1'].default_value = col
    nt.links.new(tex.outputs['Fac'], mix.inputs['Color2']); nt.links.new(mix.outputs['Color'], b.inputs['Base Color'])
    if pattern == 'stripe':
        w = nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 18
        mix2 = nt.nodes.new('ShaderNodeMixRGB'); mix2.inputs['Fac'].default_value = 0.25
        nt.links.new(mix.outputs['Color'], mix2.inputs['Color1']); mix2.inputs['Color2'].default_value = (1, 1, 1, 1)
        ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.85
        nt.links.new(w.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], mix2.inputs['Fac'])
        nt.links.new(mix2.outputs['Color'], b.inputs['Base Color'])
    return m

HAND_BONES = ('hand_', 'index', 'middle', 'pinky', 'ring', 'thumb')
SHOE_BONES = ('foot_', 'ball_')
LEG_BONES = ('thigh', 'calf')

def _dominant(obj, poly, names):
    me = obj.data; score = {}
    for vi in poly.vertices:
        for g in me.vertices[vi].groups:
            n = names.get(g.group, '')
            score[n] = score.get(n, 0) + g.weight
    return max(score, key=score.get) if score else ''

def _region(obj, poly, names, collar_z, belt_z, style, sex):
    best = _dominant(obj, poly, names)
    c = poly.center
    if best == 'Head' or best.startswith(HAND_BONES): return 'skin'
    if best.startswith('neck') and c.z > collar_z: return 'skin'
    if best.startswith(SHOE_BONES): return 'shoe'
    if best.startswith(LEG_BONES): return 'pants'
    if best.startswith('pelvis') or best.startswith('root'):
        return 'pants' if c.z < belt_z else 'top'
    if style == 'suit' and c.y < -0.06 and c.z > belt_z + 0.30:
        # narrow V-neck of the suit jacket showing shirt (and tie)
        if abs(c.x) < min(0.075, max(0.0, (c.z - (belt_z + 0.30)) * 0.30)): return 'shirt'
    return 'top'

def make_character(name, spec, coll=None, loc=(0, 0, 0), rot_z=0.0):
    """spec: sex M/F, skin light/dark, hair name or None, beard bool,
    top/pants/shoe/shirt colours, style suit|sweater|shirt|jacket|tracksuit, tie colour or None, scale."""
    L = library()
    sex = 'Female' if spec.get('sex') == 'F' else 'Male'
    src = L[sex]
    coll = coll or bpy.context.scene.collection
    srcarm = [o for o in src if o.type == 'ARMATURE'][0]
    arm = srcarm.copy(); arm.data = srcarm.data.copy(); arm.name = name; coll.objects.link(arm)
    arm.location = loc
    arm.rotation_mode = 'XYZ'   # v12: glTF imports use QUATERNION – euler headings/seat rotations were silently ignored in v11
    arm.rotation_euler = (0, 0, rot_z)
    arm.scale = (spec.get('scale', 1.0),) * 3
    body = None
    for o in src:
        if o.type != 'MESH' or o.name.startswith('Icosphere'): continue
        c = o.copy(); c.data = o.data.copy(); c.name = f"{name}_{o.name}"; coll.objects.link(c)
        c.parent = arm; c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
        for md in c.modifiers:
            if md.type == 'ARMATURE': md.object = arm
        if o.name.lower().startswith('superhero'): body = c
    # skin tone
    sk = 'Dark' if spec.get('skin') == 'dark' else ('Ligh' if sex == 'Male' else 'Light')
    mname = f"SKIN_{sex}_{sk}_{spec.get('tint','n')}"
    m = bpy.data.materials.get(mname)
    if not m:
        m = body.material_slots[0].material.copy(); m.name = mname
        for n in m.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image and 'BaseColor' in n.image.name or (n.type == 'TEX_IMAGE' and n.image and ('Dark' in n.image.name or 'Ligh' in n.image.name)):
                fn = f"T_Superhero_{sex}_{sk}" + ('_BaseColor' if sex == 'Female' else '') + '.png'
                p = os.path.join(GL, fn)
                if os.path.exists(p): n.image = bpy.data.images.load(p, check_existing=True)
    body.material_slots[0].material = m
    # clothes painted onto the body mesh itself (no shell => no poke-through), with local smoothing + inflation
    cl = body
    style = spec.get('style', 'sweater')
    mats = {'top': fabric(f"F_top_{spec.get('top')}_{style}", spec.get('top', '#334455'), 0.75, 0.4, 'stripe' if style == 'tracksuit' else None),
            'shirt': fabric(f"F_shirt_{spec.get('shirt','#f2f2f2')}", spec.get('shirt', '#f2f2f2'), 0.55, 0.2),
            'pants': fabric(f"F_pants_{spec.get('pants')}", spec.get('pants', '#1d1f26'), 0.7, 0.3),
            'shoe': fabric(f"F_shoe_{spec.get('shoe')}", spec.get('shoe', '#15110e'), 0.3, 0.0),
            'tie': fabric(f"F_tie_{spec.get('tie')}", spec.get('tie') or '#7a1f2b', 0.4, 0.1)}
    if style in ('sweater', 'tracksuit', 'shirt'): mats['shirt'] = mats['top']
    order = ['skin', 'top', 'shirt', 'pants', 'shoe', 'tie']
    skinmat = cl.data.materials[0]
    cl.data.materials.clear()
    cl.data.materials.append(skinmat)
    for k in order[1:]: cl.data.materials.append(mats[k])
    import bmesh
    names = {g.index: g.name for g in cl.vertex_groups}
    bones = arm.data.bones
    collar_z = bones['neck_01'].head_local.z + 0.025
    belt_z = bones['pelvis'].head_local.z + 0.07
    regs = [_region(cl, p, names, collar_z, belt_z, style, sex) for p in cl.data.polygons]
    if spec.get('tie') and style in ('suit', 'jacket'):
        for i, p in enumerate(cl.data.polygons):
            c = p.center
            if regs[i] == 'shirt' and abs(c.x) < 0.022 and c.z < collar_z - 0.03: regs[i] = 'tie'
    loose = cl.vertex_groups.new(name='loose')
    looseness = {'top': 1.0, 'shirt': 0.8, 'tie': 0.9, 'pants': 0.8, 'shoe': 1.6}
    vw = {}
    for p, r in zip(cl.data.polygons, regs):
        if r == 'skin': continue
        for vi in p.vertices: vw[vi] = max(vw.get(vi, 0), looseness[r] / 1.6)
    for vi, w in vw.items(): loose.add([vi], w, 'REPLACE')
    for p, r in zip(cl.data.polygons, regs):
        p.material_index = order.index(r)
    sm = cl.modifiers.new('soft', 'SMOOTH'); sm.factor = 1.0; sm.iterations = 10; sm.vertex_group = 'loose'
    dp = cl.modifiers.new('inflate', 'DISPLACE'); dp.strength = 0.045 if style in ('suit', 'jacket') else 0.036
    dp.direction = 'NORMAL'; dp.mid_level = 0; dp.vertex_group = 'loose'
    # fix the eye material (imported eyes render pale/glowing)
    for o in arm.children:
        if 'Eyebrows' in o.name and o.material_slots:
            bm_ = o.material_slots[0].material.copy(); bb = bm_.node_tree.nodes.get('Principled BSDF')
            if bb:
                for l in list(bm_.node_tree.links):
                    if l.to_socket == bb.inputs['Base Color']: bm_.node_tree.links.remove(l)
                bb.inputs['Base Color'].default_value = lin(spec.get('hair_color', '#2a1c12'))
            o.material_slots[0].material = bm_
        if o.name.endswith('Eyes') or '_Eyes' in o.name:
            em = bpy.data.materials.get('EYES') or bpy.data.materials.new('EYES')
            em.use_nodes = True; eb = em.node_tree.nodes['Principled BSDF']
            eb.inputs['Base Color'].default_value = lin(spec.get('eye', '#3b2616')); eb.inputs['Roughness'].default_value = 0.15
            o.data.materials.clear(); o.data.materials.append(em)
    # hide body under clothes (avoid poke-through): mask by deleting body faces fully covered? keep, inflate handles it
    # hair
    for hn in [spec.get('hair'), 'Hair_Beard' if spec.get('beard') else None, 'Eyebrows_Female' if sex == 'Female' else None]:
        if not hn or hn not in L['hair']: continue
        for ho in L['hair'][hn]:
            if ho.type != 'MESH': continue
            h = ho.copy(); h.data = ho.data.copy(); h.name = f"{name}_{hn}"; coll.objects.link(h)
            hc = spec.get('hair_color')
            if hc:
                hm = h.material_slots[0].material.copy() if h.material_slots and h.material_slots[0].material else None
                if hm:
                    b = hm.node_tree.nodes.get('Principled BSDF')
                    mul = hm.node_tree.nodes.new('ShaderNodeMixRGB'); mul.blend_type = 'MULTIPLY'; mul.inputs['Fac'].default_value = 1
                    mul.inputs['Color2'].default_value = lin(hc)
                    lk = [l for l in hm.node_tree.links if l.to_socket == b.inputs['Base Color']]
                    if lk:
                        hm.node_tree.links.new(lk[0].from_socket, mul.inputs['Color1'])
                    hm.node_tree.links.new(mul.outputs['Color'], b.inputs['Base Color'])
                    h.material_slots[0].material = hm
            # parent to Head bone at rest (hair is authored at origin in rest pose)
            h.parent = arm; h.parent_type = 'BONE'; h.parent_bone = 'Head'
            bone = arm.data.bones['Head']
            h.matrix_parent_inverse = (bone.matrix_local @ __import__('mathutils').Matrix.Translation((0, bone.length, 0))).inverted()
    arm['spec'] = str(spec)
    return arm

def act(name):
    return library()['actions'][name]

def play(arm, clips):
    """clips: list of (action_name, start, end|None, opts). Each clip on its own NLA track (higher overrides lower),
    blended in over opts['blend'] frames, so consecutive clips cross-fade naturally."""
    ad = arm.animation_data or arm.animation_data_create()
    for i, c in enumerate(clips):
        an, s = c[0], c[1]
        e = c[2] if len(c) > 2 else None
        o = c[3] if len(c) > 3 else {}
        a = act(an) if isinstance(an, str) else an
        tr = ad.nla_tracks.new(); tr.name = f"c{i}_{an if isinstance(an,str) else a.name}"
        st = tr.strips.new(tr.name, int(s), a)
        fr = a.frame_range
        st.action_frame_start, st.action_frame_end = fr[0], fr[1]
        st.scale = o.get('speed', 1.0)
        if e is not None:
            ln = max(1.0, (fr[1] - fr[0]) * st.scale)
            st.repeat = max(0.05, (e - s) / ln)
        st.blend_in = 0 if i == 0 else min(o.get('blend', 8), (st.frame_end - st.frame_start) / 2 - 0.5)
        st.extrapolation = 'HOLD' if i == 0 else 'HOLD_FORWARD'
    return ad

# ------------------------------------------------------------------ IK gesture layer (on top of the NLA body animation)
from mathutils import Vector as _V
def add_ik(arm):
    """Creates IK_L / IK_R (+ poles) as children of the armature; IK influence is keyed per gesture (0 = clip only)."""
    if arm.get('ik'): return
    sc_coll = arm.users_collection[0]
    bones = arm.data.bones
    for side in ('l', 'r'):
        sh = bones[f'upperarm_{side}'].head_local
        e = bpy.data.objects.new(f'{arm.name}_IK_{side.upper()}', None); e.empty_display_size = 0.05; sc_coll.objects.link(e)
        e.parent = arm; e.location = sh + _V((0, -0.3, -0.4))
        p = bpy.data.objects.new(f'{arm.name}_POLE_{side.upper()}', None); p.empty_display_size = 0.05; sc_coll.objects.link(p)
        p.parent = arm; p.location = sh + _V((0.45 * (1 if sh.x > 0 else -1), 0.35, -0.35))
        pb = arm.pose.bones[f'lowerarm_{side}']
        c = pb.constraints.new('IK'); c.name = 'GEST_IK'; c.target = e; c.chain_count = 2; c.influence = 0.0
        c.pole_target = p; c.pole_angle = math.radians(-90); c.use_tail = True
        hb = arm.pose.bones[f'hand_{side}']
        cr = hb.constraints.new('COPY_ROTATION'); cr.name = 'GEST_ROT'; cr.target = e; cr.influence = 0.0
        cr.mix_mode = 'AFTER'; cr.target_space = 'LOCAL'; cr.owner_space = 'LOCAL'   # extra wrist roll on top of the arm chain
    look = bpy.data.objects.new(f'{arm.name}_LOOK', None); sc_coll.objects.link(look); look.parent = arm
    look.location = bones['Head'].head_local + _V((0, -2.0, 0))
    hc = arm.pose.bones['Head'].constraints.new('DAMPED_TRACK'); hc.name = 'GEST_LOOK'; hc.target = look; hc.influence = 0.0
    m3 = bones['Head'].matrix_local.to_3x3(); fwd = _V((0, -1, 0)); best = None
    for i, ax in enumerate('XYZ'):
        d = m3.col[i].dot(fwd)
        if best is None or abs(d) > abs(best[0]): best = (d, ax)
    hc.track_axis = ('TRACK_' if best[0] > 0 else 'TRACK_NEGATIVE_') + best[1]
    arm['ik'] = 1

def shoulder(arm, side):
    return arm.data.bones[f'upperarm_{side}'].head_local.copy()

def side_sign(arm, side):
    return 1 if shoulder(arm, side).x > 0 else -1

def key_ik(arm, side, frame, offset, influence=1.0, rot=None, interp='BEZIER', roll=None):
    """offset: (out, forward, up) relative to the shoulder in the character's own frame (out = away from body).
    roll: wrist roll in degrees around the forearm (palms in/up/forward); None = keep the clip's wrist."""
    add_ik(arm)
    e = bpy.data.objects[f'{arm.name}_IK_{side.upper()}']
    s = side_sign(arm, side)
    o = _V((offset[0] * s, -offset[1], offset[2]))
    e.location = shoulder(arm, side) + o
    e.keyframe_insert('location', frame=frame)
    if rot is not None:
        e.rotation_euler = rot; e.keyframe_insert('rotation_euler', frame=frame)
    c = arm.pose.bones[f'lowerarm_{side}'].constraints['GEST_IK']; c.influence = influence
    arm.keyframe_insert(f'pose.bones["lowerarm_{side}"].constraints["GEST_IK"].influence', frame=frame)
    cr = arm.pose.bones[f'hand_{side}'].constraints['GEST_ROT']
    if roll is not None or influence == 0.0:
        r = 0.0 if roll is None else math.radians(roll) * s
        e.rotation_euler = (0, r, 0); e.keyframe_insert('rotation_euler', frame=frame)
        cr.influence = 0.0 if roll is None else influence
        arm.keyframe_insert(f'pose.bones["hand_{side}"].constraints["GEST_ROT"].influence', frame=frame)

def key_look(arm, frame, world_target=None, influence=0.0):
    add_ik(arm)
    lk = bpy.data.objects[f'{arm.name}_LOOK']
    if world_target is not None:
        lk.location = arm.matrix_world.inverted() @ _V(world_target); lk.keyframe_insert('location', frame=frame)
    c = arm.pose.bones['Head'].constraints['GEST_LOOK']; c.influence = influence
    arm.keyframe_insert('pose.bones["Head"].constraints["GEST_LOOK"].influence', frame=frame)

REST = (0.05, 0.25, -0.45)
CLAP_ROLL = 80     # wrist roll that turns the palms towards each other (verified in the gesture look test)
def g_off(arm, f, sides=('l', 'r'), blend=6):
    for s in sides: key_ik(arm, s, f, REST, 0.0)

def g_paddle(arm, f0, hold=24, blend=8, seated=True):
    """Captain lifts the bidding paddle (held by the handle in the right hand), shows it to the auctioneer, lowers it."""
    key_ik(arm, 'r', f0 - blend, (0.12, 0.38, -0.30), 0.0)
    key_ik(arm, 'r', f0, (0.12, 0.40, -0.26), 1.0, roll=0)
    key_ik(arm, 'r', f0 + 8, (0.16, 0.30, 0.38), 1.0, roll=0)          # up, slightly forward of the head
    key_ik(arm, 'r', f0 + 8 + hold, (0.17, 0.30, 0.40), 1.0, roll=0)
    key_ik(arm, 'r', f0 + 18 + hold, (0.12, 0.40, -0.26), 1.0, roll=0)
    key_ik(arm, 'r', f0 + 18 + hold + blend, (0.12, 0.38, -0.30), 0.0)

def g_clap(arm, f0, f1, period=8, height=0.0, seed=0):
    """Applause: hands meet in front of the chest, palms facing; amplitude + tempo vary per person."""
    if f1 <= f0 + 6: return
    import random as _r
    r = _r.Random(_h(arm.name) + seed)
    amp = r.uniform(0.09, 0.15); period = max(6, period + r.choice((-1, 0, 0, 1)))
    hz = -0.10 + height + r.uniform(-0.03, 0.03); fw = 0.36 + r.uniform(-0.03, 0.03)
    for s in ('l', 'r'): key_ik(arm, s, f0 - 8, (0.12, 0.30, -0.30 + height), 0.0)
    f = f0; k = 0
    while f <= f1:
        gap = 0.0 if k % 2 == 0 else amp
        for s in ('l', 'r'): key_ik(arm, s, f, (-0.165 + gap, fw, hz + (0.01 if k % 2 else 0)), 1.0, roll=CLAP_ROLL)
        f += period // 2; k += 1
    for s in ('l', 'r'): key_ik(arm, s, f1 + 10, (0.12, 0.30, -0.30 + height), 0.0)

def g_cheer(arm, f0, f1, blend=6, style=None, seed=0):
    """Celebration with variety: 'both' fists up, 'one' arm pump, 'clap' applause."""
    if f1 <= f0 + 6: return
    import random as _r
    r = _r.Random(_h(arm.name) * 7 + seed)
    style = style or r.choice(('both', 'one', 'both', 'clap'))
    if style == 'clap': return g_clap(arm, f0, f1, period=7, height=0.1, seed=seed)
    sides = ('l', 'r') if style == 'both' else (r.choice(('l', 'r')),)
    for s in sides:
        key_ik(arm, s, f0 - blend, (0.2, 0.25, -0.3), 0.0)
        key_ik(arm, s, f0 + 5, (0.22, 0.18, 0.55), 1.0, roll=0)
        mid = f0 + 5; ph = r.randint(0, 4)
        while mid + 12 < f1:
            key_ik(arm, s, mid + 6 + ph, (0.26, 0.2, 0.42), 1.0, roll=0); key_ik(arm, s, mid + 12 + ph, (0.22, 0.17, 0.58), 1.0, roll=0); mid += 12
        key_ik(arm, s, f1, (0.22, 0.18, 0.55), 1.0, roll=0)
        key_ik(arm, s, f1 + blend + 4, (0.2, 0.25, -0.3), 0.0)

def g_write(arm, f0, f1, side='r'):
    """Writing on a card lying on the table: small pen strokes, other hand steadies the card."""
    if f1 <= f0 + 6: return
    key_ik(arm, side, f0 - 8, (0.05, 0.36, -0.32), 0.0)
    f = f0; k = 0
    while f <= f1:
        key_ik(arm, side, f, (-0.04 + 0.035 * (k % 3), 0.47 + 0.01 * (k % 2), -0.40 + 0.012 * (k % 2)), 1.0, roll=-20); f += 5; k += 1
    key_ik(arm, side, f1 + 8, (0.05, 0.36, -0.32), 0.0)
    o = 'l' if side == 'r' else 'r'
    key_ik(arm, o, f0 - 8, (0.05, 0.36, -0.32), 0.0); key_ik(arm, o, f0, (-0.02, 0.45, -0.42), 1.0); key_ik(arm, o, f1, (-0.02, 0.45, -0.42), 1.0); key_ik(arm, o, f1 + 8, (0.05, 0.36, -0.32), 0.0)

def g_type(arm, f0, f1, fwd=0.42, down=-0.37):
    """Typing on a laptop keyboard: both hands palm-down, small alternating finger taps."""
    if f1 <= f0 + 6: return
    import random as _r
    r = _r.Random(_h(arm.name) + f0)
    for s in ('l', 'r'):
        key_ik(arm, s, f0 - 10, (0.1, 0.3, -0.35), 0.0)
        f = f0 + (0 if s == 'r' else 3); k = 0
        while f <= f1:
            key_ik(arm, s, f, (-0.05 + r.uniform(-0.02, 0.02), fwd + r.uniform(-0.015, 0.02), down + (0.012 if k % 2 else 0.0)), 1.0, roll=-15)
            f += r.randint(4, 7); k += 1
        key_ik(arm, s, f1 + 10, (0.1, 0.3, -0.35), 0.0)

def g_hammer(arm, f_hit, n=1, gap=14):
    """Strike the gavel; head meets the sound block exactly at f_hit (+ gap for repeats)."""
    key_ik(arm, 'r', f_hit - 22, (0.15, 0.3, -0.3), 0.0)
    for i in range(n):
        h = f_hit + i * gap
        key_ik(arm, 'r', h - 10, (0.08, 0.42, 0.20), 1.0, roll=0)
        key_ik(arm, 'r', h, (0.07, 0.47, -0.24), 1.0, interp='LINEAR', roll=0)
        key_ik(arm, 'r', h + 4, (0.08, 0.46, -0.18), 1.0, roll=0)
    key_ik(arm, 'r', f_hit + (n - 1) * gap + 16, (0.15, 0.3, -0.3), 0.0)

def g_trophy(arm, f0, f1):
    """Both hands on the cup handles, lift it high above the head."""
    if f1 <= f0 + 6: return
    for s in ('l', 'r'):
        key_ik(arm, s, f0 - 8, (0.0, 0.35, -0.2), 0.0)
        key_ik(arm, s, f0, (-0.07, 0.38, -0.02), 1.0, roll=CLAP_ROLL)
        key_ik(arm, s, f0 + 16, (-0.06, 0.14, 0.60), 1.0, roll=CLAP_ROLL)
        m = f0 + 16
        while m + 16 < f1:
            key_ik(arm, s, m + 8, (-0.06, 0.15, 0.55), 1.0, roll=CLAP_ROLL); key_ik(arm, s, m + 16, (-0.06, 0.14, 0.62), 1.0, roll=CLAP_ROLL); m += 16
        key_ik(arm, s, f1, (-0.06, 0.14, 0.62), 1.0, roll=CLAP_ROLL)

def g_hold_front(arm, f0, f1, side='r', offset=(-0.04, 0.42, -0.12)):
    """Hold something in front of the body (card, trophy before the lift)."""
    key_ik(arm, side, f0 - 8, (0.1, 0.3, -0.35), 0.0)
    key_ik(arm, side, f0, offset, 1.0, roll=CLAP_ROLL); key_ik(arm, side, f1, offset, 1.0, roll=CLAP_ROLL)

def g_reach(arm, f0, f1, offset=(-0.05, 0.55, -0.15), side='r', roll=CLAP_ROLL):
    """Hand forward (handshake, handing over a card)."""
    key_ik(arm, side, f0 - 8, (0.1, 0.3, -0.35), 0.0)
    key_ik(arm, side, f0, offset, 1.0, roll=roll)
    key_ik(arm, side, f1, offset, 1.0, roll=roll)
    key_ik(arm, side, f1 + 8, (0.1, 0.3, -0.35), 0.0)

def g_handshake(arm, f0, f1, side='r'):
    if f1 <= f0 + 6: return
    key_ik(arm, side, f0 - 8, (0.1, 0.3, -0.35), 0.0)
    f = f0; k = 0
    while f <= f1:
        key_ik(arm, side, f, (-0.04, 0.52, -0.16 + (0.04 if k % 2 else 0)), 1.0, roll=CLAP_ROLL); f += 6; k += 1
    key_ik(arm, side, f1 + 8, (0.1, 0.3, -0.35), 0.0)

def g_highfive(arm, f, side='r'):
    key_ik(arm, side, f - 10, (0.15, 0.3, -0.3), 0.0)
    key_ik(arm, side, f - 3, (0.05, 0.35, 0.45), 1.0, roll=0); key_ik(arm, side, f + 2, (0.0, 0.38, 0.42), 1.0, roll=0)
    key_ik(arm, side, f + 14, (0.15, 0.3, -0.3), 0.0)

def g_present(arm, f0, f1, side='l'):
    """Open-palm presenting gesture towards the screen/side (palm up), with a little drift."""
    if f1 <= f0 + 6: return
    key_ik(arm, side, f0 - 10, (0.1, 0.3, -0.35), 0.0)
    key_ik(arm, side, f0, (0.40, 0.30, -0.02), 1.0, roll=0)
    key_ik(arm, side, (f0 + f1) // 2, (0.44, 0.27, 0.04), 1.0, roll=0)
    key_ik(arm, side, f1, (0.40, 0.30, 0.0), 1.0, roll=0)
    key_ik(arm, side, f1 + 10, (0.1, 0.3, -0.35), 0.0)

def g_explain(arm, f0, f1, seed=0):
    """Talking hands: small two-handed beats in front of the body, varied (for the speaking host)."""
    if f1 <= f0 + 6: return
    import random as _r
    r = _r.Random(_h(arm.name) + seed)
    for s in ('l', 'r'): key_ik(arm, s, f0 - 10, (0.1, 0.3, -0.38), 0.0)
    f = f0
    while f < f1 - 20:
        d = r.randint(18, 34)
        for s in ('l', 'r'):
            key_ik(arm, s, f, (r.uniform(-0.02, 0.10), r.uniform(0.30, 0.40), r.uniform(-0.24, -0.10)), r.uniform(0.6, 0.9), roll=r.uniform(-40, -10))
        f += d
    for s in ('l', 'r'): key_ik(arm, s, f1, (0.1, 0.3, -0.38), 0.0)

def g_facepalm(arm, f0, f1):
    key_ik(arm, 'l', f0 - 8, (0.1, 0.3, -0.3), 0.0)
    key_ik(arm, 'l', f0, (-0.12, 0.2, 0.22), 1.0, roll=CLAP_ROLL); key_ik(arm, 'l', f1, (-0.12, 0.2, 0.24), 1.0, roll=CLAP_ROLL)
    key_ik(arm, 'l', f1 + 8, (0.1, 0.3, -0.3), 0.0)

def glances(arm, f0, f1, targets, seed=0, base_infl=0.55):
    """Natural head life: looks between world targets [(x,y,z)], with small holds; never frozen."""
    import random as _r
    r = _r.Random(_h(arm.name) + seed)
    f = f0 - r.randint(0, 30)
    key_look(arm, max(1, f0 - 1), r.choice(targets), base_infl)
    while f < f1:
        t = r.choice(targets)
        jitter = (r.uniform(-0.25, 0.25), r.uniform(-0.25, 0.25), r.uniform(-0.15, 0.2))
        key_look(arm, max(1, f), (t[0] + jitter[0], t[1] + jitter[1], t[2] + jitter[2]), base_infl + r.uniform(-0.1, 0.15))
        f += r.randint(40, 110)

def hold_upright(obj, arm, bone='hand_r', head_tail=0.85, offset=(0, 0, -0.03)):
    """Prop follows the hand position but stays upright and turned like the character (paddles, cups):
    no reversed or upside-down props whatever the wrist does."""
    obj.parent = None; obj.location = offset; obj.rotation_euler = (0, 0, 0)
    c1 = obj.constraints.new('COPY_LOCATION'); c1.target = arm; c1.subtarget = bone; c1.head_tail = head_tail; c1.use_offset = True
    c2 = obj.constraints.new('COPY_ROTATION'); c2.target = arm; c2.use_x = False; c2.use_y = False
    return obj

def attach(obj, arm, bone, offset=(0, 0, 0), rot=(0, 0, 0)):
    """Parent a prop to a bone (bone-tail space): moves and turns with the hand."""
    obj.parent = arm; obj.parent_type = 'BONE'; obj.parent_bone = bone
    obj.matrix_parent_inverse = Matrix_identity()
    obj.location = offset; obj.rotation_euler = rot
    return obj

def Matrix_identity():
    from mathutils import Matrix
    return Matrix.Identity(4)

_WALK = {}
def walk_speed(clip='Walk_Loop'):
    """Ground speed (m/s) that matches the stride of an in-place walk cycle – measured once from the foot bones,
    so the feet don't slide."""
    if clip in _WALK: return _WALK[clip]
    a = act(clip); src = [o for o in library()['Male'] if o.type == 'ARMATURE'][0]
    tmp = src.copy(); bpy.context.scene.collection.objects.link(tmp)
    ad = tmp.animation_data_create(); ad.action = a
    if hasattr(ad, 'action_slot') and getattr(a, 'slots', None): ad.action_slot = a.slots[0]   # Blender 4.4+ slotted actions
    f0, f1 = int(a.frame_range[0]), int(a.frame_range[1])
    ys = []
    for f in range(f0, f1 + 1):
        bpy.context.scene.frame_set(f)
        ev = tmp.evaluated_get(bpy.context.evaluated_depsgraph_get())
        ys.append(ev.pose.bones['foot_l'].head.y)
    bpy.data.objects.remove(tmp, do_unlink=True)
    stride = max(ys) - min(ys)
    v = 2 * stride / ((f1 - f0) / 24.0) if f1 > f0 else 1.2
    v = min(1.6, max(0.8, v * 0.97))
    _WALK[clip] = v
    print('WALK_SPEED', clip, round(stride, 3), round(v, 3))
    return v

def _unwrap(prev, ang):
    while ang - prev > math.pi: ang -= 2 * math.pi
    while ang - prev < -math.pi: ang += 2 * math.pi
    return ang

def walk_path(arm, points, f0, speed=None, clip='Walk_Loop', turn_frames=8, z=None):
    """Key the armature along points [(x,y)] (or (x,y,z)), facing the direction of travel. Turns are spread over
    `turn_frames` around each corner (no instant spins), speed defaults to the clip's stride speed. Returns arrival."""
    speed = speed or walk_speed(clip)
    pts = [_V((p[0], p[1], p[2] if len(p) > 2 else (arm.location.z if z is None else z))) for p in points]
    f = f0; head = None
    arm.location = pts[0]; arm.keyframe_insert('location', frame=f)
    times = [f]
    for a, b in zip(pts, pts[1:]):
        f += max(1, int(round((b - a).xy.length / speed * 24))); times.append(f)
        arm.location = b; arm.keyframe_insert('location', frame=f)
    heads = []
    for a, b in zip(pts, pts[1:]):
        h = math.atan2(b.x - a.x, -(b.y - a.y)); heads.append(h if not heads else _unwrap(heads[-1], h))
    arm.rotation_euler = (0, 0, heads[0]); arm.keyframe_insert('rotation_euler', frame=times[0])
    for i in range(1, len(heads)):
        t = times[i]; half = min(turn_frames, (times[i] - times[i - 1]) // 2, (times[i + 1] - times[i]) // 2)
        arm.rotation_euler = (0, 0, heads[i - 1]); arm.keyframe_insert('rotation_euler', frame=t - half)
        arm.rotation_euler = (0, 0, heads[i]); arm.keyframe_insert('rotation_euler', frame=t + half)
    arm.rotation_euler = (0, 0, heads[-1]); arm.keyframe_insert('rotation_euler', frame=times[-1])
    arm['last_heading'] = heads[-1]
    if arm.animation_data and arm.animation_data.action:
        for fc in arm.animation_data.action.fcurves:
            if fc.data_path == 'location':
                for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    return f

def turn_to(arm, f0, heading, frames=10):
    """Turn on the spot from the current heading to `heading` (shortest way) between f0 and f0+frames."""
    cur = arm.get('last_heading', arm.rotation_euler.z)
    h = _unwrap(cur, heading)
    arm.rotation_euler = (0, 0, cur); arm.keyframe_insert('rotation_euler', frame=f0)
    arm.rotation_euler = (0, 0, h); arm.keyframe_insert('rotation_euler', frame=f0 + frames)
    arm['last_heading'] = h
    return f0 + frames

def heading_to(src, dst):
    """Heading (rot z) that makes a character at src face dst (characters face -Y at rotation 0)."""
    return math.atan2(dst[0] - src[0], -(dst[1] - src[1]))
