"""Render helpers: camera animation, anchor tracking export, encode."""
import bpy, json, os, math, subprocess
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
FF = os.environ.get("FFMPEG", "ffmpeg")   # path to ffmpeg with libvpx-vp9

def cam_keys(cam, keys, lens=None, interp='BEZIER'):
    """keys: [(frame, loc, target, lens)] – camera looks at target."""
    for k in keys:
        f, loc, tgt = k[0], Vector(k[1]), Vector(k[2])
        cam.location = loc; cam.rotation_euler = (tgt - loc).to_track_quat('-Z', 'Y').to_euler()
        cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)
        if len(k) > 3 and k[3]:
            cam.data.lens = k[3]; cam.data.keyframe_insert('lens', frame=f)
    if cam.animation_data and cam.animation_data.action:
        for fc in cam.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = interp
                if interp == 'BEZIER': kp.easing = 'AUTO'
    # make rotation continuous (avoid flips)
    if cam.animation_data and cam.animation_data.action:
        for i in range(3):
            fc = cam.animation_data.action.fcurves.find('rotation_euler', index=i)
            if not fc: continue
            prev = None
            for kp in fc.keyframe_points:
                if prev is not None:
                    while kp.co[1] - prev > math.pi: kp.co[1] -= 2 * math.pi
                    while kp.co[1] - prev < -math.pi: kp.co[1] += 2 * math.pi
                prev = kp.co[1]
            fc.update()

def camera(name='CAM'):
    cam = bpy.data.objects.get(name)
    if not cam:
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name)); bpy.context.scene.collection.objects.link(cam)
    cam.data.clip_start = 0.05; cam.data.clip_end = 3000; cam.data.sensor_width = 36
    bpy.context.scene.camera = cam
    return cam

def plane_corners(o):
    """World corners of a unit plane object, ordered TL, TR, BR, BL as seen from its front (normal -Y before rotation)."""
    mw = o.matrix_world
    return [mw @ Vector(v) for v in ((-0.5, 0.5, 0), (0.5, 0.5, 0), (0.5, -0.5, 0), (-0.5, -0.5, 0))]

def export_anchors(path, f0, f1, names=None, every=1):
    """For each frame: normalised screen coords (x right, y down) of the 4 corners of every ANCHOR_* plane,
    plus visibility (in front of camera) – the game maps live HTML onto these quads with a CSS homography."""
    sc = bpy.context.scene; cam = sc.camera
    objs = [o for o in bpy.data.objects if o.name.startswith('ANCHOR_') and (names is None or o.name in names) and not o.hide_render]
    out = {'fps': sc.render.fps, 'w': sc.render.resolution_x, 'h': sc.render.resolution_y, 'f0': f0, 'f1': f1, 'every': every, 'anchors': {}}
    for o in objs: out['anchors'][o.name] = []
    for f in range(f0, f1 + 1, every):
        sc.frame_set(f)
        for o in objs:
            pts = []
            front = True
            for c in plane_corners(o):
                v = world_to_camera_view(sc, cam, c)
                if v.z <= 0: front = False
                pts.extend([round(v.x, 5), round(1 - v.y, 5)])
            # facing test: is the camera on the plane's front side?
            n = o.matrix_world.to_3x3() @ Vector((0, 0, 1))
            facing = (cam.matrix_world.translation - o.matrix_world.translation).dot(n) > 0
            out['anchors'][o.name].append(pts + [1 if front else 0, 1 if facing else 0])
    json.dump(out, open(path, 'w'), separators=(',', ':'))

def setup_holdout():
    """Live screen/banner content is drawn by the game BEHIND the video: the ANCHOR planes become holdouts
    (transparent holes) so hosts, players and props in front of them correctly cover the live graphics.
    Returns True if this shot has any anchor plane (→ alpha video)."""
    sc = bpy.context.scene
    anchors = [o for o in bpy.data.objects if o.name.startswith('ANCHOR_') and not o.hide_render]
    for o in anchors: o.is_holdout = True
    sc.render.film_transparent = bool(anchors)
    return bool(anchors)

def quality(sc, samples):
    sc.eevee.taa_render_samples = samples
    sc.render.use_motion_blur = True
    try: sc.render.motion_blur_shutter = 0.35
    except Exception: pass
    try:
        sc.eevee.use_shadows = True; sc.eevee.shadow_ray_count = 1; sc.eevee.shadow_step_count = 4
    except Exception: pass

def render_video(out_base, f0, f1, w=1920, h=1080, samples=12, crf=None, keep_png=False, alpha=False):
    """Renders a resumable PNG/JPEG frame sequence, then encodes: alpha → VP9 WebM with alpha (yuva420p),
    otherwise H.264 MP4. Returns the written file name."""
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = f0, f1
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.resolution_percentage = 100
    quality(sc, samples)
    tmp = out_base + '_frames'
    os.makedirs(tmp, exist_ok=True)
    if alpha:
        sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.compression = 15
        ext = 'png'
    else:
        sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.color_mode = 'RGB'; sc.render.image_settings.quality = 94
        ext = 'jpg'
    sc.render.filepath = os.path.join(tmp, 'f_')
    sc.render.use_overwrite = False; sc.render.use_placeholder = True   # resumable after an interruption
    bpy.ops.render.render(animation=True)
    # a crash can leave 0-byte placeholders: re-render those frames before encoding
    for f in range(f0, f1 + 1):
        fp = os.path.join(tmp, f'f_{f:04d}.{ext}')
        if not os.path.exists(fp) or os.path.getsize(fp) < 1000:
            sc.frame_set(f); sc.render.filepath = fp; bpy.ops.render.render(write_still=True)
    src = ['-framerate', str(sc.render.fps), '-start_number', str(f0), '-i', os.path.join(tmp, f'f_%04d.{ext}')]
    if alpha:
        out = out_base + '.webm'
        subprocess.run([FF, '-y', '-loglevel', 'error', *src, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', str(crf or 31),
                        '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-auto-alt-ref', '0', '-g', '48', out], check=True)
    else:
        out = out_base + '.mp4'
        subprocess.run([FF, '-y', '-loglevel', 'error', *src, '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf or 20), '-pix_fmt', 'yuv420p',
                        '-g', '48', '-movflags', '+faststart', out], check=True)
    if not keep_png:
        import shutil; shutil.rmtree(tmp, ignore_errors=True)
    return os.path.basename(out)
