/* WebGL2 çizimi: zemin, katı parçalar, gölgeler ve "içi boş" parçalar: hasarlı ve imha olan parça kendi renginde, yarı saydam (hasarlı %60, imha %10) ve koyu çerçeveli */
const M4 = {
  carp(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  don(e, t, x, y, z) { const c = Math.cos(t), s = Math.sin(t); if (e === 'x') return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, x, y, z, 1]); if (e === 'z') return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x, y, z, 1]); return M4.donY(t, x, y, z); },
  donY(t, x, y, z) { const c = Math.cos(t), s = Math.sin(t); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]); }
};
class Cizim {
  constructor(cv) {
    this.cv = cv; const g = this.g = cv.getContext('webgl2', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: false });
    if (!g) throw new Error('webgl2');
    this.cam = { x: 0, z: 0, yaw: -.6, pitch: .62, d: 40 }; this.kay = [0, 0]; this.mod = {};
    const H = '#version 300 es\nprecision highp float;\n';
    this.kati = this.prog(H + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;uniform mat4 VP,M;uniform vec3 T;uniform float golge,saydam;out vec3 N,C,W;out float F,Y;
void main(){vec4 q=M*vec4(p,1.);if(golge>.5){float h=max(q.y,0.);q=vec4(q.x+h*.42,.04,q.z+h*.26,1.);}N=mat3(M)*n;Y=q.y;W=q.xyz;F=saydam>.5?c.a:1.;C=mix(c.rgb,T*(.44+.30*c.a),T.x<0.||saydam>.5?0.:step(.1,c.a));gl_Position=VP*q;}`,
      H + `in vec3 N,C,W;in float F,Y;uniform float golge,alfa,kes;uniform vec4 boya,kabuk;uniform vec3 goz;out vec4 o;void main(){if(Y<kes)discard;if(golge>.5){o=vec4(.05,.09,.04,.40);return;}vec3 n=normalize(N);float d=max(dot(n,normalize(vec3(-.5,.8,-.3))),0.),h=.5+.5*n.y;
vec3 c=C*(.46+.34*h+.66*d)+pow(d,14.)*.08;o=vec4(mix(c,boya.rgb,boya.a),alfa*F);if(kabuk.a>0.){float k=(.3+.7*pow(1.-abs(dot(n,normalize(goz-W))),1.3))*kabuk.a;o=vec4(mix(o.rgb,kabuk.rgb,k),max(o.a,k));}}`);
    this.cizgi = this.prog(H + `layout(location=0)in vec2 k;layout(location=1)in vec3 a;layout(location=2)in vec3 b;uniform mat4 VP,M;uniform vec2 ek;uniform float kal;out float Y;
void main(){Y=mix((M*vec4(a,1.)).y,(M*vec4(b,1.)).y,k.x);vec4 p=VP*M*vec4(a,1.),q=VP*M*vec4(b,1.);if(p.w<.2)p=mix(p,q,clamp((.2-p.w)/(q.w-p.w),0.,1.));if(q.w<.2)q=mix(q,p,clamp((.2-q.w)/(p.w-q.w),0.,1.));
vec2 s=(q.xy/q.w-p.xy/p.w)*ek;float l=length(s);s=l>1e-4?s/l:vec2(1,0);vec4 r=k.x<.5?p:q;r.xy+=vec2(-s.y,s.x)*k.y*kal/ek*r.w;r.z-=.0004*r.w;gl_Position=r;}`,
      H + `in float Y;uniform float kes;uniform vec4 renk;out vec4 o;void main(){if(Y<kes)discard;o=renk;}`);
    this.zemin = this.prog(H + `layout(location=0)in vec2 k;uniform mat4 VP;uniform vec2 C;out vec2 w;void main(){w=C+k*900.;gl_Position=VP*vec4(w.x,0.,w.y,1.);}`,
      H + `in vec2 w;uniform float T,kiyi,termal;uniform vec2 C;uniform vec3 S;uniform vec3 sr;uniform float menzil;out vec4 o;
float h(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.)*.08;}
float cz(float a,float b){float d=abs(fract(w.x/a-.5)-.5)*a,e=abs(fract(w.y/a-.5)-.5)*a;vec2 f=fwidth(w);return max(1.-smoothstep(b*.5,b*.5+f.x*1.3,d),1.-smoothstep(b*.5,b*.5+f.y*1.3,e))*clamp(.22*a/max(f.x,f.y)-.3,0.,1.);}
void main(){float f=fb(w*.035),f2=fb(w*.035+vec2(.10,-.08));vec3 k=mix(vec3(.83,.76,.55),vec3(.60,.65,.40),smoothstep(.34,.66,f));k*=1.+(f-f2)*1.9;k*=.95+.10*ns(w*1.7);
k=mix(k,k*.80,cz(10.,.05)*.45);k=mix(k,k*.62,cz(50.,.16)*.6);
float c=kiyi+(ns(vec2(w.x*.03,2.))-.5)*14.,d=c-w.y;vec3 s=mix(vec3(.30,.66,.66),vec3(.06,.36,.43),smoothstep(0.,70.,d));s+=.035*smoothstep(.6,.95,sin(d*.45-T*.8+ns(w*.06)*5.)*.5+.5)*(1.-smoothstep(10.,60.,d));s+=.05*(ns(w*.35+T*.15)-.5);
k=mix(k,vec3(.93,.87,.68),smoothstep(-9.,0.,d));vec3 r=mix(k,s,smoothstep(-.4,.6,d));r=mix(r,vec3(.97,.97,.90),(1.-smoothstep(.3,1.4,abs(d+sin(T*.6)*.5)))*.7);
if(S.z>0.){float q=distance(w,S.xy),a=fwidth(q);float e=abs(q-S.z);r=mix(r,sr,1.-smoothstep(S.z*.018,S.z*.018+a*1.5,e));r=mix(r,sr,.10*step(q,S.z));}
r=mix(r,vec3(.043,.27,.32),smoothstep(menzil*.55,menzil,distance(w,C)));r=mix(r,vec3(dot(r,vec3(.3,.5,.2))*.26+.03),termal);o=vec4(r,1.);}`);
    this.kare = g.createVertexArray(); g.bindVertexArray(this.kare); this.tampon(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.uc = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.uc); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), g.STATIC_DRAW); g.bindVertexArray(null);
  }
  tampon(t, v) { const g = this.g, b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, v, g.STATIC_DRAW); return b; }
  prog(v, f) {
    const g = this.g, p = g.createProgram(), u = {};
    for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); }
    g.linkProgram(p); for (let i = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i--;) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); } return { p, u };
  }
  ekle(ad, buf) { // modeli ekran kartına yükler; kenar çizgileri ilk hasarda hesaplanır
    const g = this.g, m = GLB.coz(buf);
    for (const q of m) for (const k of ['kati', 'saydam']) {
      const p = q[k]; if (!p) continue; p.vao = g.createVertexArray(); g.bindVertexArray(p.vao);
      this.tampon(g.ARRAY_BUFFER, p.P); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0);
      this.tampon(g.ARRAY_BUFFER, p.N); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 0, 0);
      this.tampon(g.ARRAY_BUFFER, p.C); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.UNSIGNED_BYTE, true, 0, 0);
      this.tampon(g.ELEMENT_ARRAY_BUFFER, p.I); p.n = p.I.length; p.N = p.C = null; g.bindVertexArray(null); if (k === 'saydam') p.P = p.I = null;
    }
    this.mod[ad] = m;
  }
  kenarHazirla(q) {
    const g = this.g, p = q.kati, E = GLB.kenarlar(p.P, p.KI || p.I, Math.max(...[0, 1, 2].map(i => q.hi[i] - q.lo[i]))); p.P = p.I = p.KI = null;
    p.kvao = g.createVertexArray(); g.bindVertexArray(p.kvao); g.bindBuffer(g.ARRAY_BUFFER, this.uc); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.tampon(g.ARRAY_BUFFER, E); for (const [l, o] of [[1, 0], [2, 12]]) { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 3, g.FLOAT, false, 24, o); g.vertexAttribDivisor(l, 1); } p.kn = E.length / 6; g.bindVertexArray(null);
  }
  kamera(W, H) {
    const C = this.cam, cp = Math.cos(C.pitch), sp = Math.sin(C.pitch), cy = Math.cos(C.yaw), sy = Math.sin(C.yaw), t = Math.tan(C.gor || .36) / (C.zoom || 1), a = W / H, n = Math.max(.05, C.d * .03), f = C.d + 1400;
    const R = [cy, 0, -sy], F = [-sy * cp, -sp, -cy * cp], U = [-sy * sp, cp, -cy * sp], e = [C.x - F[0] * C.d, (C.y || 0) - F[1] * C.d, C.z - F[2] * C.d]; this.goz = e; this.R = R; this.U = U; this.F = F; this.t = t; this.a = a;
    const nokta = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
    const V = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, nokta(R), nokta(U), -nokta(F), 1]);
    this.VP = M4.carp(new Float32Array([1 / (t * a), 0, 0, 0, 0, 1 / t, 0, 0, -this.kay[0], -this.kay[1], -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]), V);
  }
  ekran(x, y, z) { const V = this.VP, w = V[3] * x + V[7] * y + V[11] * z + V[15]; return [(.5 + .5 * (V[0] * x + V[4] * y + V[8] * z + V[12]) / w) * this.cw, (.5 - .5 * (V[1] * x + V[5] * y + V[9] * z + V[13]) / w) * this.ch, w]; }
  isin(px, py) { const u = (px / this.cw * 2 - 1 - this.kay[0]) * this.t * this.a, v = (1 - py / this.ch * 2 - this.kay[1]) * this.t; return [0, 1, 2].map(i => this.F[i] + this.R[i] * u + this.U[i] * v); }
  yer(px, py, y = 0) { const d = this.isin(px, py); if (d[1] > -.03) return null; const k = (y - this.goz[1]) / d[1]; return [this.goz[0] + d[0] * k, this.goz[2] + d[2] * k]; }
  // parcalar: [{m,M,renk,durum,id,ust,kes}]  durum 0 sağlam, 1 hasarlı, 2 imha, 3 içi boş (yalnız çerçeve); kes: bu yüksekliğin altı çizilmez (su)
  ciz(parcalar, s) {
    const g = this.g, W = this.cv.width, H = this.cv.height; this.kamera(W, H);
    g.viewport(0, 0, W, H); s.termal ? g.clearColor(.05, .05, .06, 1) : g.clearColor(.043, .27, .32, s.zemin === false ? 0 : 1); g.clearStencil(0); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.CULL_FACE);
    if (s.zemin !== false) {
      const Z = this.zemin; g.useProgram(Z.p); g.uniformMatrix4fv(Z.u.VP, false, this.VP); g.uniform2f(Z.u.C, this.cam.x, this.cam.z); g.uniform1f(Z.u.termal, s.termal ? 1 : 0); g.uniform1f(Z.u.T, s.T); g.uniform1f(Z.u.kiyi, s.kiyi); g.uniform1f(Z.u.menzil, 320 + this.cam.d * 3.2); g.uniform3fv(Z.u.S, s.secim || [0, 0, 0]); g.uniform3fv(Z.u.sr, s.secimRenk || [1, 1, 1]);
      g.bindVertexArray(this.kare); g.depthMask(false); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.depthMask(true);
    }
    const K = this.kati, L = this.cizgi, kati = parcalar.filter(p => !p.durum && p.m.kati), bos = parcalar.filter(p => p.durum && p.m.kati), saydam = parcalar.filter(p => p.m.saydam);
    const dolgu = p => { g.uniformMatrix4fv(K.u.M, false, p.M); g.uniform1f(K.u.kes, p.kes ?? -1e6); g.bindVertexArray(p.m.kati.vao); g.drawElements(g.TRIANGLES, p.m.kati.n, g.UNSIGNED_INT, 0); };
    g.useProgram(K.p); g.uniformMatrix4fv(K.u.VP, false, this.VP); g.uniform4f(K.u.boya, 0, 0, 0, 0); g.uniform1f(K.u.alfa, 1); g.uniform1f(K.u.saydam, 0); g.uniform4f(K.u.kabuk, 0, 0, 0, 0); g.uniform3fv(K.u.goz, this.goz);
    if (s.zemin !== false && !s.termal) { g.uniform1f(K.u.golge, 1); g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); g.enable(g.STENCIL_TEST); g.stencilFunc(g.EQUAL, 0, 255); g.stencilOp(g.KEEP, g.KEEP, g.INCR); g.depthMask(false); for (const p of kati) dolgu(p); g.depthMask(true); g.disable(g.STENCIL_TEST); g.disable(g.BLEND); }
    g.uniform1f(K.u.golge, 0); for (const p of kati) { if (s.termal) p.soguk ? g.uniform4f(K.u.boya, .1, .1, .1, .78) : g.uniform4f(K.u.boya, .97, .97, .93, .84); g.uniform3fv(K.u.T, p.renk); dolgu(p); } g.uniform4f(K.u.boya, 0, 0, 0, 0); // termal: sıcak birlikler beyaz, soğuk yapılar koyu
    // içi boş parçalar: arkadan öne, önce arka kenarlar, sonra derinlik, saydam dolgu ve ön kenarlar
    for (const p of bos) p.uz = Math.hypot(p.M[12] - this.goz[0], p.M[13] - this.goz[1], p.M[14] - this.goz[2]) - (p.ust ? .01 : 0);
    const gr = {}; for (const p of bos) gr[p.id] = Math.min(gr[p.id] ?? 1e9, p.uz);
    bos.sort((a, b) => gr[b.id] - gr[a.id] || (a.ust ? 1 : 0) - (b.ust ? 1 : 0));
    g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1, 1);
    for (const p of bos) {
      if (!p.m.kati.kvao) this.kenarHazirla(p.m);
      const c = [.07, .08, .07], al = p.durum === 3 ? 0 : p.durum === 2 ? s.opakI ?? .1 : s.opak ?? .6, net = Math.max(.25, Math.min(1, H / s.dpr / (2 * this.t) / Math.max(p.uz, 1) / 20)); // uzakta çizgiler incelir
      const kenar = (al, kal) => { g.useProgram(L.p); g.uniformMatrix4fv(L.u.VP, false, this.VP); g.uniformMatrix4fv(L.u.M, false, p.M); g.uniform2f(L.u.ek, W / 2, H / 2); g.uniform1f(L.u.kal, kal * s.dpr); g.uniform1f(L.u.kes, p.kes ?? -1e6); g.uniform4f(L.u.renk, c[0], c[1], c[2], al); g.bindVertexArray(p.m.kati.kvao); g.depthMask(false); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, p.m.kati.kn); g.depthMask(true); };
      g.enable(g.BLEND); kenar(.16 * net, .35);
      g.useProgram(K.p); g.disable(g.BLEND); g.colorMask(false, false, false, false); dolgu(p); g.colorMask(true, true, true, true);
      g.enable(g.BLEND); g.uniform3fv(K.u.T, p.renk); g.uniform4f(K.u.boya, 0, 0, 0, 0); g.uniform1f(K.u.alfa, al); g.uniform4f(K.u.kabuk, 0, 0, 0, 0); if (al > 0) dolgu(p); // hasarlı ve imha: kendi rengi, yalnız opaklık farklı; 3: içi boş, yalnız çerçeve (hasarlı kule ve silah)
      kenar(.2 + .75 * net, .35 + .3 * net);
    }
    g.disable(g.POLYGON_OFFSET_FILL);
    if (saydam.length) { // sis, duman, alan zeminleri
      g.useProgram(K.p); g.enable(g.BLEND); g.depthMask(false); g.uniform1f(K.u.saydam, 1); g.uniform4f(K.u.kabuk, 0, 0, 0, 0); g.uniform1f(K.u.golge, 0); g.uniform4f(K.u.boya, 0, 0, 0, 0); g.uniform3f(K.u.T, -1, 0, 0); g.uniform1f(K.u.kes, -1e6);
      for (const p of saydam) { g.uniform1f(K.u.alfa, p.durum === 2 ? s.opakI ?? .1 : p.durum ? s.opak ?? .6 : 1); g.uniformMatrix4fv(K.u.M, false, p.M); g.bindVertexArray(p.m.saydam.vao); g.drawElements(g.TRIANGLES, p.m.saydam.n, g.UNSIGNED_INT, 0); }
      g.depthMask(true);
    }
    g.disable(g.BLEND); g.bindVertexArray(null);
  }
}
