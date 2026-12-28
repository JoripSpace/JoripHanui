// 한의원 메인 화면: 물에 번지는 먹. 글씨가 먹으로 풀렸다가 다시 모이고, 저은 자리에 진료실 사진이 드러난다.
const $=s=>document.querySelector(s)
const SIM=144,PRESSURE_STEPS=12,INTRO=2.6
// 큰 화면에서도 그리는 점의 수를 묶어 내장그래픽에서 끊기지 않게 한다.
const MAX_PIXELS=1.5e6,INK_WIDTH=1100,SLOW=38,LEVELS=[1,.72,.5]
const hero=$('.hero'),canvas=$('#scene'),heading=$('.hero h1'),lead=$('#lead'),words=$('#words')

const VERTEX=`#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`
const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 uv;out vec4 o;uniform vec2 texel;uniform float dt,aspect,time;`
const NOISE=`
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+7.1;a*=.5;}return v;}`
const SHADERS={
 push:`uniform sampler2D src;uniform vec2 at,from;uniform vec3 add;uniform float size;
  void main(){vec2 a=(uv-from)*vec2(aspect,1.),b=(at-from)*vec2(aspect,1.);float h=clamp(dot(a,b)/max(dot(b,b),1e-6),0.,1.);
  float d=length(a-b*h);o=texture(src,uv)+vec4(add*exp(-d*d/size),0.);}`,
 burst:`uniform sampler2D src;uniform vec2 at;uniform float size,power;
  void main(){vec2 d=(uv-at)*vec2(aspect,1.);float r=length(d);o=texture(src,uv)+vec4(d/max(r,1e-4)*power*exp(-r*r/size),0.,0.);}`,
 curl:`uniform sampler2D vel;void main(){float l=texture(vel,uv-vec2(texel.x,0)).y,r=texture(vel,uv+vec2(texel.x,0)).y,b=texture(vel,uv-vec2(0,texel.y)).x,t=texture(vel,uv+vec2(0,texel.y)).x;o=vec4(.5*(r-l-t+b),0,0,1);}`,
 swirl:`uniform sampler2D vel,curl;uniform float drift;${NOISE}
  void main(){float l=texture(curl,uv-vec2(texel.x,0)).x,r=texture(curl,uv+vec2(texel.x,0)).x,b=texture(curl,uv-vec2(0,texel.y)).x,t=texture(curl,uv+vec2(0,texel.y)).x,c=texture(curl,uv).x;
  vec2 f=.5*vec2(abs(t)-abs(b),abs(r)-abs(l));f/=length(f)+1e-4;f*=22.*c;f.y*=-1.;
  vec2 v=texture(vel,uv).xy+f*dt;vec2 q=uv*vec2(aspect,1.)*2.2;float e=.02;
  float n=fbm(q+time*.05);v+=drift*dt*vec2(fbm(q+vec2(0,e)+time*.05)-n,-(fbm(q+vec2(e,0)+time*.05)-n))/e;
  o=vec4(clamp(v,-900.,900.),0,1);}`,
 divergence:`uniform sampler2D vel;void main(){vec2 c=texture(vel,uv).xy;float l=texture(vel,uv-vec2(texel.x,0)).x,r=texture(vel,uv+vec2(texel.x,0)).x,b=texture(vel,uv-vec2(0,texel.y)).y,t=texture(vel,uv+vec2(0,texel.y)).y;
  if(uv.x<texel.x)l=-c.x;if(uv.x>1.-texel.x)r=-c.x;if(uv.y<texel.y)b=-c.y;if(uv.y>1.-texel.y)t=-c.y;o=vec4(.5*(r-l+t-b),0,0,1);}`,
 pressure:`uniform sampler2D prs,div;void main(){o=vec4((texture(prs,uv-vec2(texel.x,0)).x+texture(prs,uv+vec2(texel.x,0)).x+texture(prs,uv-vec2(0,texel.y)).x+texture(prs,uv+vec2(0,texel.y)).x-texture(div,uv).x)*.25,0,0,1);}`,
 project:`uniform sampler2D prs,vel;void main(){vec2 g=vec2(texture(prs,uv+vec2(texel.x,0)).x-texture(prs,uv-vec2(texel.x,0)).x,texture(prs,uv+vec2(0,texel.y)).x-texture(prs,uv-vec2(0,texel.y)).x);o=vec4(texture(vel,uv).xy-.5*g,0,1);}`,
 carry:`uniform sampler2D vel,src;uniform float fade;void main(){o=texture(src,uv-dt*texture(vel,uv).xy*texel)/(1.+fade*dt);}`,
 // 종이 결(r)과 번짐 테두리(g)는 크기가 바뀔 때 한 번만 굽는다.
 paper:`${NOISE}void main(){vec2 q=uv*vec2(aspect,1.);o=vec4(fbm(q*vec2(210.,34.))*.5+fbm(q*70.)*.5,fbm(q*3.4+3.),0,1);}`,
 // r: 글씨 먹, g: 사진이 드러나는 물기, b: 떨어뜨린 약재 물감
 ink:`uniform sampler2D vel,src,word,paper;uniform vec2 simTexel,pool,poolSize;uniform float gather,wet;
  void main(){vec2 v=texture(vel,uv).xy;vec4 c=texture(src,uv-dt*v*simTexel);float calm=exp(-length(v)*.035);
  float mask=texture(word,vec2(uv.x,1.-uv.y)).r;
  c.r=mix(c.r,mask,1.-exp(-dt*gather*(.35+3.2*calm)));
  vec2 q=(uv-pool)*vec2(aspect,1.)/poolSize;float edge=length(q)+(texture(paper,uv).g-.5)*.95;
  c.g=mix(c.g,wet*smoothstep(1.02,.72,edge),1.-exp(-dt*(.3+.7*calm)));
  c.b/=1.+.22*dt;o=c;}`,
 paint:`uniform sampler2D dye,photo,prs,paper;uniform vec2 cover;
  void main(){vec4 d=texture(dye,uv);
  float fibre=texture(paper,uv).r;
  vec3 col=vec3(.965,.945,.905)-(.055*(fibre-.35));
  vec2 g=vec2(texture(prs,uv+vec2(texel.x,0)).x-texture(prs,uv-vec2(texel.x,0)).x,texture(prs,uv+vec2(0,texel.y)).x-texture(prs,uv-vec2(0,texel.y)).x);
  vec2 bend=clamp(g*.00025,-.012,.012)*smoothstep(.4,5.,length(g));
  vec3 pic=texture(photo,(uv-.5)*cover+.5+bend).rgb;
  float w=smoothstep(.12,.62,d.g+(fibre-.5)*.18);
  col=mix(col,pic,w);col*=1.-.42*smoothstep(.0,.16,d.g)*smoothstep(.5,.2,d.g);
  float b=smoothstep(.02,.9,d.b);col=mix(col,col*mix(vec3(.86,.56,.3),vec3(.5,.2,.07),b),clamp(d.b*1.5,0.,1.));
  float r=d.r+(fibre-.5)*.07*smoothstep(.0,.3,d.r);col=mix(col,vec3(.085,.07,.062),smoothstep(.02,.72,r)*.965);
  col+=clamp(dot(g,vec2(.7,-.7))*.004,-.05,.09);
  o=vec4(col,1.);}`}

async function start(){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
 if(!gl||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')))throw Error('WebGL2 float')
 const compile=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const vertex=compile(gl.VERTEX_SHADER,VERTEX)
 const programs=Object.fromEntries(Object.entries(SHADERS).map(([key,body])=>{
  const p=gl.createProgram();gl.attachShader(p,vertex);gl.attachShader(p,compile(gl.FRAGMENT_SHADER,HEAD+body));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  const at={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const {name}=gl.getActiveUniform(p,i);at[name]=gl.getUniformLocation(p,name)}
  return [key,{p,at}]
 }))
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)

 const texture=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
 const target=(w,h)=>{const tex=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('framebuffer');gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return {tex,fbo,w,h}}
 const pair=(w,h)=>({read:target(w,h),write:target(w,h),swap(){[this.read,this.write]=[this.write,this.read]}})
 const free=t=>{gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fbo)}

 let size={w:1,h:1},level=0,slow=0,paper,aspect=1,vel,prs,dye,div,curl,clock=0,born=0,last=0,seen=true,running=false,stir=0,drops=[],queue=[]
 let word=texture(),photo=texture(),photoRatio=1.5,current=null
 gl.bindTexture(gl.TEXTURE_2D,photo);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([120,96,72,255]))

 function run(key,out,values){
  const {p,at}=programs[key];gl.useProgram(p)
  gl.bindFramebuffer(gl.FRAMEBUFFER,out?out.fbo:null);gl.viewport(0,0,out?out.w:canvas.width,out?out.h:canvas.height)
  let unit=0
  const all={aspect,time:clock,...values}
  for(const [name,value] of Object.entries(all)){
   const place=at[name];if(place==null)continue
   if(value instanceof WebGLTexture){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,value);gl.uniform1i(place,unit++)}
   else if(typeof value==='number')gl.uniform1f(place,value)
   else gl[`uniform${value.length}f`](place,...value)
  }
  gl.drawArrays(gl.TRIANGLES,0,3)
 }

 // 지금 글씨를 화면의 h1 자리에 맞춰 그려 먹이 모일 모양으로 쓴다.
 function write(){
  if(!dye)return
  const box=hero.getBoundingClientRect(),at=heading.getBoundingClientRect(),style=getComputedStyle(heading)
  const c=document.createElement('canvas'),scale=dye.read.w/size.w
  c.width=dye.read.w;c.height=dye.read.h
  const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.scale(scale,scale)
  x.fillStyle='#fff';x.textBaseline='middle'
  const lines=current?[current]:heading.innerText.split('\n').map(line=>line.trim()).filter(Boolean)
  let px=parseFloat(style.fontSize);const family=style.fontFamily,room=at.height
  const font=()=>{x.font=`400 ${px}px ${family}`;x.letterSpacing=`${-px*.035}px`}
  if(current){px=room*.86;font();while(x.measureText(current).width>at.width&&px>40){px*=.96;font()}}
  font()
  const row=room/lines.length
  lines.forEach((line,i)=>x.fillText(line,at.left-box.left,at.top-box.top+row*(i+.52)))
  gl.bindTexture(gl.TEXTURE_2D,word);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)
  wake()
 }
 function measure(){
  const w=hero.clientWidth,h=hero.clientHeight
  if(gl.isContextLost()||w===size.w&&h===size.h)return
  size={w,h};aspect=w/h
  const ratio=Math.min(devicePixelRatio,2,Math.sqrt(MAX_PIXELS/(w*h)))*LEVELS[level]
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  const old=vel?[vel.read,vel.write,prs.read,prs.write,dye.read,dye.write,div,curl,paper]:[],drawn=dye?.read
  const sw=Math.round(aspect>1?SIM*aspect:SIM),sh=Math.round(aspect>1?SIM:SIM/aspect),fine=Math.min(1,INK_WIDTH/Math.max(canvas.width,canvas.height))
  vel=pair(sw,sh);prs=pair(sw,sh);div=target(sw,sh);curl=target(sw,sh)
  dye=pair(Math.round(canvas.width*fine),Math.round(canvas.height*fine))
  paper=target(canvas.width,canvas.height);run('paper',paper,{})
  // 크기가 바뀌어도 그려 둔 먹은 이어 간다.
  if(drawn)run('carry',dye.read,{vel:vel.read.tex,src:drawn.tex,dt:0,texel:[0,0],fade:0})
  old.forEach(free)
  write()
 }
 const push=(at,from,vx,vy,color,area)=>{
  run('push',vel.write,{src:vel.read.tex,at,from,add:[vx,vy,0],size:area});vel.swap()
  run('push',dye.write,{src:dye.read.tex,at,from,add:color,size:area*.7});dye.swap()
 }
 const burst=(at,power,area)=>{run('burst',vel.write,{src:vel.read.tex,at,power,size:area});vel.swap()}

 function step(dt){
  const texel=[1/vel.read.w,1/vel.read.h]
  for(const act of queue.splice(0))act()
  drops=drops.filter(drop=>{
   if(clock<drop.at)return true
   push(drop.p,drop.p,0,0,drop.color,drop.size);burst(drop.p,drop.power,drop.size*5)
   return false
  })
  run('curl',curl,{vel:vel.read.tex,texel})
  run('swirl',vel.write,{vel:vel.read.tex,curl:curl.tex,texel,dt,drift:1.6+Math.min(stir,1)*3});vel.swap()
  run('divergence',div,{vel:vel.read.tex,texel})
  for(let i=0;i<PRESSURE_STEPS;i++){run('pressure',prs.write,{prs:prs.read.tex,div:div.tex,texel});prs.swap()}
  run('project',vel.write,{prs:prs.read.tex,vel:vel.read.tex,texel});vel.swap()
  run('carry',vel.write,{vel:vel.read.tex,src:vel.read.tex,dt,texel,fade:.55});vel.swap()
  const narrow=aspect<.9,age=clock-born
  run('ink',dye.write,{vel:vel.read.tex,src:dye.read.tex,word,paper:paper.tex,simTexel:texel,dt,gather:age<1.1?0:Math.min(1.5,(age-1.1)*.9),wet:Math.min(1,Math.max(0,age-.5)*.7),pool:narrow?[.72,.8]:[.86,.42],poolSize:narrow?[.4,.15]:[.66,.47]});dye.swap()
 }
 function frame(now){
  running=false
  if(!seen)return
  const gap=now-last,dt=Math.min(.033,gap/1000||.016);last=now;clock+=dt
  tune(gap)
  stir*=Math.exp(-dt*.5)
  step(dt)
  const view=canvas.width/canvas.height,cover=view>photoRatio?[1,photoRatio/view]:[view/photoRatio,1]
  run('paint',null,{dye:dye.read.tex,photo,paper:paper.tex,prs:prs.read.tex,texel:[1/vel.read.w,1/vel.read.h],cover})
  // 물이 잔잔해지면 계산을 멈춰 배터리를 아낀다.
  if(clock-born<INTRO+5||stir>.012||drops.length)wake()
 }
 // 계속 느리면 해상도를 낮추고, 그래도 느리면 사진 화면으로 돌아간다.
 function tune(gap){
  if(gap<4||gap>200)return
  slow=gap>SLOW?slow+1:Math.max(0,slow-2)
  if(slow<40)return
  slow=0
  if(++level<LEVELS.length){size={w:1,h:1};measure()}
  else{seen=false;hero.classList.remove('live','ready')}
 }
 function wake(){if(!running&&seen&&vel){running=true;requestAnimationFrame(frame)}}
 const stirUp=amount=>{if(stir<=.012)last=performance.now();stir=Math.min(1.5,stir+amount);wake()}
 const point=event=>{const box=hero.getBoundingClientRect();return [(event.clientX-box.left)/size.w,1-(event.clientY-box.top)/size.h]}

 let from=null
 hero.addEventListener('pointermove',event=>{
  const at=point(event),was=from??at;from=at
  const dx=(at[0]-was[0])*size.w,dy=(at[1]-was[1])*size.h
  if(!dx&&!dy)return
  const k=Math.min(1,28/Math.hypot(dx,dy))*7.5
  queue.push(()=>push(at,was,dx*k,dy*k,[0,.34,0],.0016))
  stirUp(.12)
 })
 hero.addEventListener('pointerleave',()=>{from=null})
 hero.addEventListener('pointerdown',event=>{
  if(event.target.closest('a,button'))return
  from=point(event)
  drops.push({at:clock,p:from,color:[0,0,1.3],size:.0022,power:190})
  stirUp(.6)
 })
 let scrolled=scrollY
 addEventListener('scroll',()=>{
  const d=scrollY-scrolled;scrolled=scrollY
  if(!seen||Math.abs(d)<2)return
  const x=.15+Math.random()*.7
  queue.push(()=>push([x,.3],[x,.6],0,Math.max(-90,Math.min(90,d*2.2)),[0,.05,0],.01))
  stirUp(.08)
 },{passive:true})

 function choose(item,button){
  current=item?.title??null
  for(const b of words.children)b.setAttribute('aria-pressed',String(b===button))
  lead.textContent=item?item.excerpt:lead.dataset.first
  const box=heading.getBoundingClientRect(),top=hero.getBoundingClientRect().top
  const y=1-(box.top-top+box.height/2)/size.h
  for(let i=0;i<4;i++)drops.push({at:clock+i*.05,p:[(box.left+box.width*(.12+i*.2))/size.w,y+(i%2?.05:-.05)],color:[.25,0,0],size:.003,power:170})
  write();stirUp(1)
 }
 addEventListener('symptoms',event=>fill(event.detail))
 function fill(items){
  const list=items.map(item=>{const b=document.createElement('button');b.type='button';b.textContent=item.title;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>b.getAttribute('aria-pressed')==='true'?choose(null):choose(item,b));return b})
  words.replaceChildren(...list)
 }
 if(window.symptomItems)fill(window.symptomItems)

 const image=$('.hero-bg')
 await image.decode().catch(()=>{})
 gl.bindTexture(gl.TEXTURE_2D,photo);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);photoRatio=image.naturalWidth/image.naturalHeight
 await Promise.race([document.fonts.load('400 100px "Song Myung"',heading.innerText+words.innerText),new Promise(done=>setTimeout(done,1800))]).catch(()=>{})
 measure()
 new ResizeObserver(measure).observe(hero)
 new IntersectionObserver(([entry])=>{seen=entry.isIntersecting;if(seen){last=performance.now();wake()}}).observe(hero)
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();seen=false;hero.classList.remove('live','ready')})
 born=clock;last=performance.now()
 // 처음에는 먹 방울이 떨어져 번지다가 글씨로 모인다.
 const box=heading.getBoundingClientRect(),base=1-(box.top+scrollY+box.height/2)/size.h
 for(let i=0;i<6;i++)drops.push({at:clock+.1+i*.14,p:[(box.left+box.width*(.08+.16*i))/size.w,base+(i%2?-.09:.09)],color:[1.5,0,0],size:.0013,power:150})
 hero.classList.add('ready')
 wake()
}
if(hero.classList.contains('live'))start().catch(error=>{console.error(error);hero.classList.remove('live','ready')})
