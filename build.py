#!/usr/bin/env python3
# 把 src/ 下的模块内联成单文件离线 HTML
import pathlib, sys
root = pathlib.Path(__file__).parent
src = root/'src'
html = (src/'index.html').read_text(encoding='utf-8')
parts = {
    '/*__CSS__*/': 'style.css',
    '/*__FIGURES__*/': 'figures.js',
    '/*__DATA__*/': 'data.js',
    '/*__GENS__*/': 'gens.js',
    '/*__ENGINE__*/': 'engine.js',
    '/*__UI__*/': 'ui.js',
}
for token, fn in parts.items():
    code = (src/fn).read_text(encoding='utf-8')
    # 去掉 node 导出行，避免浏览器里出现 module 判断（保留也无害，但更干净）
    code = '\n'.join(l for l in code.split('\n') if not l.strip().startswith('if(typeof module'))
    html = html.replace(token, code)
out = root/'数学空间站.html'
out.write_text(html, encoding='utf-8')
app = root/'app'
app.mkdir(exist_ok=True)
(app/'index.html').write_text(html, encoding='utf-8')
print('built', out, len(html), 'chars')
