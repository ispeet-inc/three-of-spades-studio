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
    W,H=(1180,780) if "phone" not in fs[0] else (900,640)
    p.set_viewport_size({"width":W,"height":H}); p.goto(r["shellUrl"]); p.wait_for_timeout(3500); T=time.time(); f0=fs[0]; k="r4-flow-"+f0[:-8]
    a=next(f for f in p.frames if f.url.startswith(r["contentOrigin"]+"/_f/")); a.locator(f'role=button[name="Open artboard {cv["boards"][f0]["title"]} full window"]').focus(); p.keyboard.press("Enter"); p.wait_for_timeout(1200)
    f=[f for f in p.frames if f.evaluate("!!document.querySelector('main h1')")][-1]; seen=[]; log=[]
    def shot(n):
      if n not in seen: seen.append(n); p.screenshot(path=Z+"shots/"+k+"-"+n+".png"); log.append((n,round(time.time()-T,1)))
    def click(q): f.locator(q).first.click(timeout=2500)
    raised=0; hovered=False; big=False
    while time.time()-T<44 and "summary" not in seen:
      st=f.evaluate("""()=>{const b=[...document.querySelectorAll('button')],h=t=>b.some(x=>x.textContent.trim()===t&&!x.disabled),m=document.querySelector('main').innerText;
        return {cb:h('Custom Bid'),submit:b.some(x=>x.textContent.trim()==='Submit'),go:b.some(x=>x.textContent.includes('Begin!')),sum:m.includes('Leaderboard'),ended:m.includes('sets trump')||m.includes('set trump'),mate:/is your teammate|teammate$/m.test(m)&&/’s teammate|your teammate/.test(m),gain:/\\+\\d+ points/.test(m),
        can:b.filter(x=>x.getAttribute('aria-disabled')==='false').map(x=>x.getAttribute('aria-label'))}}""")
      if st["sum"]: p.wait_for_timeout(1300); shot("summary")
      elif st["go"]: p.wait_for_timeout(350); shot("result"); click("text=Begin!")
      elif st["submit"]:
        p.wait_for_timeout(350); click("button[aria-pressed]:has-text('Hearts')"); f.locator("button[aria-pressed]:has-text('Clubs')").last.click(); f.locator("button.m").last.click(); p.wait_for_timeout(300); shot("trump"); click("text=Submit")
      elif st["cb"]:
        if raised==0:
          p.wait_for_timeout(1600); click("text=Custom Bid"); p.wait_for_timeout(100)
          if "phone" not in f0: f.locator("input").fill("203"); f.locator("input").press("Enter"); p.wait_for_timeout(200); shot("customerror"); f.locator("input").fill("210"); shot("custom"); f.locator("input").press("Enter")
          else: click("[aria-label=Higher]"); click("[aria-label=Higher]"); shot("custom"); f.locator("text=/^Bid$/").last.click()
          raised=1
        else: click("button[aria-label^='Raise by']")
      elif st["ended"]: p.wait_for_timeout(450); shot("ended")
      elif st["mate"]: p.wait_for_timeout(600); shot("reveal")
      elif st["gain"]: p.wait_for_timeout(250); shot("gain")
      elif st["can"]:
        c=f.locator(f'button[aria-disabled=false][aria-label="{st["can"][0]}"]').first; bb=c.bounding_box(); x,y=bb["x"]+14,bb["y"]+bb["height"]*.5
        p.mouse.move(x,y); 
        if not hovered: p.wait_for_timeout(420); shot("hover"); click("[aria-expanded]"); p.wait_for_timeout(350); shot("board"); click("[aria-expanded]"); hovered=True; p.mouse.move(x,y)
        p.mouse.down(); p.mouse.up(); p.wait_for_timeout(200)
      else: p.wait_for_timeout(100)
    print(f0,log,[e for e in errs if "<path>" not in e][:4])
finally: s.terminate(); s.wait(10)
