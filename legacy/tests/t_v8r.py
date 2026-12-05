import sys
from playwright.sync_api import sync_playwright
f="/mnt/user-data/outputs/ag-trainer-360-v8.html"
ok=[];bad=[]
def chk(name,cond,info=""):
    (ok if cond else bad).append(name); print(("PASS " if cond else "FAIL ")+name+(" "+str(info) if info else ""))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":1280,"height":900}); pg=ctx.new_page()
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:(msgs.append(d.message),d.accept()))
    msgs=[]
    pg.goto("file://"+f)
    # 1 persistencia de selects
    pg.fill("#dni","1090458210"); pg.fill("#name","Ana Prueba"); pg.fill("#age","34")
    pg.select_option("#rom","Leve limitado"); pg.select_option("#irritability","Alta")
    pg.click("text=Guardar"); pg.reload()
    chk("ROM/irritabilidad persisten",pg.input_value("#rom")=="Leve limitado" and pg.input_value("#irritability")=="Alta")
    # 2 mapa
    pg.click('.tab[data-tab=map]'); pg.click('circle[data-zone=lumbar]')
    chk("lumbar -> columna_lumbar",pg.evaluate("val('region')")=="columna_lumbar")
    pg.click('circle[data-zone=hombro_izquierdo]')
    chk("hombro izq -> lado Izquierda",pg.evaluate("val('side')")=="Izquierda" and pg.evaluate("val('region')")=="hombro")
    chk("punto seleccionado resaltado (frente y espalda)",pg.evaluate("document.querySelectorAll('.point.sel').length")==2)
    # 3 región sin ejercicios / ahora con seeds
    pg.evaluate("setVal('region','pie');setVal('irritability','Media');setVal('provoker','')")
    pg.evaluate("generateProtocol()")
    chk("protocolo pie incluye Pie corto",pg.evaluate("state.protocol.some(p=>p.name=='Pie corto (short foot)')"))
    # region sin ejercicios -> mensaje
    pg.evaluate("state.exercises=state.exercises.filter(e=>e.region!=='pie')"); n0=len(msgs)
    pg.evaluate("state.protocol=[];generateProtocol()")
    chk("región vacía no prescribe otra región",pg.evaluate("state.protocol.length")==0 and "No hay ejercicios" in msgs[-1])
    # 4 provocador bloquea
    pg.evaluate("setVal('region','hombro');setVal('provoker','abducción > 90°');state.protocol=[];generateProtocol()")
    names=pg.evaluate("state.protocol.map(p=>p.name)")
    chk("provocador abducción excluye elevación lateral","Elevación lateral con mancuerna" not in names and len(names)>0,names)
    # 5 irritabilidad alta -> solo suaves
    pg.evaluate("setVal('provoker','');setVal('irritability','Alta');state.protocol=[];generateProtocol()")
    chk("irritabilidad alta excluye EX001",pg.evaluate("state.protocol.every(p=>p.exerciseId!=='EX001')"))
    # 6 red flags bloquea
    pg.evaluate("setVal('redFlags','Sí');state.protocol=[];generateProtocol()")
    chk("red flag bloquea generación",pg.evaluate("state.protocol.length")==0)
    pg.evaluate("setVal('redFlags','No');setVal('irritability','Media')")
    # 7 decisiones
    pg.evaluate("setVal('pain',2);setVal('response24',2);setVal('function','Mejoró');setVal('compensation','No');runDecision()")
    chk("decisión PROGRESAR",pg.evaluate("state.decision.type")=="PROGRESAR")
    pg.evaluate("state.protocol=[];generateProtocol()")
    pg.evaluate("state.protocol[0].reps=20;state.protocol[0].sets=3;applyDecision()")
    chk("PROGRESAR no baja reps 20 -> 15",pg.evaluate("state.protocol[0].reps")>=20,pg.evaluate("[state.protocol[0].reps,state.protocol[0].sets]"))
    before=pg.evaluate("JSON.stringify(state.protocol)"); pg.evaluate("applyDecision()")
    chk("aplicar dos veces no acumula",pg.evaluate("JSON.stringify(state.protocol)")==before)
    pg.evaluate("setVal('pain',8);runDecision();state.protocol.forEach(p=>p.sets=3);applyDecision()")
    chk("REDUCIR 3 series -> 2",pg.evaluate("state.decision.type=='REDUCIR' && state.protocol.every(p=>p.sets==2)"),pg.evaluate("state.protocol.map(p=>p.sets)"))
    pg.evaluate("setVal('redFlags','Sí');runDecision()")
    chk("DERIVAR con red flag",pg.evaluate("state.decision.type")=="DERIVAR")
    pg.evaluate("setVal('redFlags','No')")
    # 8 clamp dolor
    pg.evaluate("setVal('pain',50);syncFormToState()")
    chk("dolor 50 se limita a 10",pg.evaluate("state.assessment.pain")==10)
    pg.evaluate("setVal('pain',2)")
    # 9 24h vacío
    pg.click('.tab[data-tab=follow]'); n0=len(msgs); pg.evaluate("close24h()")
    chk("24h vacío no genera decisión",pg.evaluate("state.followups.length")==0 and "dolor a las 24" in msgs[-1])
    # sesión y 24 h
    pg.click('.tab[data-tab=session]'); pg.fill("#sp0","3"); pg.click("text=Guardar sesión")
    chk("sesión guardada",pg.evaluate("state.sessions.length")==1)
    pg.fill("#followPain","2"); pg.select_option("#followFunction","Mejoró"); pg.select_option("#recovery","Buena"); pg.evaluate("close24h()")
    chk("24h favorable -> PROGRESAR y sincroniza form",pg.evaluate("state.decision.type")=="PROGRESAR" and pg.evaluate("val('response24')")=="2")
    pg.evaluate("syncFormToState()"); chk("response24 no se revierte",pg.evaluate("state.assessment.response24")==2)
    chk("decisión visible en dashboard",pg.evaluate("document.getElementById('decisionBox').textContent.includes('PROGRESAR')"))
    # 10 casos archivo / nuevo caso conserva biblioteca
    pg.evaluate("state.exercises.push({id:'EXZ',nombre:'Custom',patron:'x',region:'hombro',muscles:'',level:'Principiante',stability:'Baja',range:'',restrictions:''})")
    pg.evaluate("newCase()")
    chk("nuevo caso conserva ejercicio custom",pg.evaluate("state.exercises.some(e=>e.id==='EXZ')"))
    chk("caso anterior archivado",pg.evaluate("loadCases().length")==1)
    pg.evaluate("loadCase(loadCases()[0].key)")
    chk("cargar caso restaura nombre",pg.evaluate("val('name')")=="Ana Prueba" and pg.evaluate("state.history.length")>3)
    # 11 informe
    html=pg.evaluate("buildReport()")
    chk("informe incluye protocolo/sesión/24h","Protocolo prescrito" in html and "Última sesión" in html and "Respuesta 24 h" in html)
    # 12 XSS import
    evil={"client":{"name":"<img src=x onerror=window.__x=1>"},"exercises":[{"id":"a');window.__y=1;('","nombre":"<b>n</b>","patron":"","region":"hombro","muscles":"","level":"Principiante","stability":"Baja","range":"","restrictions":""}],"protocol":[{"name":"x","sets":"1\"><img src=x onerror=window.__z=1>","reps":1,"rir":1,"rpe":1,"load":0,"tempo":"","rest":0,"rom":""}],"anthro":[{"weight":"<i>","height":"1","bmi":"abc"}]}
    pg.evaluate("s=>{state=mergeState(JSON.parse(s));renderAll()}",__import__('json').dumps(evil))
    pg.click('.tab[data-tab=matrix]'); pg.click('[data-act=add]'); pg.wait_for_timeout(200)
    chk("sin XSS con JSON malicioso",pg.evaluate("[window.__x,window.__y,window.__z]")==[None,None,None],pg.evaluate("[window.__x,window.__y,window.__z]"))
    # 13 mobile + búsqueda sin acentos
    pg.evaluate("state=mergeState(null);renderAll()"); pg.click('.tab[data-tab=matrix]'); pg.fill("#exerciseSearch","elevacion")
    chk("búsqueda sin acentos",pg.evaluate("document.querySelectorAll('#exerciseGrid .exercise').length")>=2)
    chk("sin errores JS",not errs,errs)
    b.close()
print(len(ok),"ok",len(bad),"fallos",bad)
