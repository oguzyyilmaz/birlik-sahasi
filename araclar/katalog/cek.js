// her model için sahada bir kare çeker: node cek.js <paket: ayr|basit|2b> <çıkış klasörü>
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');const R='/home/claude/birlik-sahasi';
const mt=f=>({'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png'}[path.extname(f)]||'application/octet-stream');
const [PK,OUT]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});const L=JSON.parse(fs.readFileSync(__dirname+'/liste_tam.json'));
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':mt(f)});r.end(b)})}).listen(8160+{ayr:0,basit:1,'2b':2}[PK]);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:560,height:420},deviceScaleFactor:1});await c.route('**fonts.g**',r=>r.abort());
const p=await c.newPage();p.on('pageerror',e=>console.log('HATA',e.message));
await p.goto(`http://localhost:${8160+{ayr:0,basit:1,'2b':2}[PK]}/${PK==='ayr'?'':'?paket='+PK}`);await p.waitForFunction(()=>window.__saha&&!document.getElementById('yuk'),null,{timeout:90000});
await p.evaluate(()=>{for(const e of document.querySelectorAll('#ust,#pad,#pan,#kaynak,#bil,#menu,#ayar'))e.style.display='none';try{localStorage.clear()}catch{}});
const ADIM=6;let n=0;
for(let i=0;i<L.length;i+=ADIM){const B=L.slice(i,i+ADIM).filter(x=>!fs.existsSync(`${OUT}/${String(L.indexOf(x)).padStart(3,'0')}.jpg`));if(!B.length)continue;
  await p.evaluate(async ([B,PK2])=>{const H=window.__saha;H.S.length=0;B.forEach((u,j)=>{const t=H.TUR[u.k];if(t)t.y=0;H.S.push({id:j+1,t:u.k,f:PK2==='2b'?1:0,x:j*500,z:40,g:PK2==='2b'?38:200,k:0,s:0,gd:0,kd:0,sd:0,rd:0})});H.seci(null);
    await Promise.all(B.flatMap(u=>Object.values(H.TUR[u.k]?.f||{}).map(f=>H.model(f).catch(()=>{}))));H.kirlet()},[B,PK]);
  for(let j=0;j<B.length;j++){const u=B[j],R_=Math.max(u.L,u.W,u.H*1.2,.25),d=R_ < 1.3 ? R_ * 3 + .6 : R_*(PK==='2b'?2.1:1.7)+3;
    await p.evaluate(([x,d,pt])=>{const H=window.__saha,C=H.V.cam;H.hedef.x=x;H.hedef.z=40;H.hedef.d=d;C.x=x;C.z=40;C.d=d;C.pitch=pt;C.yaw=-.65;H.kirlet()},[j*500,d,PK==='2b'?1.25:.5]);
    await p.waitForTimeout(450);await p.screenshot({path:`${OUT}/${String(L.indexOf(u)).padStart(3,'0')}.jpg`,type:'jpeg',quality:86});n++;}
  if(i%60===0)console.log(PK,i);}
console.log('bitti',PK,n);await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)});
