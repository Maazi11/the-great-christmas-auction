"""Shot modules for the intro + outro film.
Each shot function sets up camera, animation and visibility on a fresh copy of base_N{n}.blend and returns its
frame count. Length comes from LEN (filled by render_shot.py from the film plans, so every clip is at least as
long as the longest use in the player – no looping, no frozen last frame).
All dynamic content (names, colours, numbers) is drawn by the game on ANCHOR_SCREEN / ANCHOR_BANNER_i; those
planes are rendered as holdouts so people in front of them stay in front of the live graphics.

Conventions: characters face -Y at rotation 0 (rotation mode XYZ – see chars.make_character); the stage is at +Y,
the entrance at -Y. heading_to(a, b) gives the rotation that makes a character at a face b."""
import bpy, math, random
import zlib as _zlib
def _h(x): return _zlib.crc32(str(x).encode())   # stable across processes (resumable renders stay identical)
from mathutils import Vector
import chars, world
from render_lib import cam_keys, camera
R = math.radians
SH = world.HALL['stage_h']
LEN = {}                       # shot name -> frames (set by render_shot.py)
EXTERIOR = {'sky_descent', 'plaza_arrival'}
STAGE = (0.0, 7.4, 2.4)        # where the audience looks
SCREEN = (0.0, 11.7, 5.4)
MAAZ_HEAD = (-1.6, 7.05, SH + 1.7)
AFFAN_HEAD = (1.4, 7.0, SH + 1.7)

def L(name, default):
    return int(LEN.get(name, default))

def P(i): return [bpy.data.objects[f'T{i}P{k}'] for k in range(6) if f'T{i}P{k}' in bpy.data.objects]
def all_people():
    return [o for o in bpy.data.objects if o.type == 'ARMATURE' and o.name.startswith('T') and 'P' in o.name and o.name[1].isdigit()]
