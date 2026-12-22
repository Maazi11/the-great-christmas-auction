"""Original film music for the public edition – synthesised from scratch (numpy), no samples.

Five cues + a hall ambience loop, written to cinema/music/:
  m_opening  75 s  "Hark! the Herald Angels Sing" (Mendelssohn, public domain) – brass + strings
  m_demo     90 s  "Jingle Bells" (Pierpont, 1857, public domain) – light pizzicato + bells (loops)
  m_montage  35 s  "Deck the Hall" (traditional Welsh, public domain) – driving, with drums
  m_trophy   60 s  "Joy to the World" (Handel/Mason, public domain) – fanfare
  m_outro    80 s  "Silent Night" (Gruber, 1818, public domain) – warm pad + celesta
  amb_hall   38 s  room tone + distant murmur (seamless loop)
The melodies are public-domain compositions; arrangement and sound are original to this project.
Usage:  python tools/render_music.py        (needs numpy, scipy, ffmpeg on PATH)
"""
import os, subprocess, numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cinema', 'music')
rng = np.random.default_rng(1225)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def env(n, a, d, s, r, total=None):
    a, d, r = int(a * SR), int(d * SR), int(r * SR); n = int(n)
    e = np.ones(n) * s
    if a: e[:min(a, n)] = np.linspace(0, 1, a)[:min(a, n)]
    if d and a < n: k = min(d, n - a); e[a:a + k] = np.linspace(1, s, d)[:k]
    if r: k = min(r, n); e[-k:] *= np.linspace(1, 0, k)
    return e

