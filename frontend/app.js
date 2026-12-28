const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const api='/api/cms/v1/'
// 움직이는 메인 화면을 쓸 수 있는 기기에서만 켠다. 그 밖에는 기본 화면이 그대로 보인다.
const hero=$('.hero')
if('WebGL2RenderingContext' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches)hero.classList.add('live')
$('script[src^="/scene.js"]')?.addEventListener('error',()=>hero.classList.remove('live'))
const initial=(()=>{try{return JSON.parse($('#__INITIAL_DATA__')?.textContent||'null')}catch{return null}})()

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

async function board(key,render){
 const target=$(`[data-board="${key}"]`)
 if(!target)return
 try{
  const items=initial?.boards?.[key]??await read('boards/'+key+'/posts?pageSize=24')
  if(!items.length){(target.closest('section')||target).hidden=true;return}
  render(items,target)
 }catch(error){
  console.error(error)
  const place=target.dataset.fail?$(target.dataset.fail):target
  place.replaceChildren(el('p',{className:'fail',textContent:'지금은 내용을 불러올 수 없습니다. 잠시 후 새로고침해 주세요.'}))
 }
}

async function info(){
 try{
  const [item]=initial?.boards?.info??await read('boards/info/posts?pageSize=1')
  if(!item)return
  const {fields}=item
  if(fields.phone)$$('a[href^="tel:"]').forEach(a=>{a.href='tel:'+fields.phone.replace(/[^\d+]/g,'')})
  $$('[data-info]').forEach(node=>{const value=fields[node.dataset.info];node.textContent=value||'';node.hidden=!value})
  $$('[data-lines]').forEach(list=>list.replaceChildren(...(fields[list.dataset.lines]||'').split('\n').filter(line=>line.trim()).map(line=>el('li',{textContent:line.trim()}))))
 }catch(error){console.error(error)}
}

const formPickers=new Map()

async function application(){
 const form=$('#form'),notice=$('#notice'),result=$('#result')
 let data
 try{
  data=initial?.form??await read('forms/consultation')
  if(!data||data.state!=='open')throw Error('closed')
 }catch{
  notice.textContent='지금은 온라인 예약을 받지 않습니다. 전화로 문의해 주세요.'
  return
 }
 notice.textContent=data.description
 const selectFields=data.fields.filter(f=>f.type==='select')
 const textFields=data.fields.filter(f=>f.type!=='select')
 const nodes=[]

 selectFields.forEach(field=>{
  const hidden=el('input',{type:'hidden',name:field.key,value:''})
  const choose=opt=>{
   hidden.value=opt
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===opt&&opt!=='')))
   form.dispatchEvent(new Event('input',{bubbles:true}))
  }
  const buttons=field.options.map(opt=>{
   const btn=el('button',{type:'button',className:'hchip','aria-pressed':'false',textContent:opt})
   btn.addEventListener('click',()=>choose(btn.getAttribute('aria-pressed')==='true'?'':opt))
   return btn
  })
  formPickers.set(field.key,{choose,options:field.options})
  nodes.push(el('div',{className:'hchip-group'},
   el('span',{className:'hlabel',textContent:field.label+(field.required?'':' (선택)')}),
   el('div',{className:'hchips',role:'group','aria-label':field.label},...buttons),
   hidden))
 })

 const inputWrap=el('div',{className:'hinputs'})
 textFields.forEach(field=>{
  const input=el(field.type==='textarea'?'textarea':'input',{name:field.key,required:field.required})
  if(input.tagName==='INPUT')input.type=field.type
  else input.rows=3
  inputWrap.append(el('label',{className:field.type==='textarea'?'wide':''},el('span',{textContent:field.label+(field.required?'':' (선택)')}),input))
 })
 nodes.push(inputWrap)

 $('#fields').replaceChildren(...nodes)
 $('#consent+span').textContent=data.consentText
 form.hidden=false

 let key=crypto.randomUUID()
 form.addEventListener('input',()=>{key=crypto.randomUUID();result.textContent=''})
 form.addEventListener('submit',async event=>{
  event.preventDefault()
  const values=Object.fromEntries(new FormData(form))
  const missing=selectFields.find(f=>f.required&&!values[f.key])
  if(missing){
   result.textContent=`'${missing.label}' 항목을 선택해 주세요.`
   return
  }
  const button=$('button[type="submit"]',form)
  button.disabled=true
  result.textContent='예약 신청을 보내는 중입니다.'
  try{
   const res=await fetch(api+'forms/consultation/submissions',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({version:data.version,consent:$('#consent').checked,values})})
   if(!res.ok||!(await res.json()).ok)throw Error('submit '+res.status)
   form.reset()
   $$('.hchip',form).forEach(b=>b.setAttribute('aria-pressed','false'))
   $$('input[type="hidden"]',form).forEach(i=>{i.value=''})
   key=crypto.randomUUID()
   result.textContent='진료 예약 신청이 접수되었습니다. 한의원에서 곧 전화드리겠습니다.'
  }catch(error){
   console.error(error)
   result.textContent='접수 여부를 확인하지 못했습니다. 입력한 내용을 확인하고 다시 보내 주세요.'
  }finally{button.disabled=false}
 })
}

