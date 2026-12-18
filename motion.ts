export const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const ease='cubic-bezier(.23,1,.32,1)'
export function enter(el:Element,delay=0,y=24,duration=700,rotate=0){
  if(reduced.matches)return
  el.animate([{opacity:0,translate:'0 '+y+'px',rotate:rotate+'deg'},{opacity:1,translate:'0 0',rotate:'0deg'}],{duration,delay,easing:ease,fill:'backwards'})
}

export function setupMotion(updateTour:()=>void){
  const hero=document.querySelector<HTMLElement>('.hero')!
  const phone=hero.querySelector<HTMLElement>('.device-layer')!
  const left=hero.querySelector<HTMLElement>('.left')!
  const right=hero.querySelector<HTMLElement>('.right')!
  const done=hero.querySelector<HTMLElement>('.done')!
  const plane=hero.querySelector<HTMLElement>('.flight')!
  const orbit=hero.querySelector<HTMLElement>('.orbits')!
  const owl=hero.querySelector<HTMLElement>('.perched')!
  const graph=hero.querySelector<HTMLElement>('.graph')!
  const demo=document.querySelector<HTMLElement>('.demo-panel')!
  const app=document.querySelector<HTMLElement>('.app-tile')!
  const download=document.querySelector<HTMLElement>('.download-object')!
  const server=document.querySelector<HTMLElement>('.server-art img')!
  const mobile=matchMedia('(max-width:760px)')
  let aimX=0,aimY=0,x=0,y=0,raf=0

  if(!reduced.matches&&scrollY<innerHeight/2){
    document.querySelectorAll('.bar,h1 span,.hero-copy p,.actions').forEach((el,i)=>enter(el,i*55,20,730))
    enter(phone,250,134,1150,10)
    enter(left,355,76,1080,-12)
    enter(right,415,86,1100,12)
    enter(done,495,55,930,4)
    enter(plane,580,27,1050,-12)
    enter(owl,540,32,880,-15)
    graph.animate([{clipPath:'inset(-5% 105% -5% -5%)'},{clipPath:'inset(-5%)'}],{duration:900,delay:650,easing:ease,fill:'backwards'})
    const rays=document.querySelector<SVGPathElement>('.rays path')!
    rays.animate([{strokeDasharray:65,strokeDashoffset:65},{strokeDasharray:65,strokeDashoffset:0}],{duration:590,delay:470,easing:ease,fill:'backwards'})
  }
  const visible=new IntersectionObserver(entries=>{
    for(const item of entries){
      if(!item.isIntersecting)continue
      const el=item.target
      if(el.matches('.playground')){
        enter(el.querySelector('.phone')!,30,95,1150,8)
      }else if(el.matches('.install-art')){
        enter(app,0,66,1000,18)
        enter(download,75,-48,1050,-18)
      }else if(el.matches('.server-art')){
        enter(server,0,72,1000,-8)
      }else if(el.matches('.feature-text,.demo-copy,.install-copy,.own-copy')){
        enter(el.querySelector('h2')!,0,30,730)
        enter(el.querySelector('p')!,65,15,670)
      }
      visible.unobserve(el)
    }
  },{rootMargin:'0px 0px -9% 0px'})
  document.querySelectorAll('.playground,.install-art,.server-art,.feature-text,.demo-copy,.install-copy,.own-copy').forEach(el=>visible.observe(el))

  const transform=(el:HTMLElement,dx:number,dy:number,r=0,scale=1)=>{
    el.style.transform='translate3d('+dx.toFixed(2)+'px,'+dy.toFixed(2)+'px,0) rotate('+r.toFixed(2)+'deg) scale('+scale.toFixed(4)+')'
  }
  const progress=(el:HTMLElement)=>{
    const rect=el.getBoundingClientRect()
    return Math.max(-1,Math.min(1,(innerHeight/2-rect.top-rect.height/2)/((rect.height+innerHeight)/2)))
  }
  const frame=()=>{
    raf=0
    updateTour()
    if(reduced.matches)return
    const top=Math.max(0,scrollY)
    const limit=hero.offsetHeight
    const size=mobile.matches?.5:1
    const installing=progress(app.parentElement!)
    const owning=progress(server.parentElement!)
    const trying=progress(demo)
    if(top<=limit){
      const t=top/limit
      x+=(aimX-x)*.095
      y+=(aimY-y)*.095
      transform(phone,-x*6,(t*69-4*y)*size,Math.min(4,8*t)+x*.7,1+.07*t)
      transform(left,x*19,(y*11-126*t)*size,-6*t)
      transform(right,x*13,(y*18-85*t)*size,5*t)
      transform(done,x*27,(y*24-167*t)*size,3*t)
      plane.style.translate=(t*126+x*16)+'px '+(-t*135+y*12)+'px'
      orbit.style.scale=String(1+t*.32)
      if(Math.abs(x-aimX)+Math.abs(y-aimY)>.012)request()
    }
    if(Math.abs(installing)<1){
      app.style.rotate=(installing*13)+'deg'
      download.style.translate='0 '+(-installing*84*size)+'px'
    }
    if(Math.abs(owning)<1)transform(server,0,-owning*52*size,owning*9)
    if(Math.abs(trying)<1)demo.querySelector<HTMLElement>('.orbit')!.style.scale=String(1+.22*trying)
  }
  function request(){if(!raf)raf=requestAnimationFrame(frame)}
  hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches)return
    aimX=e.clientX/innerWidth-.5
    aimY=e.clientY/innerHeight-.5
    request()
  })
  hero.addEventListener('pointerleave',()=>{aimX=aimY=0;request()})
  reduced.addEventListener('change',()=>{
    if(reduced.matches){
      for(const node of [left,right,phone,done,orbit,plane,download,server,app,demo.querySelector('.orbit')!])node.removeAttribute('style')
    }
    request()
  })
  addEventListener('scroll',request,{passive:true})
  addEventListener('resize',request)
  request()
}
