# SPDX-License-Identifier: MPL-2.0
"""仅打包公开运行文件。修改审片台或会话助手后重新运行。"""
import base64, json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
root=Path(__file__).resolve().parent
with ZipFile(root/'downloads/CutNote-Agent.zip','w') as out:
    for path in ['start.mjs','AGENT-GUIDE.md','LICENSE','logo.svg','personal/index.html','personal/ink.js','personal/app.js','personal/style.css','personal/local-session.js']:
        out.writestr(ZipInfo('CutNote-Agent/'+path),(root/path).read_bytes(),compress_type=ZIP_DEFLATED)

with ZipFile(root/'downloads/CutNote-Offline.zip','w') as out:
    for path in ['LICENSE','poster.jpg','revision.mp4','personal/example.js','personal/shelf.js','logo.svg','personal/index.html','personal/ink.js','personal/app.js','personal/style.css','personal/install.js','personal/exchange.js','personal/demo.js','personal/manifest.webmanifest','personal/icon192.png','personal/icon512.png']:
        data=(root/path).read_bytes()
        if path=='personal/index.html':
            # Offline downloads do not include the public website.
            data=data.replace(b'href="../index.html#trial"', b'href="https://cutnote-studio.pages.dev/#trial"')
        out.writestr(ZipInfo('CutNote/'+path),data,compress_type=ZIP_DEFLATED)

    # file:// video needs a same-document source for canvas capture.
    clip=base64.b64encode((root/'film.mp4').read_bytes())
    stills=['data:image/jpeg;base64,'+base64.b64encode((root/'shots'/(name+'.jpg')).read_bytes()).decode('ascii') for name in ('bird','water','flash','flight','wide')]
    out.writestr(ZipInfo('CutNote/personal/bay.js'),b'window.bayStills='+json.dumps(stills).encode()+b';window.bayClip="data:video/mp4;base64,'+clip+b'";',compress_type=ZIP_DEFLATED)
