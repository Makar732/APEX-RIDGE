"""Bundle the procedural game. No assets, data downloads or remote services."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
import subprocess

os.chdir(Path(__file__).resolve().parent)
html = Path('src/layout.html').read_text(encoding='utf-8')
html=html.replace('/*BALANCE*/',Path('src/balance.js').read_text(encoding='utf-8').replace('export const balance=globalThis.RIDGE_BALANCE||','window.RIDGE_BALANCE='))
html=html.replace('/*MEDALS*/null',Path('medals.json').read_text(encoding='utf-8'))
html=html.replace('/*AUDIO*/',Path('src/audioFiles.js').read_text(encoding='utf-8').replace('export const files=globalThis.RIDGE_AUDIO||','window.RIDGE_AUDIO='))
marker = '<script src="js/game.js"></script>'
assert html.count(marker) == 1
with TemporaryDirectory() as tmp:
    js_file = Path(tmp) / 'apex.js'
    # Run node directly: works with both npm's Windows and POSIX launchers.
    subprocess.run(['node','-e',
        "require('esbuild').buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,outfile:process.argv[1]})",
        str(js_file)],check=True)
    js = js_file.read_text(encoding='utf-8').replace('</script',r'<\/script')
asset_tag='<script src="look.js"></script>'
asset_inline='<script>'+Path('game/look.js').read_text(encoding='utf-8')+'</script>'
html = html.replace(marker, asset_tag+'<script>'+js+'</script>')
license_text = Path('node_modules/three/LICENSE').read_text(encoding='utf-8')
html = html.replace('</body>', '<script type="text/plain" id="three-license">'+license_text+'</script></body>')
data = html.replace(asset_tag,asset_inline).encode('utf-8')
assert len(data) < 13_815_288 + 5_000_000  # Pass: additional embedded PBR and lighting maps
Path('game').mkdir(exist_ok=True)
for target in ['index.html','game/index.html']:
    Path(target).write_bytes(html.encode('utf-8') if target=='game/index.html' else data)
print(len(data),'bytes')