info()
application()

board('drawers',(items,target)=>{
 const shown=items.slice(0,12)
 const tagsWrap=$('#sym-tags')
 const open=index=>{
  const {title,excerpt,fields}=shown[index]
  const rows=[['살피는 것',fields.look],['가져오시면 좋은 것',fields.bring]].filter(([,value])=>value)
  const jump=el('button',{type:'button',className:'note-jump',textContent:`'${title}' 증상으로 진료 예약하기 →`})
  jump.addEventListener('click',()=>{
   const picker=formPickers.get('symptom')
   if(picker)picker.choose(picker.options.includes(title)?title:'그 밖의 증상')
   $('#apply').scrollIntoView({behavior:'smooth'})
  })
  target.replaceChildren(
   el('span',{className:'note-tag',textContent:`${title} 진료 노트`}),
   el('h3',{textContent:fields.heading||title}),
   el('p',{className:'note-desc',textContent:excerpt}),
   el('dl',{},...rows.map(([label,value])=>el('div',{},el('dt',{textContent:label}),el('dd',{textContent:value})))),
   jump)
  $$('.sym-btn',tagsWrap).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
 }
 tagsWrap.replaceChildren(...shown.map((item,index)=>el('button',{type:'button',className:'sym-btn','aria-pressed':'false',textContent:item.title,onclick:()=>open(index)})))
 open(Math.min(4,shown.length-1))
 window.symptomItems=shown
 dispatchEvent(new CustomEvent('symptoms',{detail:shown}))
})

board('steps',(items,target)=>target.replaceChildren(...items.map(item=>el('li',{},
 el('b',{textContent:item.fields.minutes?item.fields.minutes+'분':''}),
 el('div',{},el('h3',{textContent:item.title}),el('p',{textContent:item.excerpt}))))))

board('costs',(items,target)=>target.replaceChildren(...items.map(item=>el('article',{className:'fee-item'},
 el('div',{},el('h3',{textContent:item.title}),item.excerpt?el('p',{textContent:item.excerpt}):null),
 el('strong',{textContent:item.fields.price||''})))))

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
  $('#time h2').replaceChildren(names.length===2?names.join('과 ')+'은 ':names.join(', ')+'은 ',nightText(late[0].close))
 }
 target.replaceChildren(...week.map((day,index)=>{
  const row=el('li',{className:[day.late?'late':'',day.off?'off':'',index===today?'now':''].join(' ').trim()},el('b',{textContent:day.name}),el('span',{textContent:day.text}))
  if(index===today)row.setAttribute('aria-current','date')
  return row
 }))
})
