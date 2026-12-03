"""Render out/short.html frame-by-frame in headless Chrome, then encode MP4.
usage: python3 render_short.py [frames: e.g. 0,36,70,100 | all] [scale]"""
import sys, asyncio, time, subprocess, os
from playwright.async_api import async_playwright
HTML = os.path.abspath(os.path.join(os.path.dirname(__file__), 'out/short.html'))
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), 'out/frames'))
async def main(which, scale):
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome',
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1080, 'height': 1920})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        await pg.goto(f'file://{HTML}?scale={scale}')
        await pg.wait_for_function('window.ready || document.body.dataset.error', timeout=180000)
        if errs: print('ERRORS', errs[:5])
        n = await pg.evaluate('window.FRAMES')
        frames = range(n) if which == 'all' else [int(x) for x in which.split(',')]
        t0 = time.time()
        for i in frames:
            await pg.evaluate(f'window.renderAt({i}/30)')
            await pg.locator('#wrap').screenshot(path=f'{OUT}/f{i:04d}.png')
        print(f'{len(frames)} frames in {time.time()-t0:.1f}s', 'errors:', errs[:3])
        await b.close()
which = sys.argv[1] if len(sys.argv) > 1 else '0'
asyncio.run(main(which, sys.argv[2] if len(sys.argv) > 2 else '1'))
