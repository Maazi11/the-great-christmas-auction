"""Renders the game's sound effects as original audio (no samples, no third-party recordings).

All sounds are synthesised from scratch with numpy/scipy: crowds are hundreds of formant-filtered
synthetic voices with random pitch, timing and vibrato in a simulated stadium reverb; the whistle is a
frequency-modulated pea-whistle model; hammer, tick and ball are modal (resonator) models; brass and
choir are additive/formant synthesis. Output: assets/audio/sfx/*.wav (+ .mp3 via ffmpeg) and
js/sfx-data.js (base64, so the game works offline and from file:// without fetch).

usage (project root):  python3 tools/render_sfx.py
"""
import base64, json, os, subprocess, sys
import numpy as np
from scipy.signal import lfilter, butter, fftconvolve, sosfilt

SR = 44100
rng = np.random.default_rng(2026)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'audio', 'sfx')
os.makedirs(OUT, exist_ok=True)

def t_(d): return np.arange(int(d * SR)) / SR
def env_adsr(n, a, d, s, r, sus_level=0.7):
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    s = max(0, n - a - d - r)
    e = np.concatenate([np.linspace(0, 1, max(1, a)), np.linspace(1, sus_level, max(1, d)), np.full(s, sus_level), np.linspace(sus_level, 0, max(1, r))])
    return np.pad(e, (0, max(0, n - len(e))))[:n]
def bp(x, lo, hi, order=2):
    sos = butter(order, [lo, hi], btype='band', fs=SR, output='sos'); return sosfilt(sos, x)
def lp(x, f, order=2):
    sos = butter(order, f, btype='low', fs=SR, output='sos'); return sosfilt(sos, x)
def hp(x, f, order=2):
    sos = butter(order, f, btype='high', fs=SR, output='sos'); return sosfilt(sos, x)
def resonator(x, f, bw):
    r = np.exp(-np.pi * bw / SR); th = 2 * np.pi * f / SR
    return lfilter([1 - r], [1, -2 * r * np.cos(th), r * r], x)
