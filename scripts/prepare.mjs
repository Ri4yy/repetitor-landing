// Build an offline edition from the client UI only. Never copy the app root or server modules.
import { readFile, mkdir, writeFile, copyFile, readdir } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import sharp from 'sharp'

const app = '../interactive-rep'
const dest = 'demo/generated'
const source = path => readFile(join(app,'src',path),'utf8').then(s=>s.replaceAll('\r\n','\n').replace(/^"use client";\n/,''))
const save = async (path, body) => {
  await mkdir(join(dest,dirname(path)),{recursive:true})
  await writeFile(join(dest,path),body)
}
function replaceBetween(s, a, b, text='') {
  const start = s.indexOf(a)
  const end = s.indexOf(b,start+1)
  if (start<0 || end<0) throw Error('Проверьте совместимость с interactive-rep. Не найден участок '+a)
  return s.slice(0,start)+text+s.slice(end)
}

const library = ['bookingUtils','excelExport','motion','security','studentUtils','utils']
for (const name of library) await save('lib/'+name+'.ts',await source('lib/'+name+'.ts'))
for (const file of ['types/domain.ts','store/useChatStore.ts']) await save(file,await source(file))
let store = await source('store/useAppStore.ts')
// No writing to the localStorage / IndexedDB of a visitor, even for an uploaded file.
store=replaceBetween(store,'const memoryStorageFallback', 'function addMinutesIso',`
const safeWebStorage: StateStorage = {
  getItem: () => null, setItem: () => {}, removeItem: () => {}
}
`).replaceAll('window.localStorage.getItem("atelier-ui-theme")','null')
     .replaceAll('window.localStorage.setItem("atelier-ui-theme", uiTheme);','')
await save('store/useAppStore.ts',store)

const dir=join(app,'src/components')
for(const entry of await readdir(dir,{recursive:true,withFileTypes:true})){
  if(!entry.isFile() || !entry.name.endsWith('.tsx'))continue
  const path='components/'+relative(dir,join(entry.parentPath,entry.name)).replaceAll('\\','/')
  if(/components\/(auth|legal)\/|PwaInstallBanner|ServiceWorkerRegistrar/.test(path))continue
  let s=await source(path)
  if(path.endsWith('/BookingBottomSheet.tsx')){
    // Use the app's own synchronous booking path.
    s=replaceBetween(s,'      if (authUser && (authUser.role === "STUDENT"', '      const result = createBooking({')
  }
  if(path.endsWith('/PushSimulatorSheet.tsx')){
    s=replaceBetween(s,'  useEffect(() => {\n    if (!isOpen', '  if (!isOpen) {')
    s=replaceBetween(s,'{/* Device Web Push Setup Card */}', '{/* Live Notifications Feed */}',
      '<p className="text-sm px-4 py-2">В демо уведомления видны только здесь.</p>')
  }
  if(path.endsWith('/ChatTab.tsx')) s='import { localChat as fetch } from "demo-chat"\n'+
    s.replace('placeholder="Напишите сообщение..."','placeholder="Сообщение…"')
  if(path.endsWith('/ProfileTab.tsx'))s=s
    .replace('href="/downloads/moi-zanyatiya.apk"','href="/downloads/moi-zanyatiya.apk" target="_blank"')
    .replace('/?invite=${student.parentInviteCode}', '/demo/?role=PARENT')
  if(path.endsWith('/TutorStudentsManager.tsx')||path.endsWith('/TutorAddStudentModal.tsx')){
    s=s.replace('/?invite=${selectedCode}', '/demo/?role=STUDENT')
       .replace('Приглашаю в личный кабинет', 'Приглашаю в учебное демо')
  }
  if(/\bfetch\(|new EventSource|serviceWorker\.register/.test(s) && !path.endsWith('/ChatTab.tsx')) throw Error('Сетевой вызов в '+path)
  await save(path,s)
}
let page=await source('app/page.tsx')
page=replaceBetween(page,'import { useWorkspaceSync','import { ToastViewport')
page=replaceBetween(page,'const WelcomeAuthGate','const CalendarGrid')
page=replaceBetween(page,'const AuthModal','const DocumentViewerModal')
page=replaceBetween(page,'const DocumentViewerModal','const TutorCancelLessonModal','import { DocumentViewerModal } from "@/components/booking/DocumentViewerModal"\n')
page=replaceBetween(page,'  const { mounted, authChecked','  const [pushSheetOpen', '  const appOrigin = window.location.origin\n')
page=replaceBetween(page,'  if (!mounted || !authChecked)', '  return (\n    <div\n      className={\n        isChatTab')
page=replaceBetween(page,'      {authModalOpen && (','      {previewAttachment && (')
page=page.replace(/import .*PwaInstallBanner.*\n/,'').replace('{!isChatTab && <PwaInstallBanner />}','')
  .replace('onOpenAuth={() => setAuthModalOpen(true)}','onOpenAuth={() => setActiveTab("profile")}')
await save('App.tsx',page)

let styles=await source('app/globals.css')
styles=styles.replace('@import "tailwindcss";','@import "tailwindcss" source(none);\n@source "./";')
  .replace('@import "./theme-apple.css";',await source('app/theme-apple.css'))
await save('style.css',styles)
for(const name of ['mascot','icons','downloads']) await mkdir('public/'+name,{recursive:true})
for(const path of ['icons/logo-64.png','favicon.png','downloads/moi-zanyatiya.apk'])
  await copyFile(join(app,'public',path),join('public',path))
for(const pose of ['study','wave','peek','calendar','celebrate']){
  const path='mascot/owl-'+pose+'.webp'
  await sharp(join(app,'public',path)).resize(560).webp({quality:91}).toFile(join('public',path))
}
