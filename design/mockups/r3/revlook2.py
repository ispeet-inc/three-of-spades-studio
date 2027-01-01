import json,os,subprocess,sys,shutil,time
from playwright.sync_api import sync_playwright
Z="/tmp/claude-0/s/251708844144/scratchpad/dz/"; row=sys.argv[1]; only=sys.argv[2:3]
for n in ("NODE_OPTIONS","NODE_PATH","NODE_COMPILE_CACHE","PLAYWRIGHT_NODEJS_PATH"): os.environ.pop(n,None)
os.environ.setdefault("NO_PROXY","127.0.0.1,localhost")
P=Z+"r3/look-"+row; shutil.rmtree(P,ignore_errors=True); os.makedirs(P)
cv=json.load(open(Z+"r3/project/canvas.json")); fs=[f for f in cv["order"] if f.startswith(row) and (not only or f[:-8] in only)]
for f in fs: shutil.copy(Z+"r3/project/"+f,P)
cv["boards"]={f:cv["boards"][f] for f in fs}; cv["order"]=fs; json.dump(cv,open(P+"/canvas.json","w"))
s=subprocess.Popen(["/usr/local/bin/frame-emulator","serve","/opt/frame-emulator/run/type-z8jhip00","--shell-dir","/opt/frame-emulator/cache/shell/from-fad1c211dce9b5a8/b932b615726e35727635e65dca16b4c220d617c7","--runtime-dir","/opt/frame-emulator/cache/runtime-checked-8c27e07157be02c7","--contract","0.2.47","--caps-from-meta","--project",P],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
try:
  r=json.loads(s.stdout.readline())
  with sync_playwright() as pw:
    b=pw.chromium.connect_over_cdp(r["cdp"])
    p=b.contexts[0].new_page(); p.set_viewport_size({"width":1500,"height":1010}); errs=[]
    p.on("pageerror",lambda e:errs.append(str(e)[:300])); p.on("console",lambda m:m.type=="error" and "Policy" not in m.text and "net::" not in m.text and errs.append(m.text[:200]))
    p.goto(r["shellUrl"]); p.wait_for_timeout(5000)
    a=next(f for f in p.frames if f.url.startswith(r["contentOrigin"]+"/_f/"))
    for f in fs:
      t=cv["boards"][f]["title"]
      a.locator(f'role=button[name="Open artboard {t} full window"]').focus(); p.keyboard.press("Enter"); p.wait_for_timeout(2200)
      g=[x for x in p.frames if x.evaluate("!!document.querySelector('main h1')")][-1]; lab=sys.argv[3]
      c=g.locator(f'button[aria-label="Play {lab}"]').first; bb=c.bounding_box(); x,y=bb["x"]+14,bb["y"]+60
      n=lambda:g.evaluate("document.querySelectorAll('button[aria-label^=\"Play \"]').length")
      g.evaluate("()=>{window.L=[];for(const t of ['pointerdown','pointermove','pointerup','click','pointercancel'])window.addEventListener(t,e=>L.push(t+':'+e.target.tagName+Math.round(e.clientX)),true)}")
      print("n",n(),"w",g.evaluate("[innerWidth,innerHeight]"),bb)
      p.mouse.move(x,y); p.wait_for_timeout(400); print("hover",g.evaluate("L"))
      p.mouse.down(); p.mouse.up(); p.wait_for_timeout(600); print("click",n(),g.evaluate("L")); p.screenshot(path=Z+"shots/r3-reveal.png")
      p.mouse.down(); p.mouse.up(); p.wait_for_timeout(600); print("again",n(),g.evaluate("L")); p.screenshot(path=Z+"shots/r3-reveal2.png")
      p.keyboard.press("Escape"); p.wait_for_timeout(500)
    print(errs[:5])
finally: s.terminate(); s.wait(10)
