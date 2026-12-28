import type {Hono} from 'hono'
import type {AppEnv} from '../src/types.ts'
import {PAGE,ASSETS} from './generated.ts'

type BoardItem={slug:string;title:string;excerpt:string;imageKey:string|null;imageAlt:string|null;fields:Record<string,string>}
type FormField={key:string;label:string;type:string;required:boolean;options?:string[]}
type FormData={id:string;version:string;title:string;description:string;consentText:string;state:string;fields:FormField[]}
type SiteData={boards:Record<string,BoardItem[]>;form:FormData|null}

const BOARD_SLUGS=['info','drawers','steps','hours','costs'] as const
const DAY_SCHEMA:Record<string,string>={월:'Monday',화:'Tuesday',수:'Wednesday',목:'Thursday',금:'Friday',토:'Saturday',일:'Sunday'}
const esc=(v:string)=>String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const safeJson=(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')

async function loadSiteData(db:D1Database):Promise<SiteData>{
 const boards:Record<string,BoardItem[]>={}
 const allIds:number[]=[]
 const byId=new Map<number,BoardItem>()
 for(const slug of BOARD_SLUGS){
  const rows=await db.prepare(
   `SELECT id,slug,title,excerpt,image_key,image_alt FROM posts
    WHERE board=? AND deleted_at IS NULL AND approval_status='approved' AND visibility='public'
    ORDER BY display_order ASC,id ASC LIMIT 24`
  ).bind(slug).all<{id:number;slug:string;title:string;excerpt:string|null;image_key:string|null;image_alt:string|null}>()
  boards[slug]=rows.results.map(r=>{
   const item:BoardItem={slug:r.slug,title:r.title,excerpt:r.excerpt||'',imageKey:r.image_key,imageAlt:r.image_alt,fields:{}}
   allIds.push(r.id)
   byId.set(r.id,item)
   return item
  })
 }
 if(allIds.length){
  const ph=allIds.map(()=>'?').join(',')
  const fv=await db.prepare(
   `SELECT v.post_id,f.field_key,v.value_text FROM post_field_values v
    JOIN board_fields f ON f.id=v.field_id
    WHERE v.post_id IN (${ph}) AND f.enabled=1 AND f.show_public=1`
  ).bind(...allIds).all<{post_id:number;field_key:string;value_text:string|null}>()
  for(const row of fv.results){
   const item=byId.get(row.post_id)
   if(item&&row.value_text!=null)item.fields[row.field_key]=row.value_text
  }
 }
 const formRow=await db.prepare(
  `SELECT id,title,description,fields_json,consent_text,enabled,updated_at FROM forms WHERE id='consultation' LIMIT 1`
 ).first<{id:string;title:string;description:string|null;fields_json:string;consent_text:string|null;enabled:number;updated_at:number}>()
 let form:FormData|null=null
 if(formRow&&formRow.enabled){
  let fields:FormField[]=[]
  try{fields=JSON.parse(formRow.fields_json||'[]')}catch{}
  form={id:formRow.id,version:String(formRow.updated_at||1),title:formRow.title,description:formRow.description||'',consentText:formRow.consent_text||'',state:'open',fields}
 }
 return {boards,form}
}

function renderSsrHtml(origin:string,data:SiteData):string{
 const info=data.boards.info?.[0]
 const f=info?.fields||{}
 const name=info?.title||'조립한의원'
 const phone=f.phone||'02-000-0000'
 const tel=phone.replace(/[^\d+]/g,'')
 const address=f.address||''
 const hoursNote=f.hours||''
 const business=f.business||''
 const notices=(f.notice||'').split('\n').map(s=>s.trim()).filter(Boolean)
 const drawers=data.boards.drawers||[]
 const steps=data.boards.steps||[]
 const hours=data.boards.hours||[]
 const costs=data.boards.costs||[]
 const firstDrawer=drawers[4]||drawers[0]
 const ogAsset=ASSETS['/clinic.webp']
 const ogImage=`${origin}/clinic.webp${ogAsset?'?v='+ogAsset.version:''}`
 const canonical=`${origin}/`

 const openingHoursSpecification=hours
  .filter(h=>h.fields.open&&h.fields.close)
  .map(h=>({
   '@type':'OpeningHoursSpecification',
   dayOfWeek:DAY_SCHEMA[h.title.trim().slice(0,1)]||h.title,
   opens:h.fields.open.padStart(5,'0'),
   closes:h.fields.close.padStart(5,'0'),
  }))

 const jsonLd={
  '@context':'https://schema.org',
  '@type':'MedicalClinic',
  name,
  url:canonical,
  image:ogImage,
  description:'첫 진료 한 시간 동안 맥과 증상을 천천히 살핍니다. 증상별 진료 안내, 야간 진료시간과 비용을 확인하고 예약하세요.',
  telephone:phone,
  ...(address?{address:{'@type':'PostalAddress',streetAddress:address,addressCountry:'KR'}}:{}),
  ...(openingHoursSpecification.length?{openingHoursSpecification}:{}),
 }

 const seoTags=[
  `<link rel="canonical" href="${esc(canonical)}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:site_name" content="${esc(name)}">`,
  `<meta property="og:locale" content="ko_KR">`,
  `<meta property="og:url" content="${esc(canonical)}">`,
  `<meta name="twitter:card" content="summary_large_image">`,
  `<script type="application/ld+json">${safeJson(jsonLd)}</script>`,
 ].join('\n')

 let html=PAGE
  .replace(/<meta property="og:image" content="[^"]*">/,`<meta property="og:image" content="${esc(ogImage)}">`)
  .replace('</head>',`${seoTags}\n</head>`)

 const drawerTagsSsr=drawers.map((d,i)=>`<button type="button" class="sym-btn" aria-pressed="${d===firstDrawer?'true':'false'}">${esc(d.title)}</button>`).join('')
 const drawerNoteSsr=firstDrawer?`<span class="note-tag">${esc(firstDrawer.title)} 진료 노트</span><h3>${esc(firstDrawer.fields.heading||firstDrawer.title)}</h3><p class="note-desc">${esc(firstDrawer.excerpt)}</p><dl>${firstDrawer.fields.look?`<div><dt>살피는 것</dt><dd>${esc(firstDrawer.fields.look)}</dd></div>`:''}${firstDrawer.fields.bring?`<div><dt>가져오시면 좋은 것</dt><dd>${esc(firstDrawer.fields.bring)}</dd></div>`:''}</dl>`:''
 const stepsSsr=steps.map(s=>`<li><b>${s.fields.minutes?`${esc(s.fields.minutes)}분`:''}</b><div><h3>${esc(s.title)}</h3><p>${esc(s.excerpt)}</p></div></li>`).join('')
 const hoursSsr=hours.map(h=>`<li><b>${esc(h.title.slice(0,1))}</b><span>${h.fields.open&&h.fields.close?`${esc(h.fields.open)}~${esc(h.fields.close)}`:'쉽니다'}</span></li>`).join('')
 const costsSsr=costs.map(c=>`<article class="fee-item"><div><h3>${esc(c.title)}</h3>${c.excerpt?`<p>${esc(c.excerpt)}</p>`:''}</div><strong>${esc(c.fields.price||'')}</strong></article>`).join('')
 const noticeSsr=notices.map(l=>`<li>${esc(l)}</li>`).join('')

 html=html
  .replace('<!--SSR_DRAWER_TAGS-->',drawerTagsSsr)
  .replace('<!--SSR_DRAWER_NOTE-->',drawerNoteSsr)
  .replace('<!--SSR_STEPS-->',stepsSsr)
  .replace('<!--SSR_HOURS-->',hoursSsr)
  .replace('<!--SSR_HOURS_NOTE-->',esc(hoursNote))
  .replace('<!--SSR_COSTS-->',costsSsr)
  .replace('<!--SSR_FORM_DESC-->',esc(data.form?.description||''))
  .replaceAll('<!--SSR_PHONE-->',esc(phone))
  .replaceAll('<!--SSR_TEL-->',esc(tel))
  .replace('<!--SSR_ADDRESS-->',esc(address))
  .replace('<!--SSR_NOTICES-->',noticeSsr)
  .replace('<!--SSR_BUSINESS-->',esc(business))
  .replace('</body>',`<script id="__INITIAL_DATA__" type="application/json">${safeJson(data)}</script>\n</body>`)

 return html
}

export function registerFrontend(app:Hono<AppEnv>){
 app.get('/',async c=>{
  const origin=new URL(c.req.url).origin
  let data:SiteData={boards:{},form:null}
  try{data=await loadSiteData(c.env.DB)}catch{}
  return c.html(renderSsrHtml(origin,data),200,{'Cache-Control':'max-age=0, must-revalidate'})
 })
 app.get('/sitemap.xml',c=>{
  const origin=new URL(c.req.url).origin
  const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n <url><loc>${esc(origin)}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`
  return c.body(xml,200,{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600'})
 })
 app.get('/robots.txt',c=>{
  const origin=new URL(c.req.url).origin
  const txt=`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
  return c.text(txt,200,{'Cache-Control':'public, max-age=3600'})
 })
 app.get('*',(c,next)=>{
  if(!Object.hasOwn(ASSETS,c.req.path))return next()
  const asset=ASSETS[c.req.path]
  const etag='"'+asset.version+'"'
  c.header('Cache-Control',c.req.query('v')===asset.version?'public, max-age=31536000, immutable':'no-cache')
  c.header('ETag',etag)
  if(c.req.header('If-None-Match')===etag)return c.body(null,304)
  c.header('Content-Type',asset.type)
  return c.body(Uint8Array.from(atob(asset.data),ch=>ch.charCodeAt(0)))
 })
}
