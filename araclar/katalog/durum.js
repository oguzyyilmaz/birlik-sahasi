// her temsilci sembol için dost/düşman × sağlam/hasarlı/imha karesi: node durum.js <çıkış> [sınır]
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');const R='/home/claude/birlik-sahasi';
const mt=f=>({'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png'}[path.extname(f)]||'application/octet-stream');
const [OUT,SINIR]=process.argv.slice(2);fs.mkdirSync(OUT,{recursive:true});const L=JSON.parse(fs.readFileSync(R+'/araclar/katalog/liste_tam.json'));let T=JSON.parse(fs.readFileSync(__dirname+'/temsil.json'));if(SINIR)T=T.slice(0,+SINIR);const YR=JSON.parse(fs.readFileSync(__dirname+'/yaricap.json'));
const DUR=JSON.parse(process.env.DUR||'[[0,0,0],[0,0,1],[0,1,0],[0,2,1]]');if(process.env.T)T=JSON.parse(process.env.T);
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':mt(f)});r.end(b)})}).listen(8170);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:300,height:300},deviceScaleFactor:1});await c.route('**fonts.g**',r=>r.abort());await c.route('**accounts.g**',r=>r.abort());
const p=await c.newPage();p.on('pageerror',e=>console.log('HATA',e.message));
await p.goto('http://localhost:8170/?paket=2b');await p.waitForFunction(()=>window.__saha&&!document.getElementById('yuk'),null,{timeout:90000});
await p.evaluate(()=>{for(const e of document.querySelectorAll('#ust,#pad,#pan,#kaynak,#bil,#menu,#ayar'))e.style.display='none';try{localStorage.clear()}catch{}});
for(const i of T){const u=L[i];if(fs.existsSync(`${OUT}/${String(i).padStart(3,"0")}_${DUR.length-1}.jpg`))continue;
  await p.evaluate(async ([u,DUR])=>{const H=window.__saha;H.S.length=0;const t=H.TUR[u.k];if(t)t.y=0;DUR.forEach(([f,gd,kd],j)=>H.S.push({id:j+1,t:u.k,f,x:j*500,z:40,g:0,k:0,s:0,gd,kd:kd??gd,sd:kd??gd,rd:gd}));H.seci(null);
    await Promise.all(Object.values(H.TUR[u.k]?.f||{}).map(f=>H.model(f).catch(()=>{})));H.kirlet()},[u,DUR]);
  const d=Math.max(YR[i],.3)*(/zpt|ZIRH|ARMOR|Zırh|Aktan/i.test(u.k)?3.6:3)+.3;
  for(let j=0;j<DUR.length;j++){await p.evaluate(([x,d])=>{const H=window.__saha,C=H.V.cam;H.hedef.x=x;H.hedef.z=40;H.hedef.d=d;C.x=x;C.z=40;C.d=d;C.pitch=1.5;C.yaw=0;H.kirlet()},[j*500,d]);
    await p.waitForTimeout(350);await p.screenshot({path:`${OUT}/${String(i).padStart(3,'0')}_${j}.jpg`,type:'jpeg',quality:85});}
}
console.log('bitti',T.length);await b.close();s.close()})();
