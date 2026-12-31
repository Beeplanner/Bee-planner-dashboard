"""Build the public app: readable page + codes list in, encrypted app out.
usage: build.py planner-source.html codes.xlsx   (both stay private)
Codes marked محبوس are left out, and every build uses a new content key."""
import base64, glob, hashlib, json, os, re, subprocess, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from openpyxl import load_workbook
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
ROUNDS = 100_000
b64 = lambda x: base64.b64encode(x).decode()
read = lambda f: open(f, encoding='utf-8').read()
def one(pattern, text):
    m = re.findall(pattern, text, re.S); assert len(m) == 1, (len(m), pattern); return m[0]

# 1. everything of the app goes in the encrypted part; only the code screen stays readable
s = read(sys.argv[1])
app = json.dumps({'css': one(r'<style id="app-css">(.*?)</style>', s), 'html': one(r'<div id="app">(.*)</div>\s*<script id="app-js">', s),
                  'js': one(r'<script id="app-js">(.*?)</script>', s)}, ensure_ascii=False)
fonts = one(r'<link href="(https://fonts[^"]+)"', s)

# 2. encrypt the app once, then lock its key separately with each customer's code
key, iv, salt = AESGCM.generate_key(256), os.urandom(12), os.urandom(16)
data = iv + AESGCM(key).encrypt(iv, app.encode(), None)
name = 'content-' + hashlib.sha256(data).hexdigest()[:12] + '.bin'
# the published content stays one more release, for apps that are open during an update
try: live = json.loads(subprocess.check_output(['git', '-C', R, 'show', 'origin/main:keys.json'], stderr=subprocess.DEVNULL))['content']
except Exception: live = None
keys, off = {}, 0
for row in load_workbook(sys.argv[2]).active.iter_rows(min_row=4, max_col=6, values_only=True):
    if not row[1]: continue
    if row[5] == 'محبوس': off += 1; continue
    code = re.sub('[^A-Z0-9]', '', row[1].upper()); assert len(code) == 16, row[1]
    d = hashlib.pbkdf2_hmac('sha256', code.encode(), salt, ROUNDS, 48); n = os.urandom(12)
    keys[b64(d[:16])] = b64(n + AESGCM(d[16:]).encrypt(n, key, None))
for f in glob.glob(R + 'content-*.bin'):
    if os.path.basename(f) != live: os.remove(f)
open(R + name, 'wb').write(data)
json.dump({'content': name, 'size': len(data), 'salt': b64(salt), 'rounds': ROUNDS, 'keys': dict(sorted(keys.items()))}, open(R + 'keys.json', 'w'), indent=0)

# 3. the public page
page = read(R + 'tools/shell.html').replace('__BOOT__', read(R + 'tools/boot.js').strip()).replace('__FONTS__', fonts)
assert page.count('__VERSION__') == 1
open(R + 'index.html', 'w', encoding='utf-8').write(page.replace('__VERSION__', name))
print(len(keys), 'active codes,', off, 'stopped,', name)