def reverb(x, rt=1.2, wet=0.35, pre=0.02, bright=4500):
    n = int(rt * SR); tt = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-6.9 * tt / rt)
    ir = lp(ir, bright); ir[:int(pre * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    dry = np.pad(x, (0, n))
    y = np.pad(fftconvolve(x, ir), (0, 2))[:len(dry)]
    return (1 - wet) * dry + wet * y
def norm(x, peak=0.89):
    x = x - np.mean(x); m = np.max(np.abs(x)) + 1e-9; return x * (peak / m)
def fade(x, ms=20):
    n = int(ms * SR / 1000); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); x[:min(len(x), 64)] *= np.linspace(0, 1, min(len(x), 64)); return x
def mix(*parts):
    n = max(len(p) for p in parts); out = np.zeros(n)
    for p in parts: out[:len(p)] += p
    return out
def at(x, start, total):
    out = np.zeros(int(total * SR)); s = int(start * SR); e = min(len(out), s + len(x)); out[s:e] += x[:e - s]; return out

VOWELS = {'ah': [(750, 90), (1180, 110), (2550, 160)], 'eh': [(560, 80), (1750, 110), (2600, 160)],
          'oh': [(480, 70), (820, 90), (2450, 150)], 'oo': [(360, 60), (760, 80), (2350, 150)], 'ee': [(300, 60), (2250, 120), (3050, 180)]}
def voice(dur, f0, vowel, f0_curve=None, vib=5.5, vib_amt=0.02, breath=0.25):
    tt = t_(dur); n = len(tt)
    curve = np.ones(n) if f0_curve is None else f0_curve(tt / dur)
    jitter = 1 + 0.01 * np.cumsum(rng.standard_normal(n)) / np.sqrt(SR)
    f = f0 * curve * (1 + vib_amt * np.sin(2 * np.pi * vib * tt + rng.uniform(0, 6.28))) * jitter
    ph = np.cumsum(f / SR) % 1.0
    src = lp(2 * ph - 1, 3200) + breath * hp(rng.standard_normal(n), 1500) * 0.5
    fm = VOWELS[vowel] if isinstance(vowel, str) else vowel
    out = sum(resonator(src, fr * rng.uniform(0.92, 1.08), bw) * g for (fr, bw), g in zip(fm, (1.0, 0.6, 0.25)))
    return out
def crowd(dur, n_voices, vowels, f0_curve=None, env=None, onset_spread=0.25, pitch_scale=1.0, shout=0.0):
    total = np.zeros(int(dur * SR))
    for k in range(n_voices):
        female = rng.random() < 0.35
        f0 = (rng.uniform(170, 260) if female else rng.uniform(95, 165)) * pitch_scale
        onset = abs(rng.normal(0, onset_spread)); d = max(0.3, dur - onset - rng.uniform(0, 0.4))
        v = voice(d, f0, vowels[k % len(vowels)], f0_curve, vib=rng.uniform(4, 7), vib_amt=rng.uniform(0.01, 0.04) + shout * 0.03, breath=0.2 + shout * 0.3)
        e = env_adsr(len(v), rng.uniform(0.05, 0.25), 0.2, d, rng.uniform(0.3, 0.8), rng.uniform(0.5, 0.9))
        total[int(onset * SR):int(onset * SR) + len(v)] += (v * e * rng.uniform(0.4, 1.0))[:len(total) - int(onset * SR)]
    # unvoiced crowd air
    total = total / (np.max(np.abs(total)) + 1e-9) + 0.12 * bp(rng.standard_normal(len(total)), 300, 3500)
    if env is not None: total *= env(np.linspace(0, 1, len(total)))
    return total
def claps(dur, rate, env=None):
    out = np.zeros(int(dur * SR))
    for _ in range(int(rate * dur)):
        s = int(rng.uniform(0, dur - 0.05) * SR); L = int(0.02 * SR)
        burst = bp(rng.standard_normal(L), 900, 4000) * np.exp(-np.arange(L) / (0.004 * SR)) * rng.uniform(0.3, 1)
        out[s:s + L] += burst
    if env is not None: out *= env(np.linspace(0, 1, len(out)))
    return out
def brass(freq, dur, vol=1.0, bright=1.0):
    tt = t_(dur); n = len(tt)
    f = freq * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * tt) * np.clip(tt / 0.3, 0, 1))
    ph = np.cumsum(f / SR) % 1
    saw = 2 * ph - 1 + 0.5 * (2 * ((ph * 2) % 1) - 1) * 0.3
    e = env_adsr(n, 0.04, 0.12, dur, 0.18, 0.8)
    cut = 600 + 2600 * bright * np.clip(e, 0, 1)
    y = np.zeros(n); z = 0.0
    a = np.exp(-2 * np.pi * cut / SR)  # one-pole moving lowpass
    for i in range(n): z = (1 - a[i]) * saw[i] + a[i] * z; y[i] = z
    return y * e * vol
def save(name, x, rt=None, wet=0.0, desc=''):
    if rt: x = reverb(x, rt, wet)
    x = fade(norm(x))
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    wav = os.path.join(OUT, name + '.wav')
    import wave
    with wave.open(wav, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    mp3 = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '96k', mp3], check=True)
    os.remove(wav)
    MANIFEST[name] = {'file': f'assets/audio/sfx/{name}.mp3', 'seconds': round(len(x) / SR, 2), 'description': desc}
    print(f'{name:10} {len(x)/SR:5.2f}s  {os.path.getsize(mp3)//1024:4d} KB  {desc}')
MANIFEST = {}
if '--embed-only' in sys.argv:
    MANIFEST = json.load(open(os.path.join(OUT, 'manifest.json')))

