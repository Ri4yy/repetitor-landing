import {setupMotion, enter, reduced} from './motion'

const menu=document.querySelector<HTMLElement>('#menu')!
const menuButton=document.querySelector<HTMLButtonElement>('.menu-toggle')!
function toggleMenu(show:boolean) {
  menu.classList.toggle('open',show)
  menuButton.setAttribute('aria-expanded',String(show))
  if(show)enter(menu,0,-10,220)
}
menuButton.onclick=()=>toggleMenu(!menu.classList.contains('open'))
document.addEventListener('click',e=>{
  if(!menuButton.contains(e.target as Node))toggleMenu(false)
})
document.addEventListener('focusin',e=>{
  if(!menu.closest('header')?.contains(e.target as Node))toggleMenu(false)
})

const contact=import.meta.env.VITE_CONTACT_URL?.trim()
if(contact && /^(https:\/\/[^\s]+|mailto:[^\s]+)$/i.test(contact)){
  document.querySelectorAll<HTMLAnchorElement>('[data-contact]').forEach(link=>{
    link.href=contact
    link.firstChild!.textContent='Обсудить покупку '
    link.target='_blank'
    link.rel='noopener'
  })
}

const chapters=[...document.querySelectorAll<HTMLElement>('.chapters article')]
const scenes=[...document.querySelectorAll<HTMLElement>('.scene')]
const tour=document.querySelector<HTMLElement>('.features')!
const pinned=matchMedia('(min-width:1001px) and (min-height:741px) and (prefers-reduced-motion:no-preference)')
let selected=0
let manualTarget:number|undefined
let totalPlayed=false
function chapter(index:number) {
  if(selected===index)return
  selected=index
  chapters.forEach((card,i)=>{
    const on=i===index
    card.classList.toggle('active',on)
    card.querySelector('button')!.setAttribute('aria-expanded',String(on))
    scenes[i].classList.toggle('active',on)
  })
  if(index===2&&!totalPlayed&&!reduced.matches){
    totalPlayed=true
    const counters=scenes[index].querySelectorAll<HTMLElement>('[data-total]')
    const start=performance.now()
    const frame=(now:number)=>{
      const t=Math.max(0,Math.min(1,(now-start)/910))
      counters.forEach(el=>el.textContent=Math.round(Number(el.dataset.total)*(1-(1-t)**4)).toLocaleString('ru-RU'))
      if(t<1)requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
}
chapters.forEach((card,index)=>{
  card.querySelector('button')!.onclick=()=>{
    chapter(index)
    if(pinned.matches){
      const size=tour.offsetHeight-innerHeight
      manualTarget=tour.offsetTop+size*index/2
      window.scrollTo({top:manualTarget,behavior:'smooth'})
    }
  }
})
for(const event of ['touchstart','wheel','keydown','scrollend','resize'])addEventListener(event,()=>manualTarget=undefined,{passive:true})
setupMotion(()=>{
  if(!pinned.matches||manualTarget!==undefined)return
  const p=(scrollY-tour.offsetTop)/(tour.offsetHeight-innerHeight)
  if(p>-.6&&p<1.6)chapter(p<.29?0:p<.72?1:2)
})

const iframe=document.querySelector('iframe')!
const playground=document.querySelector<HTMLElement>('.playground')!
const expand=document.querySelector<HTMLButtonElement>('#expand-app')!
const collapse=document.querySelector<HTMLButtonElement>('#collapse')!
let role='TUTOR'
let ready=false
function sendRole(){
  iframe.contentWindow?.postMessage({type:'role',role},location.origin)
}
function switcher(prefix:string, panels:string, action?:(button:HTMLButtonElement)=>void){
  const buttons=document.querySelectorAll<HTMLButtonElement>(prefix+' .switch button')
  const views=document.querySelectorAll<HTMLElement>(panels)
  buttons.forEach((button,index)=>{
    button.addEventListener('click',()=>{
      if(button.getAttribute('aria-pressed')==='true')return
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
      views.forEach((view,i)=>view.hidden=i!==index)
      enter(views[index],0,6,220)
      action?.(button)
    })
  })
}
switcher('.demo','.tips p',button=>{
  role=button.dataset.role!
  if(ready)sendRole()
})
switcher('.install','.instructions>div')
document.querySelector<HTMLButtonElement>('#reset-app')!.onclick=()=>{
  ready=false
  iframe.src='/demo/?role='+role
  enter(iframe,0,6,200)
}
function enlarge(open:boolean) {
  document.body.classList.toggle('expanded',open)
  for(const el of document.querySelectorAll<HTMLElement>('header,.skip,main>section:not(.demo),.demo-copy,footer'))el.inert=open
  if(open){
    playground.setAttribute('role','dialog')
    playground.setAttribute('aria-label','Развёрнутое демо')
    playground.setAttribute('aria-modal','true')
    collapse.focus({preventScroll:true})
    enter(playground,0,12,270)
  }else{
    for(const name of ['role','aria-modal','aria-label'])playground.removeAttribute(name)
    expand.focus({preventScroll:true})
  }
}
expand.onclick=()=>enlarge(true)
collapse.onclick=()=>enlarge(false)
playground.addEventListener('click',e=>{
  if(e.target===playground&&document.body.classList.contains('expanded'))enlarge(false)
})
window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==iframe.contentWindow)return
  if(e.data?.type==='demo-ready'){
    ready=true
    if(e.data.role!==role)sendRole()
  }
  if(e.data?.type==='close'&&document.body.classList.contains('expanded'))enlarge(false)
})
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  if(document.body.classList.contains('expanded'))enlarge(false)
  if(menu.classList.contains('open')){
    toggleMenu(false)
    menuButton.focus()
  }
})
document.querySelectorAll('details').forEach(el=>{
  el.addEventListener('toggle',()=>{if(el.open)enter(el.querySelector('p')!,0,6,220)})
})
