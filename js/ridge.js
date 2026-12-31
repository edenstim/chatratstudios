// The opening picture, alive: the cliff photo with a new sky, cloud shadows, chat dust off the ridge
// and layers that shift with the mouse. Day turns to dusk and back by itself, about once a minute. Without WebGL the plain photo stays.
{
  const box = document.querySelector('.scene'), hold = box.querySelector('.hold');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  const gl = !still && cv.getContext('webgl', {alpha: false, antialias: false, powerPreference: 'low-power'});
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R; uniform float T, P, D; uniform vec2 M; uniform vec4 V;
uniform sampler2D A, S, F;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 day(vec3 a,vec3 b,vec3 c){return P<.5?mix(a,b,smoothstep(0.,.5,P)):mix(b,c,smoothstep(.5,1.,P));}
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  vec2 uv=(px-V.xy)/V.zw;                       // place in the photo, 0..1
  float asp=V.z/V.w;
  // layers: far things move little, the branches in front move most
  vec2 push=vec2(M.x*.012,M.y*.007+P*.05);
  float d=texture2D(F,uv).r;
  vec2 q=uv-push*(d-.3)*1.6;
  d=texture2D(F,q).r; q=uv-push*(d-.3)*1.6;
  float near=smoothstep(.62,.95,d);             // the bush sways a little
  q.x+=near*.0016*sin(T*.9+uv.y*5.+uv.x*9.);
  q.y+=P*.035;
  vec3 ph=texture2D(A,q).rgb; float sky=texture2D(S,q).r; vec3 fl=texture2D(F,q).rgb;
  vec2 w=vec2(q.x*asp,q.y);
  // sky
  float hz=clamp(px.y/(V.y+.86*V.w),0.,1.);
  vec3 top=day(vec3(.55,.63,.80),vec3(.38,.40,.60),vec3(.06,.09,.17));
  vec3 low=day(vec3(.93,.91,.94),vec3(.98,.72,.50),vec3(.34,.25,.30));
  vec3 c=mix(top,low,pow(hz,.62));
  vec2 cp=vec2(uv.x*asp*1.1-T*.006,uv.y*3.4+P*.12);
  float cl=fbm(cp+fbm(cp*1.7+T*.004)*.9); cl=smoothstep(.30,.68,cl);
  vec3 cc=day(vec3(.985,.965,.97),vec3(1.,.80,.62),vec3(.30,.24,.31));
  c=mix(c,cc,cl*.78);
  vec2 sg=px/D/26., si=floor(sg); vec2 so=vec2(h(si+.37),h(si.yx+5.13)); float sr=h(si*1.73+2.9);
  float st=step(.45,sr)*smoothstep(1.5+sr,.3,length((fract(sg)-.1-.8*so)*26.)); c+=st*sr*smoothstep(.6,1.,P)*(1.-cl)*(1.-hz)*(.65+.35*sin(T*1.3+sr*40.));
  vec2 sp=vec2(.93*asp,.30+P*.42); float sd=distance(vec2(uv.x*asp,uv.y),sp);
  c+=day(vec3(.10,.09,.06),vec3(.55,.30,.10),vec3(.10,.04,.03))*exp(-sd*2.4);
  // ground: slow cloud shadows, warm light, then dusk
  float sh=fbm(vec2(w.x*1.25-T*.032,w.y*1.5+w.x*.35-T*.008)); sh=smoothstep(.36,.62,sh);
  float lum=dot(ph,vec3(.3,.59,.11));
  vec3 lit=ph*day(vec3(1.06,1.03,.97),vec3(1.16,.88,.62),vec3(.34,.33,.46));
  vec3 dim=ph*day(vec3(.60,.63,.73),vec3(.52,.42,.46),vec3(.24,.25,.38));
  vec3 g=mix(dim,lit,sh*(.35+.65*smoothstep(.12,.5,lum)));
  c=mix(g,c,sky);
  // dust lifting off the slope and the ridge line
  vec2 dp=vec2(w.x*2.6-T*.11,w.y*5.2+T*.012-w.x*2.0);
  float du=fbm(dp+vec2(0.,fbm(dp*.8-T*.03)*1.4)); du+=(n(dp*7.+vec2(T*.5,0.))-.5)*.16;
  float gust=.45+.55*smoothstep(.3,.7,n(vec2(T*.09-w.x*.5,3.)));
  float ridge=sky*smoothstep(.06,.80,fl.g);
  float slope=(1.-sky)*smoothstep(.25,.95,q.y)*.55;
  float a=smoothstep(.40,.74,du)*(ridge*2.4+slope)*gust;
  vec3 dc=day(vec3(.86,.80,.73),vec3(.98,.76,.55),vec3(.30,.27,.33));
  c=mix(c,dc,min(a*.75,.52));
  // single grains blowing past
  for(int i=0;i<3;i++){float k=float(i),z=26.+k*17.; vec2 g2=vec2(w.x-T*(.10-.022*k),w.y*1.+T*.016+.02*sin(w.x*6.+T+k));
    vec2 id=floor(g2*z),f=fract(g2*z)-.5; float r=h(id+k*7.); vec2 o=(vec2(h(id+3.),h(id+9.))-.5)*.7;
    float m=step(.86,r)*smoothstep(.075,.0,length((f-o)*vec2(.42,1.3))); c=mix(c,dc*mix(1.05,.72,sky*(1.-P)),m*.6*gust*(ridge*1.6+(1.-sky)*.8));}
  c+=(h(px+fract(T))-.5)*.012;
  gl_FragColor=vec4(c,1.);
}`;
  const tex = (i, src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      ok(); }; im.onerror = no; im.src = (window.ridgeData || {})[src] || src; });
  const start = async () => {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    await Promise.all([tex(0, 'img/ridge.webp'), tex(1, 'img/ridge-sky.webp'), tex(2, 'img/ridge-field.webp')]);
    const u = {}; for (const k of ['R', 'T', 'P', 'D', 'M', 'V', 'A', 'S', 'F']) u[k] = gl.getUniformLocation(pr, k);
    gl.uniform1i(u.A, 0); gl.uniform1i(u.S, 1); gl.uniform1i(u.F, 2);
    const IW = 1920, IH = 1470; let D = 1, on = true, last = 0, mx = 0, my = 0, tx = 0, ty = 0, slow = 0, cap = 1, held = false, clock = 0, from = 0, to = 1;
    const size = () => { const w = box.clientWidth, h = box.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5, 1920 / w) * cap;
      cv.width = Math.round(w * D); cv.height = Math.round(h * D); gl.viewport(0, 0, cv.width, cv.height); };
    const draw = t => {
      const W = cv.width, H = cv.height, s1 = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
      const c = clock % 58, p = from + (to - from) * (s1(14, 28, c) - s1(44, 58, c)); // day, dusk, night and back, in seconds
      // wide: the photo fills the box. Tall: the right part of the ridge sits at the bottom, sky above for the words
      const tall = W / H < 1, s = tall ? W / .66 / IW : Math.max(W / IW, H / IH) * 1.03, w = IW * s, hh = IH * s;
      box.classList.toggle('dark', p > .36);
      const x = tall ? -(w - W) * .80 : (W - w) * .5, y = tall ? Math.max(H * 1.05 - hh, H * .3) : -.012 * hh;
      gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, 40 + clock); gl.uniform1f(u.P, p); gl.uniform1f(u.D, D);
      mx += (tx - mx) * .05; my += (ty - my) * .05; gl.uniform2f(u.M, mx, my); gl.uniform4f(u.V, x, y, w, hh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    // a color scheme can keep the opening at a time of day of its own (--from and --to, 0 is day and 1 is night)
    const look = () => { const c = getComputedStyle(document.documentElement), n = (k, d) => { const v = parseFloat(c.getPropertyValue(k)); return isNaN(v) ? d : v; }; from = n('--from', 0); to = n('--to', 1); draw(last); };
    addEventListener('look', look); size(); look(); box.prepend(cv); box.classList.add('live');
    hold.hidden = false; hold.setAttribute('aria-label', 'Pause the moving picture'); hold.addEventListener('click', () => { held = !held; hold.textContent = held ? 'Play' : 'Pause'; hold.setAttribute('aria-label', hold.textContent + ' the moving picture'); });
    new ResizeObserver(() => { size(); draw(last); }).observe(box);
    new IntersectionObserver(e => { on = e[0].isIntersecting; }).observe(box);
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, {passive: true});
    const loop = t => { requestAnimationFrame(loop); if (!on || held || document.hidden || t - last < 24) return;
      // a slow graphics chip gets a smaller picture instead of a jerky one
      if (last && t - last > 60 && t - last < 400) { if (++slow > 12 && cap > .5) { cap -= .25; slow = 0; size(); } } else slow = Math.max(0, slow - .5);
      clock += Math.min(.1, (t - last) / 1000); last = t; draw(t); };
    requestAnimationFrame(loop);
    window.__ridge = s => { clock = s; draw(last); };
  };
  if (gl) start().catch(e => console.warn('The opening stays a still picture:', e.message));
}
