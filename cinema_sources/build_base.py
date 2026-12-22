import bpy, sys
import os
HERE = os.environ.get("CINEMA_DIR", os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
import world
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for n in [int(a) for a in argv] or [4]:
    world.build_world(n)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, f"base_N{n}.blend"), compress=True)
    print('BASE_SAVED', n)
