const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const api='/api/cms/v1/'

function el(tag,props={},...children){
 const node=document.createElement(tag)
 for(const [key,value] of Object.entries(props)){
  if(key in node)node[key]=value
  else node.setAttribute(key,value)
 }
 node.append(...children.filter(child=>child!=null))
 return node
}

async function read(path){
 const res=await fetch(api+path)
 if(!res.ok)throw Error(path+' '+res.status)
 return (await res.json()).data
}

const mediaUrl=key=>'/media/'+key.split('/').map(encodeURIComponent).join('/')

/** 게시판 글을 읽어 그린다. 글이 없으면 구역을 숨기고, 읽지 못하면 안내를 남긴다. */
async function board(key,render){
 const target=$(`[data-board="${key}"]`)
 try{
  const items=await read('boards/'+key+'/posts?pageSize=24')
  if(!items.length){(target.closest('section')||target).hidden=true;return}
  render(items,target)
 }catch(error){
  console.error(error)
  const place=target.dataset.fail?$(target.dataset.fail):target
  place.replaceChildren(el('p',{className:'fail',textContent:'지금은 내용을 불러올 수 없습니다. 잠시 후 새로고침해 주세요.'}))
 }
}

/** 기본 정보 게시판의 첫 글을 전화번호·주소·안내 문구에 반영한다. */
async function info(){
 try{
  const [item]=await read('boards/info/posts?pageSize=1')
  if(!item)return
  const {fields}=item
  if(fields.phone)$$('a[href^="tel:"]').forEach(a=>{a.href='tel:'+fields.phone.replace(/[^\d+]/g,'')})
  $$('[data-info]').forEach(node=>{const value=fields[node.dataset.info];node.textContent=value||'';node.hidden=!value})
  $$('[data-mail]').forEach(a=>{a.textContent=fields.email||'';a.href='mailto:'+(fields.email||'');a.hidden=!fields.email})
  $$('[data-lines]').forEach(list=>list.replaceChildren(...(fields[list.dataset.lines]||'').split('\n').filter(line=>line.trim()).map(line=>el('li',{textContent:line.trim()}))))
 }catch(error){console.error(error)}
}

async function application(){
 const form=$('#form'),notice=$('#notice'),result=$('#result')
 let data
 try{
  data=await read('forms/consultation')
  if(data.state!=='open')throw Error('closed')
 }catch{
  notice.textContent='지금은 온라인 신청을 받지 않습니다. 전화로 문의해 주세요.'
  return
 }
 notice.textContent=data.description
 $('#fields').replaceChildren(...data.fields.map(field=>{
  const input=el(field.type==='select'?'select':field.type==='textarea'?'textarea':'input',{name:field.key,required:field.required})
  if(field.type==='select'){
   input.add(new Option('선택해 주세요',''))
   field.options.forEach(value=>input.add(new Option(value,value)))
  }else if(input.tagName==='INPUT')input.type=field.type
  else input.rows=4
  return el('label',{className:field.type==='textarea'?'wide':''},el('span',{textContent:field.label+(field.required?'':' (선택)')}),input)
 }))
 $('#consent+span').textContent=data.consentText
 form.hidden=false
 let key=crypto.randomUUID()
 form.addEventListener('input',()=>{key=crypto.randomUUID();result.textContent=''})
 form.addEventListener('submit',async event=>{
  event.preventDefault()
  const button=$('button',form)
  button.disabled=true
  result.textContent='보내는 중입니다.'
  try{
   const res=await fetch(api+'forms/consultation/submissions',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({version:data.version,consent:$('#consent').checked,values:Object.fromEntries(new FormData(form))})})
   if(!res.ok||!(await res.json()).ok)throw Error('submit '+res.status)
   form.reset()
   key=crypto.randomUUID()
   result.textContent='신청이 접수되었습니다.'
  }catch(error){
   console.error(error)
   result.textContent='접수 여부를 확인하지 못했습니다. 입력한 내용을 확인하고 다시 보내 주세요.'
  }finally{button.disabled=false}
 })
}

info()
application()

