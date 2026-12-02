#!/usr/bin/env python3
"""Builds the video site: one page with a player, a gallery and a download button per video.

Usage: python3 build_site.py <videos_dir> <site_dir> [--channel "Name"] [--sources <dir with the .html animations>]

Copies every <name>.mp4 (and <name>.jpg poster, if present) from videos_dir into site_dir and writes
site_dir/index.html. The title of each video comes from the <title> of <sources>/<name>.html when it
exists (text after the em dash), otherwise from the file name.
"""
import argparse, html, json, re, shutil, subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
TITLES: dict = {}  # optional <videos_dir>/titles.json: {"<name>": "Title"}

def duration(p: Path) -> float:
    try:
        out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)],
                             capture_output=True, text=True, check=True).stdout.strip()
        return round(float(out), 1)
    except Exception:
        return 0.0

def title_for(name: str, sources: Path | None) -> str:
    if TITLES.get(name):
        return TITLES[name]
    if sources:
        src = sources / f'{name}.html'
        if src.exists():
            m = re.search(r'<title>(.*?)</title>', src.read_text(encoding='utf-8', errors='ignore'), re.S)
            if m:
                t = html.unescape(m.group(1)).strip()
                return t.split('—', 1)[-1].strip() if '—' in t else t
    return re.sub(r'[-_]+', ' ', name).strip().capitalize()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('videos_dir'); ap.add_argument('site_dir')
    ap.add_argument('--channel', default='Como Sobreviver a Esse Dia')
    ap.add_argument('--sources', default=None)
    a = ap.parse_args()
    vdir, sdir = Path(a.videos_dir), Path(a.site_dir)
    sources = Path(a.sources) if a.sources else vdir.parent
    global TITLES
    tj = vdir / 'titles.json'
    TITLES = json.loads(tj.read_text(encoding='utf-8')) if tj.exists() else {}
    sdir.mkdir(parents=True, exist_ok=True)
    items = []
    for mp4 in sorted(vdir.glob('*.mp4'), key=lambda f: f.stat().st_mtime, reverse=True):  # newest first: it opens in the player
        name = mp4.stem
        shutil.copy2(mp4, sdir / mp4.name)
        poster = mp4.with_suffix('.jpg')
        if poster.exists():
            shutil.copy2(poster, sdir / poster.name)
        items.append({'file': mp4.name, 'poster': poster.name if poster.exists() else '',
                      'title': title_for(name, sources), 'dur': duration(mp4), 'size': mp4.stat().st_size})
    if not items:
        raise SystemExit(f'no .mp4 in {vdir}')
    data = json.dumps(items, ensure_ascii=False).replace('<', '\\u003c')
    page = (HERE / 'site_template.html').read_text(encoding='utf-8')
    page = page.replace('__DATA__', data).replace('__CHANNEL__', html.escape(a.channel))
    (sdir / 'index.html').write_text(page, encoding='utf-8')
    print(f'site: {sdir / "index.html"} · {len(items)} video(s)')
    for i in items:
        print(f"  {i['file']}  {i['dur']}s  {i['size'] / 1048576:.1f} MB  “{i['title']}”")

if __name__ == '__main__':
    main()
