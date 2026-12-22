"""Build a local preview and Pages archive with only the Python standard library."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from base64 import b64encode

root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text()
css = (root / 'style.css').read_text()
model = (root / 'model.js').read_text().split('\n', 1)[1].replace('export const ', 'const ')
tour = (root / 'tour.js').read_text().split('\n', 2)[2]
three = b64encode((root / 'vendor/three.js').read_bytes()).decode()
license_text = (root / 'vendor/THREE-LICENSE.txt').read_text()
module = f"""/* {license_text} */
import * as T from 'data:text/javascript;base64,{three}'
const {{model,groups,flows}}=(()=>{{
{model}
return {{model,groups,flows}}
}})()
{tour}"""
html = html.replace('<link rel="stylesheet" href="style.css">', f'<style>{css}</style>')
html = html.replace('<script type="module" src="tour.js"></script>', f'<script type="module">{module}</script>')
(root / 'NX-1.html').write_text(html)
with ZipFile(root / 'NX-1-pages.zip', 'w', ZIP_DEFLATED) as archive:
    for name in ['.nojekyll', 'index.html', 'model.js', 'tour.js', 'style.css',
                 'vendor/three.js', 'vendor/THREE-LICENSE.txt', 'README.md']:
        archive.write(root / name, name)
