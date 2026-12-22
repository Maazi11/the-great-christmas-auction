"""blender -b base_N{n}.blend --python render_shot.py -- SHOT N OUTDIR [--still FRAME] [--samples 24] [--w 1280 --h 720]"""
import bpy, sys, os, json, time
sys.path.insert(0, os.environ.get("CINEMA_DIR", os.path.dirname(os.path.abspath(__file__))))
import chars, world, shots, render_lib
a = sys.argv[sys.argv.index('--') + 1:]
shot, n, out = a[0], int(a[1]), a[2]
opt = dict(zip(a[3::2], a[4::2]))
os.makedirs(out, exist_ok=True)
world.materials()
if '--frames' in opt: shots.LEN[shot] = int(opt['--frames'])
F = shots.SHOTS[shot](n)
shots.seat_unanimated(F + 60)
sc = bpy.context.scene
f0, f1 = sc.get('range', (1, F))
f0, f1 = int(f0), int(f1)
lf0 = 1   # logical first frame recorded for the player (only an explicit --range trims the logical start)
if '--range' in opt:
    r0, r1 = [int(x) for x in opt['--range'].split(',')]
    f0, f1 = max(f0, r0), min(f1, r1); lf0 = f0
if sc.get('logical'): lf0 = f0
name = f"{shot}_N{n}" if shot in shots.PER_N else shot
w, h = int(opt.get('--w', 1920)), int(opt.get('--h', 1080))
sc.render.resolution_x, sc.render.resolution_y = w, h
render_lib.quality(sc, int(opt.get('--samples', 12)))
alpha = render_lib.setup_holdout() if shot not in shots.EXTERIOR else False
if '--still' in opt:
    for fr in opt['--still'].split(','):
        sc.frame_set(int(fr)); sc.render.filepath = os.path.join(out, f"{name}_{fr}.jpg")
        sc.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)
    print('STILLS_DONE')
else:
    t = time.time()
    render_lib.export_anchors(os.path.join(out, name + '.json'), f0, f1)
    aj = json.load(open(os.path.join(out, name + '.json'))); aj['f0'] = lf0; json.dump(aj, open(os.path.join(out, name + '.json'), 'w'))
    fn = render_lib.render_video(os.path.join(out, name), f0, f1, w, h, int(opt.get('--samples', 12)), alpha=alpha)
    meta = dict(shot=shot, n=n, file=fn, alpha=alpha, w=w, h=h, f0=lf0, frames=f1 - f0 + 1, fps=sc.render.fps, t_lift=sc.get('t_lift'), secs=round(time.time() - t))
    json.dump(meta, open(os.path.join(out, name + '.meta.json'), 'w'))
    print('SHOT_DONE', name, meta)