def additive(f, dur, partials, a=0.01, d=0.2, s=0.7, r=0.15, vib=0.0, detune=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * f * (t + (vib * np.sin(2 * np.pi * 5.2 * t) / (2 * np.pi * 5.2) if vib else 0))
    y = np.zeros(n)
    for k, amp, dec in partials:
        y += amp * np.sin(k * ph * (1 + detune * (k - 1) * 0.001)) * (np.exp(-t * dec) if dec else 1)
    return y * env(n, a, d, s, r)

INSTR = {
    'brass':   lambda f, d: additive(f, d, [(k, 1 / k ** 0.9, 0) for k in range(1, 9)], a=0.06, d=0.15, s=0.8, r=0.12, vib=0.004),
    'strings': lambda f, d: additive(f, d, [(k, 1 / k, 0) for k in range(1, 8)], a=0.35, d=0.3, s=0.85, r=0.45, vib=0.006) +
                            0.7 * additive(f * 1.003, d, [(k, 1 / k, 0) for k in range(1, 6)], a=0.4, d=0.3, s=0.85, r=0.45),
    'pad':     lambda f, d: additive(f, d, [(1, 1, 0), (2, 0.35, 0), (3, 0.15, 0)], a=0.6, d=0.5, s=0.8, r=0.8),
    'celesta': lambda f, d: additive(f, max(d, 1.2), [(1, 1, 2.2), (2, 0.4, 4), (4, 0.25, 7), (5.4, 0.08, 9)], a=0.002, d=0.05, s=1, r=0.3),
    'pizz':    lambda f, d: additive(f, min(max(d, 0.35), 0.6), [(1, 1, 7), (2, 0.5, 11), (3, 0.25, 15)], a=0.003, d=0.05, s=1, r=0.08),
    'flute':   lambda f, d: additive(f, d, [(1, 1, 0), (2, 0.12, 0), (3, 0.05, 0)], a=0.05, d=0.1, s=0.9, r=0.12, vib=0.005) + 0.02 * rng.standard_normal(int(d * SR)) * env(int(d * SR), 0.05, 0.1, 0.5, 0.1),
    'bass':    lambda f, d: additive(f, d, [(1, 1, 0.8), (2, 0.4, 1.5), (3, 0.1, 3)], a=0.01, d=0.2, s=0.8, r=0.1),
    'bell':    lambda f, d: additive(f, 2.5, [(1, 1, 1.2), (2.76, 0.5, 2.5), (5.4, 0.3, 4), (8.9, 0.15, 6)], a=0.001, d=0.05, s=1, r=0.4),
}

def noise_hit(dur, lo, hi, dec, amp=1.0):
    n = int(dur * SR); x = rng.standard_normal(n)
    sos = butter(2, [lo, hi], btype='band', fs=SR, output='sos')
    return sosfilt(sos, x) * np.exp(-np.arange(n) / SR * dec) * amp

def drum(kind):
    if kind == 'kick':
        n = int(0.35 * SR); t = np.arange(n) / SR
        return np.sin(2 * np.pi * (55 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 9)
    if kind == 'snare': x = noise_hit(0.25, 900, 6000, 18, 0.6); x[:int(0.15 * SR)] += 0.3 * additive(190, 0.15, [(1, 1, 25)], a=0.001, d=0.02, s=1, r=0.02); return x
    if kind == 'sleigh': return noise_hit(0.12, 5000, 14000, 35, 0.35)
    if kind == 'timp':
        n = int(1.4 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * 98 * t) + 0.4 * np.sin(2 * np.pi * 147 * t)) * np.exp(-t * 3.2) + noise_hit(1.4, 60, 400, 6, 0.3)
    if kind == 'cymbal': return noise_hit(2.5, 4000, 15000, 1.6, 0.35)

class Track:
    def __init__(self, seconds): self.y = np.zeros(int((seconds + 4) * SR))
    def add(self, x, at, gain=1.0):
        i = int(at * SR); j = min(len(self.y), i + len(x))
        if i < len(self.y): self.y[i:j] += gain * x[:j - i]

# ---- harmony: pick I / IV / V / vi (major key, root = tonic midi) containing the melody note ----
CHORDS = {'I': [0, 4, 7], 'IV': [5, 9, 0], 'V': [7, 11, 2], 'vi': [9, 0, 4], 'ii': [2, 5, 9]}
def chord_for(note, tonic, prev):
    pc = (note - tonic) % 12
    for name in ([prev] if prev else []) + ['I', 'V', 'IV', 'vi', 'ii']:
        if pc in CHORDS[name]: return name
    return prev or 'I'

def arrange(melody, tonic, bpm, beats_per_bar, seconds, lead, opts):
    """melody: list of (midi or None, beats). Repeats with variations until `seconds` is filled."""
    sec = 60.0 / bpm; tr = Track(seconds)
    total_beats = sum(b for _, b in melody); loop_len = total_beats * sec
    reps = max(1, int(np.ceil(seconds / loop_len)))
    for rep in range(reps):
        base = rep * loop_len; t = base; prev = None; bar_chords = {}
        for k, (m, b) in enumerate(melody):
            if t - 0.01 > seconds: break
            if m is not None:
                inst = lead if not (opts.get('alt_lead') and rep % 2) else opts['alt_lead']
                up = 12 if (opts.get('octave_up_rep') and rep % 2) else 0
                tr.add(INSTR[inst](hz(m + up), b * sec * opts.get('legato', 0.92)), t, opts.get('lead_gain', 0.22))
                bar = int(round((t - base) / sec)) // beats_per_bar
                if bar not in bar_chords: prev = chord_for(m, tonic, prev); bar_chords[bar] = prev
            t += b * sec
        # accompaniment per bar
        nbars = int(np.ceil(total_beats / beats_per_bar)); last = 'I'
        for bar in range(nbars):
            name = bar_chords.get(bar, last); last = name
            bt = base + bar * beats_per_bar * sec; dur = beats_per_bar * sec
            if bt > seconds: break
            root = tonic + CHORDS[name][0] - 12
            for pc in CHORDS[name]:
                tr.add(INSTR[opts.get('pad', 'pad')](hz(tonic + pc), dur * 1.02), bt, opts.get('pad_gain', 0.05))
            for beat in range(beats_per_bar):
                if opts.get('bass_every', 1) and beat % opts.get('bass_every', 1) == 0:
                    note = root - 12 if beat % 2 == 0 else root - 12 + 7
                    tr.add(INSTR['bass'](hz(note), sec * 0.9), bt + beat * sec, opts.get('bass_gain', 0.16))
                if opts.get('drums'):
                    tr.add(drum('kick'), bt + beat * sec, 0.45 if beat % 2 == 0 else 0.0)
                    if beat % 2 == 1: tr.add(drum('snare'), bt + beat * sec, 0.35)
                if opts.get('sleigh'):
                    for h in (0, 0.5): tr.add(drum('sleigh'), bt + (beat + h) * sec, 0.5 if h == 0 else 0.3)
                if opts.get('arp'):
                    ch = [tonic + pc + 12 for pc in CHORDS[name]]
                    tr.add(INSTR[opts['arp']](hz(ch[beat % 3]), sec * 0.5), bt + beat * sec + sec / 2, opts.get('arp_gain', 0.06))
            if opts.get('timp_every') and bar % opts['timp_every'] == 0:
                tr.add(drum('timp'), bt, 0.35)
    return tr

def reverb(y, seconds=2.2, wet=0.28):
    n = int(seconds * SR); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t * 3.0 / seconds * 2.3)
    sos = butter(1, 6000, btype='low', fs=SR, output='sos'); ir = sosfilt(sos, ir); ir /= np.sqrt(np.sum(ir ** 2))
    w = fftconvolve(y, ir)[:len(y)]
    return (1 - wet) * y + wet * w * 0.6

