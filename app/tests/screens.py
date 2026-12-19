# Screen checks without a phone: python tests/screens.py, then open tests/out/all.html in a browser.
# The last panel must say "add/edit/remove: PASS".
import os, shutil
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'out')
shutil.copytree(os.path.join(here, '..', 'assets'), out, dirs_exist_ok=True)
os.chdir(out)
s = open('index.html', encoding='utf-8').read()
drive = """<script>
window.confirm = () => true;
const h = location.hash.slice(1), type = (k, v) => form[k] = v;
st.start = '2026-12-19';
if (h === 'photos') { stack = [['settings']]; go('photos'); }
if (h === 'product') go('product', 'hf');
if (h === 'settings' || h === 'skin') { if (h === 'skin') cat = 'skin'; stack = [['settings']]; render(true); }
if (h === 'history') { st.log['2026-12-21'] = {hf:1, sp:1, se:1}; stack = [['history']]; render(true); }
if (h === 'add') { stack = [['settings']]; acts.add(); }
if (h === 'crud') {
  stack = [['settings']]; const n = st.products.length;
  acts.add(); type('name', 'Test Oil'); type('ml', '10'); acts.saveproduct();
  const p = st.products[n]; go('edit', p.id); type('name', 'Test Oil 2'); acts.saveproduct();
  const ok = st.products.length === n + 1 && byId(p.id).name === 'Test Oil 2' && p.size === '10 ml';
  acts.remove(p.id);
  document.body.insertAdjacentHTML('afterbegin', '<h2 style="background:#fff;color:#000">add/edit/remove: ' + (ok && byId(p.id).removed ? 'PASS' : 'FAIL') + '</h2>');
}
</script></body>"""
open('t.html', 'w', encoding='utf-8').write(s.replace('</body>', drive) if '</body>' in s else s + drive.replace('</body>', ''))
names = ['history', 'photos']
open('all.html', 'w').write('<body style="margin:0;background:#fff;display:flex;gap:8px">' + ''.join(f'<iframe src="t.html#{n}" style="width:360px;height:1100px;border:0"></iframe>' for n in names))
