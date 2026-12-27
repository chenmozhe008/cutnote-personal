# SPDX-License-Identifier: MPL-2.0
"""仅打包公开运行文件。修改审片台或会话助手后重新运行。"""
import base64, json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
root=Path(__file__).resolve().parent
with ZipFile(root/'downloads/CutNote-Agent.zip','w') as out:
    for path in ['start.mjs','AGENT-GUIDE.md','LICENSE','logo.svg','app/index.html','app/ink.js','app/app.js','app/style.css','app/local-session.js']:
        out.writestr(ZipInfo('CutNote-Agent/'+path),(root/path).read_bytes(),compress_type=ZIP_DEFLATED)

with ZipFile(root/'downloads/CutNote-Offline.zip','w') as out:
    for path in ['LICENSE','poster.jpg','revision.mp4','app/example.js','app/shelf.js','logo.svg','app/index.html','app/ink.js','app/app.js','app/style.css','app/install.js','app/exchange.js','app/demo.js','app/manifest.webmanifest','app/icon192.png','app/icon512.png']:
        out.writestr(ZipInfo('CutNote/'+path),(root/path).read_bytes(),compress_type=ZIP_DEFLATED)

    # file:// video needs a same-document source for canvas capture.
    clip=base64.b64encode((root/'film.mp4').read_bytes())
    stills=['data:image/jpeg;base64,'+base64.b64encode((root/'shots'/(name+'.jpg')).read_bytes()).decode('ascii') for name in ('bird','water','flash','flight','wide')]
    out.writestr(ZipInfo('CutNote/app/bay.js'),b'window.bayStills='+json.dumps(stills).encode()+b';window.bayClip="data:video/mp4;base64,'+clip+b'";',compress_type=ZIP_DEFLATED)