def finish(tr, seconds, name, fade_in=0.4, fade_out=3.0, loop=False):
    y = reverb(tr.y)
    if loop:   # fold the reverb tail back to the start so the cue loops seamlessly
        n = int(seconds * SR); tail = y[n:]; y = y[:n].copy(); k = min(len(tail), n); y[:k] += tail[:k]
    else:
        y = y[:int(seconds * SR)]
        fo = int(fade_out * SR); y[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    fi = int(fade_in * SR); y[:fi] *= np.linspace(0, 1, fi)
    y = np.tanh(y / (np.max(np.abs(y)) + 1e-9) * 1.2) * 0.89
    write(y, name)

def write(y, name):
    pcm = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    os.makedirs(OUT, exist_ok=True)
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-18:TP=-1.5:LRA=11',
                        '-ar', str(SR), '-ac', '2', '-b:a', '128k', os.path.join(OUT, name + '.mp3')], input=pcm)
    assert p.returncode == 0, name
    print('wrote', name)

# ---------------- melodies (midi, beats) – public-domain tunes ----------------
C4 = 60
HARK = [(67, 1), (72, 1), (72, 1.5), (71, .5), (72, 1), (76, 1), (76, 1), (74, 1), (79, 1), (79, 1), (79, 1.5), (77, .5), (76, 1), (74, 1), (76, 2),
        (67, 1), (72, 1), (72, 1.5), (71, .5), (72, 1), (76, 1), (76, 1), (74, 1), (79, 1), (74, 1), (74, 1.5), (71, .5), (71, 1), (69, 1), (67, 2),
        (79, 1), (79, 1), (79, 1), (72, 1), (77, 1), (76, 1), (76, 1), (74, 1), (79, 1), (79, 1), (79, 1), (72, 1), (77, 1), (76, 1), (76, 1), (74, 1),
        (81, 1), (81, 1), (81, 1), (79, 1), (77, 1), (76, 1), (77, 2), (74, 1), (76, 1), (77, 1.5), (72, .5), (72, 1), (74, 1), (72, 2)]
JINGLE = [(64, 1), (64, 1), (64, 2), (64, 1), (64, 1), (64, 2), (64, 1), (67, 1), (60, 1.5), (62, .5), (64, 4),
          (65, 1), (65, 1), (65, 1.5), (65, .5), (65, 1), (64, 1), (64, 1), (64, .5), (64, .5), (64, 1), (62, 1), (62, 1), (64, 1), (62, 2), (67, 2),
          (64, 1), (64, 1), (64, 2), (64, 1), (64, 1), (64, 2), (64, 1), (67, 1), (60, 1.5), (62, .5), (64, 4),
          (65, 1), (65, 1), (65, 1.5), (65, .5), (65, 1), (64, 1), (64, 1), (64, .5), (64, .5), (67, 1), (67, 1), (65, 1), (62, 1), (60, 4)]
DECK = [(67, 1.5), (65, .5), (64, 1), (62, 1), (60, 1), (62, 1), (64, 1), (60, 1), (62, .5), (64, .5), (65, .5), (62, .5), (64, 1.5), (62, .5), (60, 1), (59, 1), (60, 2),
        (67, 1.5), (65, .5), (64, 1), (62, 1), (60, 1), (62, 1), (64, 1), (60, 1), (62, .5), (64, .5), (65, .5), (62, .5), (64, 1.5), (62, .5), (60, 1), (59, 1), (60, 2),
        (62, 1.5), (64, .5), (65, 1), (62, 1), (64, 1.5), (65, .5), (67, 1), (62, 1), (64, .5), (66, .5), (67, 1), (69, .5), (71, .5), (72, 1), (71, 1), (69, 1), (67, 2),
        (67, 1.5), (65, .5), (64, 1), (62, 1), (60, 1), (62, 1), (64, 1), (60, 1), (69, .5), (69, .5), (69, .5), (69, .5), (67, 1.5), (65, .5), (64, 1), (62, 1), (60, 2)]