E = lambda a, b: (lambda x: np.clip(x / a, 0, 1) * np.clip((1 - x) / b, 0, 1) ** 0.8)
def render_all():
    # 1 referee whistle – pea whistle: ~3.1 kHz tone, the rattling pea gives a fast trill (FM + AM)
    def whistle_blast(d, f=3150):
        tt = t_(d); trill = 34 + 6 * np.sin(2 * np.pi * 1.3 * tt)
        ph_tr = np.cumsum(trill / SR) * 2 * np.pi
        fm = f + 210 * np.sin(ph_tr) + 25 * rng.standard_normal(len(tt)).cumsum() / np.sqrt(SR)
        ph = np.cumsum(fm / SR) * 2 * np.pi
        tone = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)
        am = 0.62 + 0.38 * np.abs(np.sin(ph_tr / 2))
        breath = bp(rng.standard_normal(len(tt)), 2200, 5200) * 0.22
        e = env_adsr(len(tt), 0.012, 0.03, d, 0.05, 0.92)
        return (tone * am + breath) * e
    w = mix(at(whistle_blast(0.16), 0.0, 1.35), at(whistle_blast(0.16), 0.24, 1.35), at(whistle_blast(0.78, 3120), 0.5, 1.35))
    save('whistle', w, rt=0.9, wet=0.22, desc='referee pea-whistle, short-short-long')

    # 2 crowd cheer
    E = lambda a, b: (lambda x: np.clip(x / a, 0, 1) * np.clip((1 - x) / b, 0, 1) ** 0.8)
    cheer = crowd(3.6, 160, ['ah', 'eh', 'ah', 'ee'], f0_curve=lambda x: 1 + 0.25 * np.clip(x * 4, 0, 1) - 0.1 * x, env=E(0.12, 0.45), pitch_scale=1.35, shout=0.8)
    cheer = mix(cheer, 0.55 * claps(3.6, 160, E(0.15, 0.5)))
    save('cheer', cheer, rt=1.6, wet=0.4, desc='stadium crowd cheering + applause')

    # 3 goal celebration – explosion of voices, air horns, applause
    goal = crowd(4.8, 220, ['ah', 'ee', 'ah', 'eh'], f0_curve=lambda x: 1 + 0.45 * np.clip(x * 8, 0, 1) - 0.18 * x, env=E(0.04, 0.35), pitch_scale=1.45, shout=1.0)
    horn = sum(brass(f, 0.9, 0.5, 1.2) for f in (233.1, 293.7, 349.2))
    goal = mix(goal, 0.7 * claps(4.8, 260, E(0.05, 0.35)), at(0.45 * horn, 0.55, 4.8), at(0.45 * horn, 1.65, 4.8))
    save('goal', goal, rt=1.8, wet=0.4, desc='goal celebration: crowd roar, air horns, applause')

    # 4 crowd disappointment – "ohhh…" sinking in pitch
    groan = crowd(2.8, 150, ['oh', 'oo', 'oh'], f0_curve=lambda x: 1.05 - 0.32 * x, env=E(0.18, 0.55), pitch_scale=1.0)
    save('groan', groan, rt=1.5, wet=0.4, desc='crowd disappointment (falling "ohhh")')

    # 5 dramatic "Ooooh!" – rising then falling surprised crowd
    ooh = crowd(2.4, 150, ['oo', 'oh', 'oo'], f0_curve=lambda x: 1 + 0.35 * np.sin(np.pi * np.clip(x * 1.2, 0, 1)), env=E(0.15, 0.4), pitch_scale=1.15)
    save('ooh', ooh, rt=1.5, wet=0.38, desc='dramatic crowd "Ooooh!"')

    # 6 auction hammer – hardwood gavel on a sound block: impact + wooden modes + room
    def knock(strength=1.0):
        n = int(0.6 * SR); x = np.zeros(n); x[0] = 1.0
        click = hp(rng.standard_normal(int(0.004 * SR)), 2000) * 0.6
        modes = [(185, 18), (412, 35), (930, 70), (1630, 120), (2780, 200)]
        body = sum(resonator(x, f, bw) * g for (f, bw), g in zip(modes, (1.0, 0.7, 0.5, 0.3, 0.15)))
        thud = np.sin(2 * np.pi * 95 * t_(0.6)) * np.exp(-t_(0.6) / 0.05) * 0.6
        y = body / np.max(np.abs(body)) + thud; y[:len(click)] += click
        return y * strength
    hammer = mix(at(knock(1.0), 0.0, 1.1))
    save('hammer', hammer, rt=0.7, wet=0.25, desc='auction hammer strike on a sound block')
    hammer3 = mix(at(knock(0.55), 0.0, 1.7), at(knock(0.6), 0.32, 1.7), at(knock(1.0), 0.75, 1.7))
    save('hammer3', hammer3, rt=0.7, wet=0.25, desc='going, going, gone – three hammer strikes')

    # 7 suspense countdown – clock tick / urgent tick with low pulse
    def tick(f1=2100, f2=3900, low=0.0):
        n = int(0.22 * SR); x = np.zeros(n); x[0] = 1
        y = resonator(x, f1, 120) + 0.5 * resonator(x, f2, 260)
        y = y / np.max(np.abs(y))
        if low: y += low * np.sin(2 * np.pi * 70 * t_(0.22)) * np.exp(-t_(0.22) / 0.07)
        y[-int(0.06 * SR):] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, int(0.06 * SR)))  # no click at the end
        return y
    save('tick', tick(), rt=0.4, wet=0.15, desc='countdown clock tick')
    save('tickUrgent', tick(2500, 4500, 0.9), rt=0.4, wet=0.15, desc='urgent countdown tick with heartbeat pulse')

    # 8 short football impact – ball kick
    def kick():
        tt = t_(0.5); f = 120 * np.exp(-tt / 0.03) + 55
        thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.09)
        slap = bp(rng.standard_normal(len(tt)), 900, 3800) * np.exp(-tt / 0.008) * 0.7
        return thump + slap
    save('kick', kick(), rt=0.8, wet=0.2, desc='football kick impact')

    # 9 victory celebration – original brass fanfare over a cheering crowd
    notes = [(0.00, 0.18, 392.0), (0.20, 0.18, 392.0), (0.40, 0.18, 392.0), (0.62, 0.55, 523.3), (1.25, 0.25, 466.2), (1.52, 0.25, 523.3), (1.80, 1.30, 659.3)]
    fan = np.zeros(int(4.2 * SR))
    for s0, d, f in notes:
        fan += at(brass(f, d, 0.7) + brass(f / 2, d, 0.35, 0.6), s0, 4.2)
    for f in (261.6, 329.6, 392.0):
        fan += at(brass(f, 1.3, 0.3, 0.7), 1.80, 4.2)
    vic = mix(fan, 0.5 * crowd(4.2, 140, ['ah', 'eh', 'ee'], f0_curve=lambda x: 1 + 0.3 * np.clip(x * 4, 0, 1), env=E(0.2, 0.3), pitch_scale=1.4, shout=0.8), 0.4 * claps(4.2, 180, E(0.2, 0.3)))
    save('victory', vic, rt=1.6, wet=0.32, desc='victory: original brass fanfare + cheering crowd')

    # 10 funny failure – "wah-wah-wah-waaah" muted trombone (descending semitones)
    fail = np.zeros(int(2.8 * SR))
    for k, (f, d) in enumerate([(233.1, 0.42), (220.0, 0.42), (207.7, 0.42), (196.0, 1.25)]):
        tt = t_(d); vib = 1 + (0.025 * np.sin(2 * np.pi * 6.5 * tt) * np.clip((tt - 0.3) / 0.2, 0, 1) if k == 3 else 0)
        ph = np.cumsum(f * vib * np.ones(len(tt)) / SR) % 1; saw = 2 * ph - 1
        wah = 0.5 - 0.5 * np.cos(2 * np.pi * np.clip(tt / d, 0, 1) * (1 if k < 3 else 3))
        y = np.zeros(len(tt)); z = 0.0; cut = 350 + 1400 * wah; a = np.exp(-2 * np.pi * cut / SR)
        for i in range(len(tt)): z = (1 - a[i]) * saw[i] + a[i] * z; y[i] = z
        fail += at(y * env_adsr(len(tt), 0.03, 0.05, d, 0.12, 0.85), [0, 0.45, 0.9, 1.35][k], 2.8)
    save('fail', fail, rt=0.9, wet=0.2, desc='funny failure: muted-trombone "wah wah wah waaah"')

    # 11 legendary reveal – deep boom, swelling choir "aah", shimmering bells
    L = 5.5
    boom = np.sin(2 * np.pi * np.cumsum(60 * np.exp(-t_(2.0) / 0.4) + 32) / SR) * np.exp(-t_(2.0) / 0.6)
    choir = np.zeros(int(L * SR))
    for f in (130.8, 164.8, 196.0, 261.6, 329.6, 392.0):
        for _ in range(6):
            v = voice(L - 0.6, f * rng.uniform(0.995, 1.005), 'ah', vib=rng.uniform(4.5, 5.5), vib_amt=0.012, breath=0.15)
            choir += at(v * env_adsr(len(v), 1.4, 0.4, L, 1.4, 0.85), 0.5 + rng.uniform(0, 0.15), L)
    bells = np.zeros(int(L * SR))
    for k in range(26):
        f = rng.choice([1046.5, 1318.5, 1568.0, 2093.0, 2637.0]); s0 = 1.6 + k * 0.12 + rng.uniform(0, 0.05)
        tt = t_(1.6); b = (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * f * 2.76 * tt)) * np.exp(-tt / 0.5)
        bells += at(b * 0.08, s0, L)
    legend = mix(at(boom, 0.0, L) * 1.2, 0.8 * choir / (np.max(np.abs(choir)) + 1e-9), bells)
    save('legend', legend, rt=2.4, wet=0.42, desc='legendary reveal: boom, swelling choir, shimmering bells')

    # 12 final whistle – the referee's three long blasts (full time)
    fw = mix(at(whistle_blast(0.55, 3120), 0.0, 2.6), at(whistle_blast(0.55, 3140), 0.75, 2.6), at(whistle_blast(0.95, 3100), 1.5, 2.6))
    save('finalWhistle', fw, rt=1.1, wet=0.25, desc='final whistle: three long blasts')

    # 13 applause – dense hand-clapping with a light crowd bed
    ap = mix(1.0 * claps(4.5, 520, E(0.08, 0.35)), 0.25 * crowd(4.5, 80, ['ah', 'eh'], env=E(0.15, 0.4), pitch_scale=1.3, shout=0.5))
    save('applause', ap, rt=1.4, wet=0.35, desc='audience applause')

    # 14 comedic record scratch – noise through a resonant band that sweeps back and forth (vinyl scratch gesture)
    tt = t_(0.75); n = len(tt)
    pos = np.concatenate([np.linspace(0, 1, n // 3), np.linspace(1, 0.2, n // 3), np.linspace(0.2, 1.2, n - 2 * (n // 3))])
    speed = np.abs(np.gradient(pos)) * SR
    src = rng.standard_normal(n)
    sc = np.zeros(n); zf = 0.0
    for i0 in range(0, n, 256):
        seg = src[i0:i0 + 256]; fc = 300 + 9 * speed[i0]
        sc[i0:i0 + 256] = resonator(seg, min(6000, fc), 160)[:len(seg)]
    sc = sc * np.clip(speed / speed.max(), 0.15, 1) * env_adsr(n, 0.01, 0.05, 0.75, 0.08, 0.95)
    save('scratch', sc, rt=0.4, wet=0.1, desc='short comedic record scratch')


if '--embed-only' not in sys.argv:
    render_all()

# ---- embed for offline / file:// use ----
data = {}
for name, m in MANIFEST.items():
    with open(os.path.join(ROOT, m['file']), 'rb') as fh: data[name] = 'data:audio/mpeg;base64,' + base64.b64encode(fh.read()).decode()
with open(os.path.join(ROOT, 'js', 'sfx-data.js'), 'w') as fh:
    fh.write('/* GENERATED by tools/render_sfx.py – original synthesised sound effects (no third-party audio). */\n')
    fh.write('window.GAA = window.GAA || {};\nGAA.SFX_SAMPLES = ' + json.dumps(data) + ';\n')
with open(os.path.join(OUT, 'manifest.json'), 'w') as fh: json.dump(MANIFEST, fh, indent=2)
print('js/sfx-data.js', os.path.getsize(os.path.join(ROOT, 'js', 'sfx-data.js')) // 1024, 'KB')
