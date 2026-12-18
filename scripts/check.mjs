import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile, mkdir} from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('.review',{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:4192,open:false,strictPort:true}})
const address='http://127.0.0.1:4192'
const b=await chromium.launch({channel:'chrome'})
const errors=[]
async function open(width,height,reduce=true){
  const page=await b.newPage({viewport:{width,height},reducedMotion:reduce?'reduce':'no-preference',timezoneId:'Europe/Moscow'})
  page.setDefaultTimeout(4800)
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url())})
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin!==address||url.pathname.startsWith('/api/')){
      errors.push(url.pathname)
      return route.abort()
    }
    return route.continue()
  })
  await page.goto(address)
  await page.evaluate(()=>document.fonts.ready)
  return page
}
let current
try{
 const page=current=await open(1440,900)
 const demo=page.frameLocator('iframe')
 const text=t=>demo.getByText(t,{exact:true}).filter({visible:true}).first()
 const tab=async t=>demo.locator('nav').getByText(t,{exact:true}).click()
 const role=async name=>{
   await page.locator('[data-role="'+name+'"]').click()
   await text(name==='PARENT'?'Родитель':name==='STUDENT'?'Ученик':'Репетитор').waitFor()
 }
 await page.locator('.actions .primary').click()
 await text('Репетитор').waitFor()
 await demo.getByRole('button',{name:/Уведомления/}).click()
 await text('Алиса подтвердила занятие').waitFor()
 await demo.getByRole('button',{name:'Закрыть',exact:true}).click()
 await tab('Календарь')
 await text('Новое окно').click()
 await demo.getByText(/На всю неделю/).waitFor()
 await role('STUDENT')
 await tab('Календарь')
 await demo.getByRole('tab').nth(1).click()
 await demo.locator('[data-slot-card]').getByText('Записаться',{exact:true}).first().click()
 await demo.locator('#booking-topic-note').fill('Демо-задача по алгебре')
 await text('Перейти к оплате').click()
 await text('Списать 1 занятие').click()
 await text('Запись оформлена').waitFor()
 await role('PARENT')
 await text('5/10').waitFor()
 assert.equal(await demo.locator('nav').getByText('Чат').count(),0)
 await role('STUDENT')
 await tab('Чат')
 await demo.getByLabel('Текст сообщения').fill('Готово, спасибо!')
 await demo.getByLabel('Отправить сообщение').click()
 await text('Готово, спасибо!').waitFor()
 await role('TUTOR')
 await tab('Календарь')
 await demo.getByRole('tab').nth(1).click()
 await text('Демо-задача по алгебре').waitFor()
 await tab('Чат')
 await text('Алиса Соколова').click()
 await text('Готово, спасибо!').waitFor()
 await tab('Настройки')
 await text('Статистика').click()
 await text('Выгрузка в Excel (.xlsx)').waitFor()
 await tab('Материалы')
 await text('Библиотека · 1').click()
 await text('Уравнения и корни').waitFor()
 await page.locator('#expand-app').click()
 await page.locator('body.expanded #collapse').waitFor()
 await demo.getByText('Загружаем раздел…').waitFor({state:'hidden'})
 assert.ok((await page.locator('iframe').boundingBox()).width>430)
 await demo.locator('body').press('Escape')
 await page.locator('#collapse').waitFor({state:'hidden'})
 await page.locator('#reset-app').click()
 await text('Репетитор').waitFor()
 await role('PARENT')
 await text('6/10').waitFor()
 console.log('OK · real UI, isolated booking and chat, three roles, reports, expand/reset')
 await page.locator('#install .switch button').nth(1).click()
 await page.locator('.instructions').getByText(/Chrome/).waitFor()
 await page.locator('#install .switch button').nth(2).click()
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('a[download]').click()])
 const digest=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
 assert.equal(await digest(await download.path()),await digest('../interactive-rep/public/downloads/moi-zanyatiya.apk'))
 await page.locator('summary').first().click()
 assert.equal(await page.locator('details[open]').count(),1)
 await page.locator('.chapters button').last().click()
 assert.equal(await page.locator('.scene.active .ledger').count(),1)
 console.log('OK · installation switcher, APK hash, FAQ, reduced motion')
 await page.close()
 for(const [w,h] of [[1440,900],[1280,720],[1024,768],[820,1180],[768,1024],[390,844],[320,670]]){
   const p=current=await open(w,h,false)
   if(w===1440){
     await p.waitForTimeout(1700)
     await sharp(await p.screenshot()).resize(1200).jpeg({quality:90}).toFile('.review/hero.jpg')
     for(const [position,scene] of [[0,0],[.5,1],[1,2]]){
       await p.evaluate(t=>{const el=document.querySelector('#features');window.scrollTo({top:el.offsetTop+(el.offsetHeight-innerHeight)*t,behavior:'instant'})},position)
       await p.waitForTimeout(200)
       assert.equal(await p.locator('.scene').nth(scene).evaluate(el=>el.classList.contains('active')),true)
     }
   }
   if(w<=390){
     await p.locator('.menu-toggle').click()
     await p.locator('nav a[href="#demo"]').click()
     await p.waitForTimeout(1050)
     await p.locator('#expand-app').click()
     await p.frameLocator('iframe').locator('nav').getByText('Календарь').click()
     await p.frameLocator('iframe').getByText('Новое окно').waitFor()
     await p.locator('#collapse').click()
     await p.locator('[data-role="STUDENT"]').click()
     await p.frameLocator('iframe').getByText('Записаться',{exact:true}).first().waitFor()
   }
   const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth || [...document.querySelectorAll('h1,h2,.bar,.actions,.switch,.btn')].some(el=>el.getBoundingClientRect().right>innerWidth+1))
   assert.equal(overflow,false,'Horizontal overflow '+w)
   await p.close()
 }
 assert.deepEqual(errors,[])
 console.log('OK · scroll transitions and responsive layout, 320–1440px. No external API requests.')
} catch(error){
 if(current&&!current.isClosed()){
   await current.screenshot({path:'.review/failure.png'})
   console.log((await current.frameLocator('iframe').locator('body').innerText({timeout:1500}).catch(()=>'' )).slice(-600))
 }
 throw error
} finally {
 await b.close()
 await server.close()
}
