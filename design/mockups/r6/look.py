import json,os,subprocess,sys,shutil,time
from playwright.sync_api import sync_playwright
Z=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+"/"; row=sys.argv[1]; only=sys.argv[2:]
for n in ("NODE_OPTIONS","NODE_PATH","NODE_COMPILE_CACHE","PLAYWRIGHT_NODEJS_PATH"): os.environ.pop(n,None)
os.environ.setdefault("NO_PROXY","127.0.0.1,localhost")
P=Z+"r6/look-"+row; shutil.rmtree(P,ignore_errors=True); os.makedirs(P)
cv=json.load(open(Z+"r6/project/canvas.json")); fs=[f for f in cv["order"] if f.startswith(row) and (not only or f[:-8] in only)]
for f in fs: shutil.copy(Z+"r6/project/"+f,P)
cv["boards"]={f:cv["boards"][f] for f in fs}; cv["order"]=fs; json.dump(cv,open(P+"/canvas.json","w"))
s=subprocess.Popen(["/usr/local/bin/frame-emulator","serve","/opt/frame-emulator/run/type-z8jhip00","--shell-dir","/opt/frame-emulator/cache/shell/from-fad1c211dce9b5a8/2be8b76a8d06c6a3d9ed0fb3fb56a8540679f326","--runtime-dir","/opt/frame-emulator/cache/runtime-checked-8c27e07157be02c7","--contract","0.2.47","--caps-from-meta","--project",P],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
try:
  r=json.loads(s.stdout.readline())
  with sync_playwright() as pw:
    b=pw.chromium.connect_over_cdp(r["cdp"])
    p=b.contexts[0].new_page(); p.set_viewport_size({"width":1500,"height":1010}); errs=[]
    p.on("pageerror",lambda e:errs.append(str(e)[:300])); p.on("console",lambda m:m.type=="error" and "Policy" not in m.text and "net::" not in m.text and errs.append(m.text[:200]))
    p.goto(r["shellUrl"]); p.wait_for_timeout(5000)
    a=next(f for f in p.frames if f.url.startswith(r["contentOrigin"]+"/_f/"))
    for f in fs:
      t=cv["boards"][f]["title"]; k=Z+"shots/r6-"+f[:-8]
      a.locator(f'role=button[name="Open artboard {t} full window"]').focus(); p.keyboard.press("Enter"); p.wait_for_timeout(2500)
      p.screenshot(path=k+"-0.png")
      g=next((x for x in p.frames if x.evaluate("!!document.querySelector('main h1') && innerWidth>0") and x.evaluate("document.title||''")!=None and x.locator("main h1").count()),None)
      fr=[x for x in p.frames if x.evaluate("!!document.querySelector('main h1')")]
      g=fr[-1]
      if "play" in f:
        g.evaluate("""()=>{[...document.querySelectorAll('button[aria-disabled=false]')].find(x=>x.getAttribute('aria-label')==='Play A of Hearts').click()}""")
        p.wait_for_timeout(1700); p.screenshot(path=k+"-1.png"); p.wait_for_timeout(2900); p.screenshot(path=k+"-2.png")
        g.evaluate("()=>document.querySelector('[aria-expanded]').click()"); p.wait_for_timeout(3000); p.screenshot(path=k+"-3.png")
      print(f,flush=True)
      p.keyboard.press("Escape"); p.wait_for_timeout(500)
    print(errs[:5])
finally: s.terminate(); s.wait(10)
