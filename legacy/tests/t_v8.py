import json
from playwright.sync_api import sync_playwright
f="/mnt/user-data/outputs/ag-trainer-360-v8.html";ok=[];bad=[]
def chk(n,c,i=""):
    (ok if c else bad).append(n);print(("PASS " if c else "FAIL ")+n,"" if c else i)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(viewport={"width":1280,"height":900}).new_page()
    errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));msgs=[];pg.on("dialog",lambda d:(msgs.append(d.message),d.accept()))
    pg.goto("file://"+f)
    N=pg.evaluate("state.exercises.length");chk("biblioteca extensa (>=120)",N>=120,N)
    chk("ids únicos",pg.evaluate("new Set(state.exercises.map(e=>e.id)).size")==N)
    chk("las 10 regiones con >=4 ejercicios",pg.evaluate("['hombro','columna_lumbar','cadera','rodilla','cervical','torácica','codo','muñeca','tobillo','pie'].every(r=>state.exercises.filter(e=>e.region===r).length>=4)"))
    chk("5 categorías presentes",pg.evaluate("new Set(state.exercises.map(e=>e.cat||'Fuerza')).size")==5)
    pg.click('.tab[data-tab=matrix]')
    chk("tarjetas con pictograma",pg.evaluate("document.querySelectorAll('#exerciseGrid .exercise .picto').length")==N)
    pg.select_option("#exFilterRegion","rodilla");pg.select_option("#exFilterCat","Estabilidad y core")
    chk("filtros región+categoría",0<pg.evaluate("document.querySelectorAll('#exerciseGrid .exercise').length")<15 and "de" in pg.inner_text("#exCount"))
    pg.select_option("#exFilterRegion","");pg.select_option("#exFilterCat","");pg.fill("#exerciseSearch","sentadilla")
    chk("búsqueda",pg.evaluate("document.querySelectorAll('#exerciseGrid .exercise').length")>=5)
    # añadir al protocolo desde la matriz
    pg.fill("#exerciseSearch","");pg.click("#exerciseGrid .exercise:nth-child(1) >> text=Añadir al protocolo")
    chk("añadir se queda en Matriz y avisa",pg.evaluate("document.querySelector('.section.active').id")=="matrix" and pg.is_visible("#toast") and pg.evaluate("state.protocol.length")==1)
    for k in (2,3,4):pg.click(f"#exerciseGrid .exercise:nth-child({k}) >> text=Añadir al protocolo")
    chk("añade varios seguidos",pg.evaluate("state.protocol.length")==4)
    # crear ejercicio con foto y añadir
    pg.click("text=+ Ejercicio");pg.fill("#exName","Mi ejercicio propio");pg.fill("#exPattern","empuje");pg.select_option("#exCat","Movilidad")
    pg.set_input_files("#exImgFile","/home/claude/t/big.png");pg.wait_for_function("document.querySelector('#exImgPrev img')")
    chk("foto subida y reducida a JPEG ≤360px",pg.evaluate("exImgData.startsWith('data:image/jpeg')") and pg.evaluate("new Promise(r=>{const i=new Image();i.onload=()=>r(Math.max(i.width,i.height));i.src=exImgData})")<=360)
    pg.click("#exerciseModal >> text=Guardar ejercicio")
    pg.fill("#exerciseSearch","Mi ejercicio");chk("tarjeta con imagen propia",pg.evaluate("document.querySelectorAll('#exerciseGrid img.exthumb').length")==1)
    pg.click("#exerciseGrid .exercise >> text=Añadir al protocolo")
    ln=pg.evaluate("state.protocol[state.protocol.length-1]")
    chk("ejercicio creado se añade (Movilidad → 2x10, 30 s, tempo 3-1-3-0)",ln["name"]=="Mi ejercicio propio" and ln["sets"]==2 and ln["rest"]==30 and ln["tempo"]=="3-1-3-0",ln)
    # enlace https / http
    pg.click("#exerciseGrid .exercise >> text=Editar");pg.fill("#exImgUrl","http://x.test/a.gif");pg.evaluate("exImgData=null");pg.click("#exerciseModal >> text=Guardar ejercicio")
    chk("http se rechaza",pg.evaluate("state.exercises.find(e=>e.nombre==='Mi ejercicio propio').imgUrl")=="")
    pg.click("#exerciseGrid .exercise >> text=Editar");pg.fill("#exImgUrl","https://ejemplo.test/a.gif");pg.click("#exerciseModal >> text=Guardar ejercicio")
    chk("https se acepta",pg.evaluate("state.exercises.find(e=>e.nombre==='Mi ejercicio propio').imgUrl")=="https://ejemplo.test/a.gif")
    # protocolo: selector directo y edición
    pg.click('.tab[data-tab=protocol]')
    pg.fill("#ppName","Dead bug");pg.click("text=+ Añadir al protocolo")
    chk("añadir desde la pestaña Protocolo",pg.evaluate("state.protocol.some(p=>p.name==='Dead bug')") and pg.evaluate("document.querySelectorAll('#protocolBody tr').length")==pg.evaluate("state.protocol.length"))
    pg.fill("#ppName","no existe");n0=pg.evaluate("state.protocol.length");pg.click("text=+ Añadir al protocolo")
    chk("nombre inexistente avisa",pg.evaluate("state.protocol.length")==n0 and "Elige un ejercicio" in msgs[-1])
    row="#protocolBody tr:first-child"
    for col,val_ in ((2,"5"),(3,"12"),(7,"2-0-2-0"),(8,"75")):
        pg.fill(f"{row} td:nth-child({col}) input",val_);pg.press(f"{row} td:nth-child({col}) input","Tab")
    q=pg.evaluate("state.protocol[0]")
    chk("editar series, reps, tempo y descanso",q["sets"]==5 and q["reps"]==12 and q["tempo"]=="2-0-2-0" and q["rest"]==75,q)
    chk("miniatura en el protocolo",pg.evaluate("document.querySelectorAll('#protocolBody .exthumb').length")>=1)
    # generar: hasta 5 y variados
    pg.evaluate("setVal('region','rodilla');setVal('irritability','Baja');setVal('provoker','');state.protocol=[];generateProtocol()")
    pr=pg.evaluate("state.protocol.map(p=>p.exerciseId)");chk("generar da 5 ejercicios de la región",len(pr)==5 and pg.evaluate("state.protocol.every(p=>state.exercises.find(e=>e.id===p.exerciseId).region==='rodilla')"),pr)
    chk("generar con patrones distintos",pg.evaluate("new Set(state.protocol.map(p=>state.exercises.find(e=>e.id===p.exerciseId).patron)).size")==5)
    # migración de biblioteca
    pg.evaluate("localStorage.setItem(KEY,JSON.stringify({client:{name:'Viejo'},exercises:seedExercises.slice(0,14).map(e=>({...e}))}));")
    pg.reload();chk("usuarios antiguos reciben la biblioteca nueva",pg.evaluate("state.exercises.length")==N and pg.evaluate("state.libVersion")==2)
    pg.evaluate("deleteExercise('EX101')");pg.reload();chk("lo eliminado no reaparece",pg.evaluate("state.exercises.length")==N-1)
    pg.evaluate("setVal('name','Caso A');setVal('dni','9');saveCase();newCase()");chk("casos archivados sin biblioteca (ligero)",pg.evaluate("loadCases()[0].data.exercises.length")==0 and pg.evaluate("state.exercises.length")==N-1)
    # nutrición Colombia
    pg.click('.tab[data-tab=nutrition]')
    chk("tarjeta de alimentos con 4 bloques",pg.evaluate("document.querySelectorAll('#nutrition details').length")==4 and "arepa" in pg.evaluate("document.getElementById('nutrition').textContent").lower() and "aguacate" in pg.evaluate("document.getElementById('nutrition').textContent").lower())
    pg.select_option("#ncProfile","D");chk("perfil deportista fija actividad 1.725",pg.input_value("#ncAct")=="1.725")
    base=dict(ncSex="M",ncAge=30,ncH=175,ncW=80,ncNeck=38,ncWaist=90)
    def calc(prof,ph="man",pct=0):
        pg.select_option("#ncProfile",prof)
        for i,v in base.items():pg.evaluate("([i,v])=>{document.getElementById(i).value=v}",[i,str(v)])
        pg.select_option("#ncPhase",ph);pg.evaluate("([v])=>{document.getElementById('ncPct').value=v}",[str(pct)]);pg.click("text=Calcular");return pg.evaluate("state.nutrition.calc")
    for prof in "SAD":
        r=calc(prof);rows=pg.evaluate("[...document.querySelectorAll('#ncDist tbody tr')].map(t=>[+t.children[1].textContent.replace(/[^0-9]/g,''),+t.children[2].textContent.replace(/[^0-9]/g,'')])")
        chk(f"perfil {prof}: 5 tomas, 100 % y suma ≈ carbohidratos",len(rows)==5 and sum(x[0] for x in rows)==100 and abs(sum(x[1] for x in rows)-r["carbs"])<=3,(rows,r["carbs"]))
    r=calc("D");chk("perfil deportista dentro del rango 5-7 g/kg usa nota de rango","g/kg" in pg.inner_text("#ncDist"))
    r=calc("D","def",25);chk("déficit + deportista avisa 'por debajo'","por debajo del rango" in pg.inner_text("#ncDist"),pg.inner_text("#ncDist")[:200])
    r=calc("S","vol",10);chk("sedentaria + volumen 10 %: dentro del rango (3-4 g/kg)","Dentro del rango" in pg.inner_text("#ncDist"))
    chk("aviso 'por encima' cuando excede el rango","por encima del rango" in pg.evaluate("distHTML({profile:'S',carbs:500,weight:80,protein:150,carbs:500})"))
    chk("informe incluye perfil",r["profile"]=="S" and "Sedentaria" in pg.evaluate("buildReport()"))
    pg.click('.tab[data-tab=nutrition]');m=b.new_context(viewport={"width":390,"height":780}).new_page();m.on("pageerror",lambda e:errs.append(str(e)));m.goto("file://"+f)
    for t in ["matrix","protocol","nutrition"]:
        m.click(f'.tab[data-tab={t}]');chk("móvil sin scroll horizontal: "+t,m.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    chk("sin errores JS",not errs,errs);b.close()
print(len(ok),"ok",len(bad),"fallos",bad)
