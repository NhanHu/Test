import os, subprocess, sys, json
W, NW = int(sys.argv[1]), int(sys.argv[2])
OUT = '/home/claude/million/frames'; os.makedirs(OUT, exist_ok=True)
N = int(round(json.load(open('/home/claude/million/audio/timing.json'))['total'] * 30))
CH = 40
env = dict(os.environ, PAGE='million.html', TOWN_QS='&hq=1&msaa=0')
for c, a in enumerate(range(0, N, CH)):
    if c % NW != W: continue
    b = min(N, a + CH)
    missing = [i for i in range(a, b) if not os.path.exists(f'{OUT}/f{i:04d}.jpg')]
    if not missing: continue
    lo, hi = missing[0], missing[-1] + 1
    subprocess.run(['python3', 'render_town.py', f'range:{lo}:{hi}', '1', OUT], cwd='/home/claude/laughtown/pipeline', env=env, stdout=subprocess.DEVNULL, stderr=open(f'/home/claude/million/drive{W}.err', 'a'))
    print('chunk', a, 'done', flush=True)
print('ALL DONE', flush=True)