// 서랍 12개의 자리(열, 행). 증상 서랍 게시판의 앞 12개 글이 차례로 놓인다.
const CELL=[[4,1],[5,1],[6,1],[4,2],[5,2],[6,2],[1,3],[2,3],[3,3],[1,4],[2,4],[3,4]]
// 서랍 속 약재 그림: 저민 뿌리, 가지, 잎, 열매
const noise=n=>{const x=Math.sin(n*127.1)*43758.5;return x-Math.floor(x)}
const HERB=[
 (x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="19" ry="13" fill="#f3e3bd"/><ellipse rx="11" ry="7" fill="none" stroke="#c9a35a" stroke-width="2"/></g>`,
 (x,y,r)=>`<rect x="${x-26}" y="${y-5}" width="52" height="10" rx="4" fill="#b5653a" transform="rotate(${r} ${x} ${y})"/>`,
 (x,y,r)=>`<path d="M-22 0Q0-17 22 0Q0 17-22 0ZM-22 0H22" fill="#8fae6b" stroke="#55733a" stroke-width="1.6" transform="translate(${x} ${y}) rotate(${r})"/>`,
 (x,y)=>`<circle cx="${x}" cy="${y}" r="10" fill="#c23b32"/><circle cx="${x-3}" cy="${y-3}" r="2.4" fill="#f0a79f"/>`]
function herb(drawer){
 const pieces=Array.from({length:34},(_,i)=>{const seed=drawer*50+i;return HERB[drawer%4](noise(seed)*240,14+noise(seed+.5)*96,noise(seed+.25)*180)})
 const box=el('template',{innerHTML:`<svg viewBox="0 0 240 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${pieces.join('')}</svg>`})
 return box.content
}
board('drawers',(items,target)=>{
 const shown=items.slice(0,CELL.length)
 const open=index=>{
  const {title,excerpt,fields}=shown[index]
  const rows=[['살피는 것',fields.look],['가져오시면 좋은 것',fields.bring]].filter(([,value])=>value)
  target.replaceChildren(el('h2',{textContent:fields.heading||title}),el('p',{className:'q',textContent:excerpt}),el('dl',{},...rows.flatMap(([label,value])=>[el('dt',{textContent:label}),el('dd',{textContent:value})])))
  $$('.dr').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
 }
 target.before(...shown.map((item,index)=>el('button',{type:'button',className:'dr',style:`--c:${CELL[index][0]};--r:${CELL[index][1]}`,onclick:()=>open(index)},herb(index),el('span',{className:'face'},el('b',{textContent:item.title}),el('i')))))
 open(Math.min(4,shown.length-1))
})
board('steps',(items,target)=>target.replaceChildren(...items.map(item=>el('li',{},el('b',{textContent:item.fields.minutes?item.fields.minutes+'분':''}),el('h3',{textContent:item.title}),el('p',{textContent:item.excerpt})))))
board('costs',(items,target)=>target.replaceChildren(...items.map(item=>el('tr',{},el('td',{},item.title,item.excerpt?el('small',{textContent:item.excerpt}):null),el('td',{textContent:item.fields.price||''})))))

const DAYS='월화수목금토일',EVENING=19*60
const minutes=text=>{const found=/^(\d{1,2}):(\d{2})$/.exec((text||'').trim());return found?Number(found[1])*60+Number(found[2]):null}
const nightText=m=>`밤 ${Math.floor(m/60)-12}시${m%60?` ${m%60}분`:''}까지`
board('hours',(items,target)=>{
 const today=(new Date(Date.now()+9*36e5).getUTCDay()+6)%7
 const week=Array.from(DAYS,name=>{
  const {open,close}=items.find(item=>item.title.trim().startsWith(name))?.fields||{}
  const from=minutes(open),to=minutes(close)
  return {name,text:from===null||to===null?'쉽니다':`${open.trim()}~${close.trim()}`,off:from===null||to===null,close:to,late:from!==null&&to>EVENING}
 })
 const late=week.filter(day=>day.late)
 if(late.length&&late.every(day=>day.close===late[0].close)){
  const names=late.map(day=>day.name+'요일')
  $('#time h2').replaceChildren(names.length===2?names.join('과 ')+'은':names.join(', ')+'은',el('br'),nightText(late[0].close))
 }
 target.replaceChildren(...week.map((day,index)=>{
  const row=el('li',{className:[day.late?'late':'',day.off?'off':'',index===today?'now':''].join(' ').trim()},el('b',{textContent:day.name}),day.text)
  if(index===today)row.setAttribute('aria-current','date')
  return row
 }))
})
