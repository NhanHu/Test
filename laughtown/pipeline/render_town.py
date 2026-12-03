"""Render out/town.html frames (JPEG) for given times. usage: render_town.py <spec> [scale] [outdir]
spec: 'all' | comma list of seconds (e.g. 1.0,3.2) | 'range:A:B' frame index range"""
import sys, asyncio, time, os
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
async def main(spec, scale, outdir):
    os.makedirs(outdir, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        w, h = round(1080 * float(scale)), round(1920 * float(scale))
        pg = await b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        extra = os.environ.get('TOWN_QS', '')
        await pg.goto(f'file://{HERE}/out/{os.environ.get("PAGE", "town.html")}?scale={scale}{extra}')
        await pg.wait_for_function('window.ready || document.body.dataset.error', timeout=300000)
        err = await pg.evaluate('document.body.dataset.error')
        if err: print('BOOT ERROR', err); return
        end, fps = await pg.evaluate('[window.END, window.FPS]')
        n = int(round(end * fps))
        if spec == 'all': items = [(i, i / fps) for i in range(n)]
        elif spec.startswith('range:'): a, bb = map(int, spec[6:].split(':')); items = [(i, i / fps) for i in range(a, min(bb, n))]
        else: items = [(int(round(float(x) * fps)), float(x)) for x in spec.split(',')]
        t0 = time.time()
        for k, (i, t) in enumerate(items):
            await pg.evaluate(f'window.renderAt({t})')
            await pg.locator('#wrap').screenshot(path=f'{outdir}/f{i:04d}.jpg', type='jpeg', quality=94)
            if k % 50 == 0: print(f'{k}/{len(items)} {time.time()-t0:.0f}s', flush=True)
        print(f'done {len(items)} frames in {time.time()-t0:.0f}s errors: {errs[:3]}', flush=True)
        await b.close()
spec = sys.argv[1]; scale = sys.argv[2] if len(sys.argv) > 2 else '0.6667'
asyncio.run(main(spec, scale, sys.argv[3] if len(sys.argv) > 3 else os.path.join(HERE, 'out/tframes')))
