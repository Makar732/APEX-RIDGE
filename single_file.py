"""Make the portable edition from the site. Does not change game/ or its external audio."""
from pathlib import Path
import base64,json,os
os.chdir(Path(__file__).resolve().parent)
html=Path('game/index.html').read_text(encoding='utf-8')
html=html.replace('<script src="look.js"></script>', '<script>'+Path('game/look.js').read_text(encoding='utf-8')+'</script>')
sounds={f.name:base64.b64encode(f.read_bytes()).decode('ascii') for f in sorted(Path('game/audio').glob('*.ogg')) if not f.name.startswith('music_')}
f=Path('game/audio/CREDITS.txt')
if f.exists():sounds[f.name]=f.read_text(encoding='utf-8')
js=json.dumps(sounds,ensure_ascii=True).replace('<','\\u003c')
Path('index.html').write_text(html.replace('</head>',f'<script>window.RIDGE_EMBEDDED={js};</script></head>'),encoding='utf-8')
