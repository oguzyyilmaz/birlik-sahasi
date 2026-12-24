// en küçük Nostr rölesi: EVENT iletisini öteki herkese yayar
const http=require('http'),crypto=require('crypto');const S=new Set();
const gonder=(s,t)=>{const b=Buffer.from(t);let h;if(b.length<126)h=Buffer.from([0x81,b.length]);else if(b.length<65536){h=Buffer.alloc(4);h[0]=0x81;h[1]=126;h.writeUInt16BE(b.length,2)}else{h=Buffer.alloc(10);h[0]=0x81;h[1]=127;h.writeBigUInt64BE(BigInt(b.length),2)}try{s.write(Buffer.concat([h,b]))}catch{}};
http.createServer().on('upgrade',(q,s)=>{const k=crypto.createHash('sha1').update(q.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
 s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+k+'\r\n\r\n');S.add(s);let buf=Buffer.alloc(0);
 s.on('data',d=>{buf=Buffer.concat([buf,d]);for(;;){if(buf.length<2)break;const op=buf[0]&15;let n=buf[1]&127,o=2;if(n===126){if(buf.length<4)break;n=buf.readUInt16BE(2);o=4}else if(n===127){if(buf.length<10)break;n=Number(buf.readBigUInt64BE(2));o=10}
  if(buf.length<o+4+n)break;const m=buf.slice(o,o+4),p=Buffer.from(buf.slice(o+4,o+4+n));for(let i=0;i<n;i++)p[i]^=m[i&3];buf=buf.slice(o+4+n);
  if(op===8){s.end();S.delete(s);return}if(op!==1)continue;let a;try{a=JSON.parse(p.toString())}catch{continue}
  if(a[0]==='EVENT'){const t=JSON.stringify(['EVENT','o',a[1]]);for(const x of S)if(x!==s)gonder(x,t);gonder(s,JSON.stringify(['OK',a[1].id,true,'']))}}});
 s.on('close',()=>S.delete(s));s.on('error',()=>S.delete(s));}).listen(8790,()=>console.log('röle 8790'));
