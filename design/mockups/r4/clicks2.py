import json,os,subprocess,sys,shutil,time
from playwright.sync_api import sync_playwright
Z="/tmp/claude-0/s/251708844144/scratchpad/dz/"; row=sys.argv[1]; only=sys.argv[2:]
for n in ("NODE_OPTIONS","NODE_PATH","NODE_COMPILE_CACHE","PLAYWRIGHT_NODEJS_PATH"): os.environ.pop(n,None)
os.environ.setdefault("NO_PROXY","127.0.0.1,localhost")
P=Z+"r4/look-"+row; shutil.rmtree(P,ignore_errors=True); os.makedirs(P)
cv=json.load(open(Z+"r4/project/canvas.json")); fs=[f for f in cv["order"] if f.startswith(row) and (not only or f[:-8] in only)]
for f in fs: shutil.copy(Z+"r4/project/"+f,P)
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
      a.locator(f'role=button[name="Open artboard {cv["boards"][f]["title"]} full window"]').focus(); p.keyboard.press("Enter"); p.wait_for_timeout(1800)
      g=[x for x in p.frames if x.evaluate("!!document.querySelector('main h1')")][-1]; c=g.locator('button[aria-label="Play A of Hearts"]').first; bb=c.bounding_box(); x,y=bb["x"]+14,bb["y"]+60
      g.evaluate("()=>{window.L=[];for(const t of ['pointerdown','click'])window.addEventListener(t,e=>L.push(t),true)}"); T=time.time(); n=0
      while c.count() and n<8:
        c.click(position={"x":14,"y":60},timeout=3000); p.wait_for_timeout(1300); n+=1
      print(f,"presses",n,g.evaluate("L"),"%.1fs"%(time.time()-T)); p.screenshot(path=Z+"shots/r4-x-"+f[:-8]+"-1.png"); p.wait_for_timeout(2600); p.screenshot(path=Z+"shots/r4-x-"+f[:-8]+"-2.png")
      p.keyboard.press("Escape"); p.wait_for_timeout(500)
    print(errs[:5])
finally: s.terminate(); s.wait(10)