JOY = [(72, 1), (71, .75), (69, .25), (67, 1.5), (65, .5), (64, 1), (62, 1), (60, 1.5), (67, .5), (69, 1.5), (69, .5), (71, 1.5), (71, .5), (72, 3), (None, 1),
       (72, .5), (72, .5), (71, .5), (69, .5), (67, .5), (67, .75), (65, .25), (64, .5), (72, .5), (72, .5), (71, .5), (69, .5), (67, .5), (67, .75), (65, .25), (64, .5),
       (64, .5), (64, .5), (64, .5), (64, .5), (64, .25), (65, .25), (67, 1.5), (65, .25), (64, .25), (62, .5), (62, .5), (62, .5), (62, .25), (64, .25), (65, 1.5),
       (64, .25), (62, .25), (60, .5), (72, 1), (69, .5), (67, .75), (65, .25), (64, .5), (65, .5), (64, 1), (62, 1), (60, 2)]
SILENT = [(67, 1.5), (69, .5), (67, 1), (64, 3), (67, 1.5), (69, .5), (67, 1), (64, 3), (74, 2), (74, 1), (71, 3), (72, 2), (72, 1), (67, 3),
          (69, 2), (69, 1), (72, 1.5), (71, .5), (69, 1), (67, 1.5), (69, .5), (67, 1), (64, 3), (69, 2), (69, 1), (72, 1.5), (71, .5), (69, 1),
          (67, 1.5), (69, .5), (67, 1), (64, 3), (74, 2), (74, 1), (77, 1.5), (74, .5), (71, 1), (72, 3), (76, 3), (72, 1.5), (67, .5), (64, 1), (67, 1.5), (65, .5), (62, 1), (60, 6)]

def main():
    finish(arrange(HARK, C4, 92, 4, 75, 'brass', dict(alt_lead='strings', pad='strings', pad_gain=0.035, timp_every=4, bass_gain=0.13, lead_gain=0.2)), 75, 'm_opening')
    finish(arrange(JINGLE, C4, 118, 4, 90, 'pizz', dict(alt_lead='celesta', sleigh=True, arp='celesta', arp_gain=0.04, pad_gain=0.03, lead_gain=0.3, legato=0.8)), 90, 'm_demo', loop=True)
    finish(arrange(DECK, C4, 132, 4, 35, 'brass', dict(drums=True, sleigh=True, pad='strings', pad_gain=0.03, lead_gain=0.2, octave_up_rep=True)), 35, 'm_montage', fade_out=2.0)
    tr = arrange(JOY, C4, 96, 4, 60, 'brass', dict(alt_lead='strings', pad='strings', pad_gain=0.04, timp_every=2, lead_gain=0.22)); tr.add(drum('cymbal'), 0, 0.6)
    finish(tr, 60, 'm_trophy')
    finish(arrange(SILENT, C4, 66, 3, 80, 'flute', dict(alt_lead='celesta', pad='pad', pad_gain=0.06, bass_every=3, bass_gain=0.1, lead_gain=0.2, legato=0.98)), 80, 'm_outro')
    # hall ambience: room tone + distant murmur (band-limited noise with slow, voice-like modulation)
    n = 40 * SR; t = np.arange(n) / SR
    room = sosfilt(butter(2, [60, 900], btype='band', fs=SR, output='sos'), rng.standard_normal(n)) * 0.25
    mur = np.zeros(n)
    for _ in range(14):
        f0 = rng.uniform(300, 1100); mod = 0.5 + 0.5 * np.sin(2 * np.pi * rng.uniform(0.6, 2.2) * t + rng.uniform(0, 6.3))
        band = sosfilt(butter(2, [f0 * 0.8, f0 * 1.25], btype='band', fs=SR, output='sos'), rng.standard_normal(n))
        mur += band * mod ** 3 * (0.5 + 0.5 * np.sin(2 * np.pi * (1 / 38) * rng.integers(1, 4) * t + rng.uniform(0, 6.3)))
    y = room + mur * 0.5
    k = 2 * SR; head = y[:k] * np.linspace(0, 1, k) + y[-k:] * np.linspace(1, 0, k); y = np.concatenate([head, y[k:-k]])   # crossfade → seamless loop
    y = y / np.max(np.abs(y)) * 0.6
    pcm = (y * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-30:TP=-6', '-ar', str(SR), '-b:a', '96k', os.path.join(OUT, 'amb_hall.mp3')], input=pcm, check=True)
    print('wrote amb_hall')

if __name__ == '__main__':
    main()
