// Capture the real calendar in the light theme, with secondary filters collapsed for the cover.
import {chromium} from 'playwright'
import sharp from 'sharp'

const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:393,height:785},deviceScaleFactor:2,timezoneId:'Europe/Moscow',reducedMotion:'reduce'})
 await page.clock.setFixedTime(new Date('2026-12-15T09:10:00+03:00'))
 await page.goto((process.env.CHECK_URL||'http://127.0.0.1:4176')+'/demo/')
 await page.locator('nav').getByText('Календарь').click()
 const calendar='section[aria-label="Синхронизированный календарь занятий"]'
 await page.locator(calendar).waitFor()
 await page.evaluate(()=>document.documentElement.dataset.theme='apple')
 await page.addStyleTag({content:`
   html[data-theme] body,html[data-theme] #root>div,html[data-theme] header>div {background:#fff!important}
   header>div{padding-top:14px!important;padding-bottom:0!important}
   html[data-theme] header .font-editorial{font-weight:730!important;font-size:19px!important;letter-spacing:-.05em!important}
   html[data-theme] header img{width:37px;height:37px}
   main{padding-top:16px!important}
   html[data-theme] ${calendar}>div:first-child{padding:18px!important;border-radius:22px!important;background:#e8f3ff!important}
   html[data-theme] ${calendar} h2{font-size:30px!important;letter-spacing:-.055em!important}
   ${calendar}>div:first-child>div:nth-child(2),${calendar}>div:nth-child(3){display:none}
   html[data-theme] ${calendar}>div:first-child>div:first-child{gap:14px}
   html[data-theme] ${calendar}>div:first-child button{font-size:14px!important;padding-inline:18px!important;min-height:39px}
   html[data-theme] [data-slot-card]{border-radius:20px!important;background:#eff7ff!important}
 `})
 await page.evaluate(()=>document.fonts.ready)
 await page.waitForTimeout(600)
 await sharp(await page.screenshot()).webp({quality:95}).toFile('public/assets/screen.webp')
} finally {await browser.close()}