def captain(i):
    ps = P(i); c = [p for p in ps if p.get('captain')]
    return c[0] if c else ps[len(ps) // 2]
def host(n): return bpy.data.objects[n]
def head_of(p): return tuple(p.matrix_world.translation + Vector((0, 0, 1.15)))

# ---------------------------------------------------------------- life: audience + hosts
def seat_idle(p, f0, f1, talk=0.3, seed=0):
    r = random.Random(_h(p.name) + seed)
    clip = 'Sitting_Talking_Loop' if r.random() < talk else 'Sitting_Idle_Loop'
    chars.play(p, [(clip, f0 - r.randint(0, 60), f1 + 40, {'speed': r.uniform(0.9, 1.1)})])

def audience_life(f0, f1, talk=0.25, exclude=(), look=None, seed=0):
    """Everybody seated and alive: own idle/talk loop with its own phase, glances between stage, screen and
    team-mates, never all in sync."""
    for p in all_people():
        if p in exclude: continue
        seat_idle(p, f0, f1, talk, seed)
        mates = [head_of(q) for q in P(p.get('table', 0)) if q != p][:2]
        targets = look or ([STAGE, STAGE, SCREEN] + mates)
        chars.glances(p, f0, f1, targets, seed=seed, base_infl=0.5)

def seat_unanimated(f1):
    """Safety net: anybody a shot did not animate sits idle (never a T-pose in the background)."""
    for p in all_people():
        ad = p.animation_data
        if not ad or (not ad.nla_tracks and not ad.action):
            seat_idle(p, 1, f1, 0.2)

def hosts_life(f0, f1, speaker='MAAZ', gestures=True, seed=0):
    """Two presenters in conversation: the speaker talks with varied hand beats and looks at audience/screen,
    the other listens – looks at the speaker, nods now and then, glances at the audience."""
    m, a = host('MAAZ'), host('AFFAN')
    for h, other_head in ((m, AFFAN_HEAD), (a, MAAZ_HEAD)):
        r = random.Random(_h(h.name) + seed)
        if speaker == h.name:
            chars.play(h, [('Idle_Talking_Loop', f0 - r.randint(0, 40), f1 + 40)])
            chars.glances(h, f0, f1, [(0, -3, 1.4), (-4, -2, 1.3), (4, -2, 1.3), (-2.5, 1.0, 1.3), (2.5, 1.0, 1.3), other_head], seed, 0.45)  # hall + partner only: the screen is behind the hosts (looking at it threw the head back)
            if gestures and h.name == 'AFFAN': chars.g_explain(h, f0 + 12, f1 - 10, seed)
        else:
            clips = [('Idle_Loop', f0 - r.randint(0, 40), f1 + 40)]
            t = f0 + r.randint(40, 90)
            while t + 50 < f1:                       # occasional nod
                clips.append(('Yes', t, t + 40, {'blend': 8})); clips.append(('Idle_Loop', t + 40, f1 + 40, {'blend': 8}))
                t += r.randint(200, 300)
            chars.play(h, clips)
            chars.glances(h, f0, f1, [other_head, other_head, (0, -3, 1.4), (2.5, 0.5, 1.3)], seed, 0.55)

def hide_props(*names):
    for n in names:
        for o in bpy.data.objects:
            if o.name == n or o.name.startswith(n + '_') or (o.parent and o.parent.name == n): o.hide_render = True

def show_props(*names):
    for n in names:
        for o in bpy.data.objects:
            if o.name == n or o.name.startswith(n + '_') or (o.parent and o.parent.name == n): o.hide_render = False

def key_visible(objname, frame, visible):
    for o in bpy.data.objects:
        if o.name == objname or (o.parent and o.parent.name == objname):
            o.hide_render = not visible; o.keyframe_insert('hide_render', frame=frame)

# prop grips (bone-tail space of hand_r / hand_l; verified in the gesture look test)
GRIP_GAVEL = ((0.0, 0.05, 0.03), (R(-90), 0, 0))
GRIP_PADDLE = ((0.0, 0.05, 0.03), (R(-90), 0, R(180)))
GRIP_PEN = ((0.0, 0.04, 0.02), (R(-120), 0, 0))
GRIP_CARD = ((0.0, 0.07, 0.02), (0, 0, 0))

def give_gavel():
    g = bpy.data.objects.get('GAVEL') or world.gavel(bpy.data.collections['EXTRAS'], 'GAVEL')
    chars.attach(g, host('MAAZ'), 'hand_r', *GRIP_GAVEL)
    return g

def common(f1):
    world.rebuild_trophies()
    hide_props('DEMO_WATCH', 'DEMO_SHIRT', 'TROPHY_HELD', 'CARD', 'CARD_AFFAN')
    give_gavel()
    bpy.context.scene.world = world.world_interior()

def walk_sit(p, f0, path, k=0, end_clip='Sitting_Idle_Loop', F=1000):
    """Walk the path to the seat origin, turn to the seat direction, sit down (Sitting_Enter), stay seated."""
    sx, sy, face = p['seat']
    arrive = chars.walk_path(p, list(path) + [(sx, sy)], f0)
    t = chars.turn_to(p, arrive, face, 12)
    chars.play(p, [('Walk_Loop', f0 - k * 7, arrive + 4), ('Idle_Loop', arrive + 2, t + 2, {'blend': 6}),
                   ('Sitting_Enter', t, None, {'blend': 4}), (end_clip, t + 30, F + 40, {'blend': 6})])
    return t + 30

# ---------------------------------------------------------------- EXTERIOR
def sky_descent(n):
    F = L('sky_descent', 420); common(F)
    sc = bpy.context.scene; sc.world = world.world_sky(5, 205, 0.55)
    O = world.EXT; cam = camera()
    cam_keys(cam, [(1, O + Vector((40, -470, 340)), O + Vector((0, -120, 190)), 26),
                   (int(F * 0.33), O + Vector((20, -360, 232)), O + Vector((0, -60, 120)), 26),
                   (int(F * 0.6), O + Vector((8, -230, 96)), O + Vector((0, 0, 12)), 28),
                   (int(F * 0.86), O + Vector((2, -105, 22)), O + Vector((0, 8, 10)), 30),
                   (F, O + Vector((0, -64, 9.5)), O + Vector((0, 8, 11)), 30)])
    return F

def plaza_arrival(n):
    """Players, coaches and two managers cross the snowy plaza and walk up into the club house."""
    F = L('plaza_arrival', 216); common(F)
    sc = bpy.context.scene; sc.world = world.world_sky(5, 205, 0.55)
    O = world.EXT; ext = bpy.data.collections['EXT']; rnd = random.Random(4)
    groups = [(-6, -40, 4), (2, -46, 3), (8, -38, 3), (-2, -33, 2), (-9, -52, 3), (5, -56, 3)]
    k = 0
    door = (O.x, O.y + 1.5)
    for gx, gy, cnt in groups:
        for j in range(cnt):
            role = 'manager' if k in (5, 13) else ('coach' if k in (2, 9) else 'player')
            sp = world.person_spec(900 + k, role)
            sx, sy = O.x + gx + j * 0.9, O.y + gy + rnd.uniform(-0.6, 0.6)
            a = chars.make_character(f'EXT_P{k}', sp, coll=ext, loc=(sx, sy, 0.04))
            mid = (O.x + gx * 0.45 + j * 0.7, O.y - 11 + rnd.uniform(-1.5, 1.5))
            steps = (O.x + (j - cnt / 2) * 0.8 + gx * 0.08, O.y - 3.0)
            f0 = 1 + rnd.randint(0, 24)
            chars.walk_path(a, [(sx, sy), mid, steps, (door[0] + (j - 1) * 0.5, door[1])], f0)
            if k in (1, 4, 7, 11):   # chatting with a friend while walking
                chars.glances(a, f0, F, [(sx + 2, sy + 10, 1.6), (sx - 2, sy + 12, 1.6)], seed=k, base_infl=0.5)
            chars.play(a, [('Walk_Loop', -rnd.randint(0, 30), F + 40, {'speed': rnd.uniform(0.95, 1.05)})])
            k += 1
    cam = camera()
    cam_keys(cam, [(1, O + Vector((7, -50, 1.8)), O + Vector((0, -20, 2.2)), 28),
                   (F, O + Vector((3, -26, 3.4)), O + Vector((0, 6, 5.5)), 26)])
    return F

# ---------------------------------------------------------------- HALL – per team count
def hall_enter(n):
    """Wide reveal from the entrance: table 0's five players walk in down the aisle, peel off to their table,
    turn and sit down; everybody else is already seated and chatting."""
    F = L('hall_enter', 288); common(F)
    hosts_life(1, F, speaker=None)
    audience_life(1, F, 0.4, exclude=set(P(0)))
    tx, ty = world.TABLE_SLOTS[0]
    for k, p in enumerate(P(0)):
        sx, sy, face = p['seat']
        fwd = Vector((math.sin(face), -math.cos(face)))
        side = Vector((fwd.y, -fwd.x))
        behind = Vector((sx, sy)) - fwd * 0.85
        start = (-0.45 + 0.5 * (k % 2), -4.4 - k * 0.95)
        aisle = (-0.75, behind.y - 0.2)
        path = [start, aisle, tuple(behind + side * 0.35), tuple(Vector((sx, sy)) + side * 0.42)]
        p.location = (start[0], start[1], 0.0)
        walk_sit(p, 30 + k * 10, path, k, 'Sitting_Talking_Loop' if k % 2 else 'Sitting_Idle_Loop', F)
        chars.glances(p, 30 + k * 10, F, [STAGE, (tx, ty, 1.0)], seed=k, base_infl=0.35)
    cam = camera()
    cam_keys(cam, [(1, (0, -19.4, 5.6), (0, 2.0, 1.6), 22), (F, (-0.8, -14.6, 4.2), (-1.6, 0.5, 1.4), 22)])
    return F

def hall_applause(n):
    F = L('hall_applause', 192); common(F)
    hosts_life(1, F, speaker=None)
    for i, p in enumerate(all_people()):
        seat_idle(p, 1, F, 0.2)
        chars.g_clap(p, 10 + (i * 5) % 19, F - 6, period=8 + i % 3)
        chars.glances(p, 1, F, [STAGE, STAGE, SCREEN], seed=i, base_infl=0.5)
    cam = camera()
    cam_keys(cam, [(1, (0.0, 4.2, 3.4), (0, -6.0, 0.9), 22), (F, (1.2, 4.0, 3.1), (0.2, -6.0, 0.9), 22)])
    return F

def hall_wait(n):
    F = L('hall_wait', 192); common(F)
    hosts_life(1, F, speaker='MAAZ')
    audience_life(1, F, 0.15, look=[STAGE, STAGE, SCREEN])
    cam = camera()
    cam_keys(cam, [(1, (-2.0, -18.6, 4.6), (0, 4.0, 2.2), 24), (F, (-0.6, -15.6, 3.8), (0, 5.0, 2.6), 24)])
    return F

# ---------------------------------------------------------------- HALL – generic (rendered once, from base_N4)
def stage_dolly(n):
    F = L('stage_dolly', 216); common(F)
    hosts_life(1, F, speaker='MAAZ', seed=1)
    chars.g_hammer(host('MAAZ'), 150, n=2, gap=12)
    audience_life(1, F, 0.3)
    cam = camera()
    cam_keys(cam, [(1, (0.6, -0.8, 2.3), (0, 8.0, 2.7), 28), (F, (0.2, 2.6, 2.0), (-0.2, 8.0, 2.7), 30)])
    return F

def two_shot(n, talker='MAAZ'):
    """Medium shot of both presenters – the screen sits above and behind them, never over their heads."""
    name = 'two_maaz' if talker == 'MAAZ' else 'two_affan'
    F = L(name, 288); common(F)
    hosts_life(1, F, speaker=talker, seed=3 if talker == 'MAAZ' else 5)
    sp = host(talker)
    t = 50
    while t + 70 < F:
        chars.g_present(sp, t, t + 50, 'l' if talker == 'MAAZ' else 'r'); t += random.Random(t).randint(120, 170)
    audience_life(1, F, 0.2)
    if talker == 'MAAZ':
        cam = camera(); cam_keys(cam, [(1, (-0.7, 2.4, 2.0), (-0.2, 8.0, 2.75), 30), (F, (-0.2, 2.9, 1.95), (-0.1, 8.0, 2.8), 30)])
    else:
        cam = camera(); cam_keys(cam, [(1, (1.2, 2.4, 1.95), (0.2, 8.0, 2.75), 30), (F, (0.7, 2.9, 1.9), (0.1, 8.0, 2.8), 30)])
    return F

def two_maaz(n): return two_shot(n, 'MAAZ')
def two_affan(n): return two_shot(n, 'AFFAN')

def hammer_cu(n):
    F = L('hammer_cu', 72); common(F)
    hosts_life(1, F, speaker='MAAZ', gestures=False)
    chars.g_hammer(host('MAAZ'), 34)
    cam = camera(); cam_keys(cam, [(1, (-0.45, 5.4, 2.35), (-1.45, 6.55, 1.95), 40), (F, (-0.5, 5.5, 2.3), (-1.45, 6.55, 1.95), 42)])
    return F

def screen_cu(n):
    F = L('screen_cu', 288); common(F)
    hosts_life(1, F, speaker='AFFAN', gestures=True)
    chars.key_look(host('MAAZ'), 1, SCREEN, 0.4); chars.key_look(host('AFFAN'), 1, SCREEN, 0.6)
    audience_life(1, F, 0.1, look=[SCREEN, SCREEN, STAGE])
    cam = camera(); cam_keys(cam, [(1, (-0.5, 0.2, 2.1), (0, 11.7, 4.9), 32), (F, (0.5, 0.9, 2.2), (0, 11.7, 5.0), 33)])
    return F

def showcase(n):
    F = L('showcase', 360); common(F)
    audience_life(1, F, 0.2)
    y = world.SHOWCASE_Y; X = world.SHOWCASE_X
    cam = camera(); cam_keys(cam, [(1, (X[0] - 1.1, y + 2.5, 1.75), (X[0], y, 1.4), 34),
                                    (int(F * 0.3), (X[2] - 1.0, y + 2.4, 1.7), (X[2], y, 1.4), 34),
                                    (int(F * 0.6), (0.6, y + 3.6, 1.8), (1.8, y, 1.5), 30),
                                    (int(F * 0.83), (X[5] - 0.8, y + 2.4, 1.75), (X[5], y, 1.4), 34),
                                    (F, (X[7] - 0.6, y + 2.3, 1.75), (X[7], y, 1.4), 36)])
    return F

def locked_case_cu(n):
    F = L('locked_case_cu', 120); common(F)
    audience_life(1, F, 0.2)
    x, y = world.SHOWCASE_X[4], world.SHOWCASE_Y
    l = bpy.data.objects.get('CASE_4_light')
    if l: l.data.energy = 40; l.data.keyframe_insert('energy', frame=1); l.data.energy = 260; l.data.keyframe_insert('energy', frame=F)
    cam = camera(); cam_keys(cam, [(1, (x + 1.6, y + 2.6, 1.9), (x, y, 1.45), 32), (F, (x + 0.5, y + 1.5, 1.65), (x, y, 1.45), 40)])
    return F

def stage_item(n, item='DEMO_WATCH'):
    name = 'stage_watch' if item == 'DEMO_WATCH' else 'stage_shirt'
    F = L(name, 192); common(F)
    show_props(item)
    hosts_life(1, F, speaker='MAAZ', seed=7)
    chars.g_present(host('MAAZ'), 30, min(F - 30, 150), 'l')
    chars.key_look(host('AFFAN'), 1, (0.25, 8.2, 2.1), 0.6)
    audience_life(1, F, 0.15)
    cam = camera(); cam_keys(cam, [(1, (1.4, 3.6, 2.3), (0.25, 8.2, 2.05), 34), (F, (0.9, 5.0, 2.15), (0.25, 8.2, 2.05), 42)])
    return F

def stage_watch(n): return stage_item(n, 'DEMO_WATCH')
def stage_shirt(n): return stage_item(n, 'DEMO_SHIRT')

def _table_cam(i, F, arc=0.25, height=1.5, dist=3.0, look_z=0.95, side=0.0):
    """Close-up of team i from the stage side of its table: we look at the players' faces across their table
    (background = back of the hall)."""
    x, y = world.TABLE_SLOTS[i]
    to_stage = (Vector(world.STAGE_FOCUS) - Vector((x, y))).normalized()
    a0 = math.atan2(to_stage.y, to_stage.x) + side
    cam = camera(); keys = []
    for f, a in ((1, a0 - arc / 2), (F, a0 + arc / 2)):
        keys.append((f, (x + dist * math.cos(a), y + dist * math.sin(a), height), (x - to_stage.x * 0.8, y - to_stage.y * 0.8, look_z), 30))
    cam_keys(cam, keys)
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = dist + 0.8; cam.data.dof.aperture_fstop = 2.8
    return cam

def tbl_discuss(n, i=0):
    """Team discussion; the captain writes the sealed bid on the card with the pen, team-mates lean in."""
    F = L('tblA_discuss' if i == 0 else 'tblB_discuss', 264); common(F)
    hosts_life(1, F, speaker='AFFAN')
    team = P(i); cap = captain(i)
    audience_life(1, F, 0.6, exclude=set(team))
    x, y = world.TABLE_SLOTS[i]
    for k, p in enumerate(team):
        if p == cap: continue
        seat_idle(p, 1, F, 0.7, seed=k)
        chars.glances(p, 1, F, [head_of(cap), head_of(cap), (x, y, 0.8)] + [head_of(q) for q in team if q not in (p, cap)][:1], seed=k, base_infl=0.65)
    chars.play(cap, [('Sitting_Talking_Loop', 1, 110), ('Sitting_Idle_Loop', 104, F + 40, {'blend': 8})])
    pen = bpy.data.objects[f'PEN_{i}']; chars.attach(pen, cap, 'hand_r', *GRIP_PEN)
    chars.g_write(cap, 120, min(F - 30, 230))
    chars.key_look(cap, 1, head_of(team[0]), 0.5); chars.key_look(cap, 110, (x, y, 0.75), 0.85)
    _table_cam(i, F)
    return F

def tbl_paddle(n, i=0):
    F = L('tblA_paddle' if i == 0 else 'tblB_paddle', 120); common(F)
    hosts_life(1, F, speaker='MAAZ', gestures=False)
    team = P(i); cap = captain(i)
    audience_life(1, F, 0.3, exclude={cap}, look=[STAGE, STAGE, MAAZ_HEAD])
    chars.play(cap, [('Sitting_Idle_Loop', 1, F + 40)])
    pd = bpy.data.objects[f'PADDLE_{i}_0']; chars.hold_upright(pd, cap, 'hand_r')
    chars.g_paddle(cap, 22, hold=max(30, min(60, F - 60)))
    chars.key_look(cap, 1, MAAZ_HEAD, 0.85)
    _table_cam(i, F, arc=0.15, height=1.55, dist=3.2, look_z=1.25)
    return F

def tbl_cheer(n, i=0):
    F = L('tblA_cheer' if i == 0 else 'tblB_cheer', 144); common(F)
    hosts_life(1, F, speaker='MAAZ', gestures=False)
    team = P(i)
    audience_life(1, F, 0.3, exclude=set(team))
    for k, p in enumerate(team):
        seat_idle(p, 1, F, 0.3, seed=k)
        chars.g_cheer(p, 10 + k * 4, F - 10 - k * 3, seed=k)
        chars.glances(p, 1, F, [head_of(q) for q in team if q != p][:2] + [STAGE], seed=k, base_infl=0.55)
    _table_cam(i, F, arc=0.3)
    return F

def tbl_groan(n, i=1):
    F = L('tblA_groan' if i == 0 else 'tblB_groan', 144); common(F)
    hosts_life(1, F, speaker='MAAZ', gestures=False)
    team = P(i); cap = captain(i)
    audience_life(1, F, 0.6, exclude=set(team))
    chars.play(cap, [('Sitting_Idle_Loop', 1, F + 40)])
    chars.g_facepalm(cap, 20, min(F - 20, 110))
    for k, p in enumerate(team):
        if p != cap:
            seat_idle(p, 1, F, 0.6, seed=k)
            chars.glances(p, 1, F, [head_of(cap), head_of(cap), STAGE], seed=k, base_infl=0.7)
    _table_cam(i, F, arc=0.25)
    return F

def winners_stand(n, i=0):
    """Champions announced: the team jumps up from the chairs, celebrates (mix of fists, high-fives, applause)
    and sets off towards the aisle and the stage; everybody else applauds."""
    F = L('winners_stand', 168); common(F)
    hosts_life(1, F, speaker='MAAZ', gestures=False)
    team = P(i); cap = captain(i)
    for j, p in enumerate(all_people()):
        if p.get('table') == i: continue
        seat_idle(p, 1, F, 0.3); chars.g_clap(p, 16 + (j * 7) % 21, F - 5, period=8 + j % 3, seed=j)
        chars.glances(p, 1, F, [head_of(cap), STAGE], seed=j, base_infl=0.5)
    x, y = world.TABLE_SLOTS[i]
    for k, p in enumerate(team):
        t0 = 14 + k * 5
        sx, sy, face = p['seat']
        fwd = Vector((math.sin(face), -math.cos(face))); side = Vector((fwd.y, -fwd.x))
        path = [tuple(Vector((sx, sy)) + side * (0.45 if k >= 2 else -0.45)), (x + 1.4 + 0.2 * k, y + 1.4), (-0.8 + 0.4 * (k % 2), y + 2.8)]
        t_walk = t0 + 96
        chars.turn_to(p, t_walk - 10, chars.heading_to((sx, sy), path[0]), 10)
        arrive = chars.walk_path(p, [(sx, sy)] + path, t_walk)
        chars.play(p, [('Sitting_Idle_Loop', 1, t0 + 1), ('Sitting_Exit', t0, None, {'blend': 4}),
                       ('Idle_Loop', t0 + 22, t_walk + 2, {'blend': 6}), ('Walk_Loop', t_walk - k * 5, arrive + 40, {'blend': 6})])
        chars.g_cheer(p, t0 + 24, t0 + 70, seed=k, style=('both', 'one', 'clap', 'both', 'one')[k % 5])
        if k in (1, 3): chars.g_highfive(p, t0 + 78)
        chars.glances(p, t0 + 20, F, [STAGE, head_of(cap)], seed=k, base_infl=0.45)
    _table_cam(i, F, arc=0.2, height=1.75, dist=3.6, look_z=1.3)
    return F

def affan_collect(n, i=0):
    """The assistant host comes down the stage steps, walks to the team and takes the folded bid card from the captain."""
    F = L('affan_collect', 240); common(F)
    hosts_life(1, F, speaker='MAAZ', gestures=False)
    cap = captain(i); a = host('AFFAN')
    audience_life(1, F, 0.3, exclude={cap})
    chars.play(cap, [('Sitting_Idle_Loop', 1, F + 40)])
    cpos = Vector(cap['seat'][:2]); face = cap['seat'][2]
    fwd = Vector((math.sin(face), -math.cos(face))); side = Vector((fwd.y, -fwd.x))
    meet = cpos - fwd * 0.15 + side * 0.65
    path = [(-0.6, 1.8, 0.0), (-0.7, meet.y + 1.0, 0.0), (meet.x, meet.y, 0.0)]   # already on his way down the aisle
    a.location = path[0]
    arrive = chars.walk_path(a, path, 1, clip='Walk_Formal_Loop')
    t = chars.turn_to(a, arrive, chars.heading_to(meet, cpos), 10)
    chars.play(a, [('Walk_Formal_Loop', 1, arrive + 4), ('Idle_Loop', arrive + 2, F + 40, {'blend': 8})])
    chars.key_look(cap, 1, STAGE, 0.5); chars.key_look(cap, max(2, arrive - 20), (meet.x, meet.y, 1.7), 0.8)
    chars.key_look(a, t, (cpos.x, cpos.y, 1.15), 0.7)
    t_give = t + 8
    chars.g_reach(cap, t_give - 4, t_give + 26, (-0.02, 0.5, -0.02))
    chars.g_reach(a, t_give + 6, t_give + 30, (-0.05, 0.52, -0.16))
    card = bpy.data.objects['CARD']; chars.attach(card, cap, 'hand_r', *GRIP_CARD)
    card2 = bpy.data.objects.get('CARD_AFFAN')
    if not card2:
        card2 = card.copy(); card2.data = card.data; card2.name = 'CARD_AFFAN'; bpy.data.collections['EXTRAS'].objects.link(card2)
    chars.attach(card2, a, 'hand_r', *GRIP_CARD)
    key_visible('CARD', 1, True); key_visible('CARD', t_give + 20, False)
    key_visible('CARD_AFFAN', 1, False); key_visible('CARD_AFFAN', t_give + 20, True)
    cam = camera(); cam_keys(cam, [(1, (2.6, -2.8, 2.3), (0.8, 4.0, 1.6), 28), (arrive, (1.6, -3.4, 1.9), (meet.x - 0.4, meet.y, 1.2), 30),
                                   (F, (1.4, -3.6, 1.85), (meet.x - 0.4, meet.y, 1.25), 32)])
    return F

def affan_laptop(n):
    """The assistant host types the sealed bids into the private host laptop (screen faces him, not the hall)."""
    F = L('affan_laptop', 168); common(F)
    a = host('AFFAN'); a.location = (5.2, 6.93, SH); a.rotation_euler = (0, 0, chars.heading_to((5.2, 6.93), (5.2, 6.0)))
    chars.play(a, [('Idle_Loop', 1, F + 40)])
    m = host('MAAZ'); chars.play(m, [('Idle_Talking_Loop', 1, F + 40)]); chars.glances(m, 1, F, [(0, -3, 1.4), (5.2, 6.0, 1.8)], 2, 0.5)
    chars.g_type(a, 14, F - 14)
    chars.key_look(a, 1, (5.2, 6.35, SH + 1.12), 0.85)    # eyes on his own screen
    audience_life(1, F, 0.2)
    # 3/4 front view from the hall side, slightly high: face in the front light, hands visible over the lid, screen private
    cam = camera(); cam_keys(cam, [(1, (6.55, 5.05, SH + 1.85), (5.2, 6.75, SH + 1.25), 34), (F, (6.45, 5.15, SH + 1.82), (5.2, 6.75, SH + 1.23), 37)])
    return F

def maaz_announce(n):
    F = L('maaz_announce', 168); common(F)
    hosts_life(1, F, speaker='MAAZ')
    chars.g_reach(host('MAAZ'), 30, min(F - 20, 110), (0.15, 0.55, 0.25), roll=-60)
    audience_life(1, F, 0.1, look=[MAAZ_HEAD, STAGE])
    cam = camera(); cam_keys(cam, [(1, (-0.5, 3.0, 1.55), (-1.6, 7.0, 2.6), 32), (F, (-0.8, 3.5, 1.6), (-1.6, 7.0, 2.65), 34)])
    return F

def affan_timer(n):
    F = L('affan_timer', 144); common(F)
    hosts_life(1, F, speaker='AFFAN', gestures=False)
    # the screen is behind him: turn the whole body half-way towards it (a presenter's stance) instead of
    # craning the head backwards, then turn back to the hall
    a = host('AFFAN'); h0 = a.rotation_euler.z; a['last_heading'] = h0
    side = 1.0 if SCREEN[0] > a.location.x else -1.0        # rot z > 0 turns a −Y-facing character towards +X
    chars.turn_to(a, 16, h0 + side * 0.75, 14); chars.turn_to(a, min(F - 24, 104), h0, 14)   # ~43°, still open to the hall
    chars.key_look(a, 1, SCREEN, 0.0); chars.key_look(a, 22, (SCREEN[0], a.location.y + 1.5, 3.0), 0.45); chars.key_look(a, min(F - 20, 100), SCREEN, 0.0)
    chars.g_present(host('AFFAN'), 30, min(F - 20, 110), 'r')
    audience_life(1, F, 0.1, look=[SCREEN, STAGE])
    cam = camera(); cam_keys(cam, [(1, (3.2, 3.4, 1.9), (0.8, 9.0, 3.6), 28), (F, (2.8, 3.9, 1.95), (0.6, 9.0, 3.8), 28)])
    return F

def stage_trophy(n):
    """The champions come up the steps, shake hands with the auctioneer, the assistant brings the cup to the captain, the team turns
    to the hall and the captain lifts it; team-mates celebrate, the hall applauds, confetti."""
    F = max(L('stage_trophy', 640), 640); common(F)
    team = P(0); cap = captain(0)
    for j, p in enumerate(all_people()):
        if p.get('table') == 0: continue
        seat_idle(p, 1, F, 0.2); chars.g_clap(p, 14 + (j * 5) % 17, F - 5, period=8 + j % 3, seed=j)
        chars.glances(p, 1, F, [STAGE, STAGE, SCREEN], seed=j, base_infl=0.5)
    m, a = host('MAAZ'), host('AFFAN')
    m.location = (-2.1, 8.0, SH); a.location = (3.35, 9.45, SH)   # the assistant waits beside the trophy plinth
    m.rotation_euler = (0, 0, chars.heading_to((-2.1, 8.0), (0, 7.0))); a.rotation_euler = (0, 0, chars.heading_to((3.35, 9.45), (0, 7.0)))
    a['last_heading'] = a.rotation_euler.z
    chars.play(m, [('Idle_Talking_Loop', 1, F + 40)])
    order = sorted(team, key=lambda p: 0 if p == cap else 1)
    dests = [(-0.2, 7.0), (-1.0, 6.75), (0.6, 6.75), (-1.75, 6.5), (1.35, 6.5)]
    for k, p in enumerate(order):
        dx, dy = dests[k]
        start = (-0.5 + 0.6 * (k % 2), 1.0 - k * 0.9)
        p.location = (start[0], start[1], 0.0)
        path = [start, (start[0] * 0.6, 3.85, 0.0), (dx * 0.4, 4.3, SH / 3), (dx * 0.4, 4.65, SH * 2 / 3), (dx * 0.6, 5.25, SH), (dx, dy, SH)]
        arrive = chars.walk_path(p, path, 1 + k * 7)
        tgt = (-2.1, 8.0) if p == cap else (dx, dy + 1)
        t = chars.turn_to(p, arrive, chars.heading_to((dx, dy), tgt), 12)
        chars.play(p, [('Walk_Loop', -k * 4, arrive + 4), ('Idle_Loop', arrive + 2, F + 40, {'blend': 8})])
        p['arrive'] = t
    t_hand = max(p['arrive'] for p in team) + 6
    chars.glances(m, 1, F, [head_of(cap), (0, 3, 1.6)], 1, 0.6)
    chars.g_handshake(m, t_hand, t_hand + 24); chars.g_handshake(cap, t_hand, t_hand + 24)
    # the assistant brings the cup over from its plinth and hands it to the captain
    tr = bpy.data.objects['TROPHY_HELD']
    tr.location = (0.0, 0.0, 0.0); tr.rotation_euler = (0, 0, 0)
    t_give = t_hand + 34
    con = tr.constraints.new('COPY_LOCATION'); con.target = a; con.subtarget = 'hand_r'; con.head_tail = 0.6; con.use_offset = True; con.name = 'A'
    con2 = tr.constraints.new('COPY_LOCATION'); con2.target = cap; con2.subtarget = 'hand_r'; con2.head_tail = 0.6; con2.use_offset = True; con2.name = 'C'
    for f, ia in ((t_give, 1.0), (t_give + 1, 0.0)):
        con.influence = ia; con2.influence = 1.0 - ia
        tr.keyframe_insert('constraints["A"].influence', frame=f); tr.keyframe_insert('constraints["C"].influence', frame=f)
    t_pick = t_hand - 84
    chars.turn_to(a, t_pick - 14, chars.heading_to((3.35, 9.45), (3.9, 10.0)), 10)       # turns to the plinth, takes the cup
    chars.g_reach(a, t_pick - 4, t_pick + 2, (-0.04, 0.48, -0.12))
    a['last_heading'] = chars.heading_to((3.35, 9.45), (3.9, 10.0))
    a_arr = chars.walk_path(a, [(3.35, 9.45, SH), (2.2, 8.4, SH), (0.9, 7.55, SH)], t_pick + 10, clip='Walk_Formal_Loop')
    chars.turn_to(a, a_arr, chars.heading_to((0.9, 7.55), (-0.2, 7.0)), 8)
    chars.play(a, [('Idle_Loop', -7, t_pick + 10), ('Walk_Formal_Loop', t_pick + 10, a_arr + 4, {'blend': 6}), ('Idle_Loop', a_arr + 2, F + 40, {'blend': 6})])
    chars.g_hold_front(a, t_pick + 4, t_give + 2, 'r', (-0.02, 0.40, -0.10))
    key_visible('TROPHY_HELD', 1, False); key_visible('TROPHY_HELD', t_pick, True)
    key_visible('TROPHY_STAGE', 1, True); key_visible('TROPHY_STAGE', t_pick, False)
    chars.g_hold_front(cap, t_give - 6, t_give + 20, 'r', (-0.02, 0.42, -0.08))
    # the whole team turns to the hall, captain lifts the cup
    t_turn = t_give + 22
    for k, p in enumerate(team):
        chars.turn_to(p, t_turn + k * 2, 0.0 + random.Random(k).uniform(-0.15, 0.15), 14)
    t_lift = t_turn + 18
    chars.g_trophy(cap, t_lift, F)
    for k, p in enumerate(team):
        if p != cap: chars.g_cheer(p, t_lift + 3 + k * 2, F - 6, seed=k)
    world.confetti_at(t_lift + 6, 70)
    bpy.context.scene['t_lift'] = t_lift; print('T_LIFT', t_lift, 't_hand', t_hand)
    bpy.context.scene['range'] = (max(1, t_lift - 180), min(F, t_lift + 66)); bpy.context.scene['logical'] = 1
    cam = camera(); cam_keys(cam, [(1, (0.6, -1.6, 2.4), (-0.2, 6.5, 2.3), 26), (t_hand, (0.4, 2.0, 2.0), (-0.3, 7.4, 2.4), 28),
                                   (F, (0.2, 2.6, 1.7), (-0.3, 7.4, 2.7), 26)])
    return F

def trophy_cu_lift(n):
    F = L('trophy_cu_lift', 168)
    stage_trophy(n); bpy.context.scene['logical'] = 0
    t = bpy.context.scene['t_lift']
    cam = camera()
    if cam.animation_data: cam.animation_data_clear()
    cam_keys(cam, [(t - 30, (-0.2, 5.0, 1.55), (-0.2, 7.0, 2.55), 30), (t - 30 + F, (0.5, 5.3, 1.45), (-0.2, 7.0, 2.7), 30)])
    bpy.context.scene['range'] = (t - 30, t - 30 + F - 1)
    return F

def trophy_spot(n):
    F = L('trophy_spot', 144); common(F)
    hosts_life(1, F, speaker=None)
    for o in bpy.data.objects:
        if o.name.startswith('stage_spot'):
            o.data.energy = 600; o.data.keyframe_insert('energy', frame=1); o.data.energy = 2600; o.data.keyframe_insert('energy', frame=F)
    world.light(bpy.data.collections['EXTRAS'], 'trophy_key', 'SPOT', (3.9, 7.8, 4.2), 900, '#fff2d6', size=0.1, rot=(R(52), 0, 0), spot=R(22))
    cam = camera(); cam_keys(cam, [(1, (5.1, 6.8, 2.3), (3.9, 10.0, 2.45), 40), (F, (3.5, 7.0, 2.15), (3.9, 10.0, 2.5), 50)])
    return F

SHOTS = dict(sky_descent=sky_descent, plaza_arrival=plaza_arrival, hall_enter=hall_enter, hall_applause=hall_applause, hall_wait=hall_wait,
             stage_dolly=stage_dolly, two_maaz=two_maaz, two_affan=two_affan, hammer_cu=hammer_cu, screen_cu=screen_cu, showcase=showcase,
             locked_case_cu=locked_case_cu, stage_watch=stage_watch, stage_shirt=stage_shirt,
             tblA_discuss=lambda n: tbl_discuss(n, 0), tblB_discuss=lambda n: tbl_discuss(n, 1),
             tblA_paddle=lambda n: tbl_paddle(n, 0), tblB_paddle=lambda n: tbl_paddle(n, 1),
             tblA_cheer=lambda n: tbl_cheer(n, 0), tblB_cheer=lambda n: tbl_cheer(n, 1), tblB_groan=lambda n: tbl_groan(n, 1), tblA_groan=lambda n: tbl_groan(n, 0),
             winners_stand=winners_stand, affan_collect=affan_collect, affan_laptop=affan_laptop, maaz_announce=maaz_announce, affan_timer=affan_timer,
             stage_trophy=stage_trophy, trophy_cu_lift=trophy_cu_lift, trophy_spot=trophy_spot)
PER_N = {'hall_enter', 'hall_applause', 'hall_wait'}
