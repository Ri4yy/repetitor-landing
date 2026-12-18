import React from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/unbounded'
import '@/style.css'
import './frame.css'
import App from '@/App'
import { useAppStore } from '@/store/useAppStore'
import { prepareThreads } from './chat'
import { seed } from './data'
import type { UserRole } from '@/types/domain'

const root=createRoot(document.getElementById('root')!)
const roles=['TUTOR','STUDENT','PARENT']
function enter(role: UserRole) {
  if(!roles.includes(role))return
  const state=useAppStore.getState()
  const pupil=state.students[0]
  state.setAuthUser({id:role,role,email:'',studentId:pupil?.id,
    name:role==='TUTOR'?state.tutor.name:role==='PARENT'?'Ирина Соколова':pupil?.name||'Ученик'})
  state.setRole(role)
  useAppStore.setState({toasts:[],bookingWizard:{...state.bookingWizard,isOpen:false},
    subscriptionModalOpen:false,mascotCelebration:null})
  prepareThreads()
  root.render(<App key={role}/>)
  window.scrollTo(0,0)
}
seed()
const initial=new URLSearchParams(location.search).get('role') as UserRole
enter(roles.includes(initial)?initial:'TUTOR')
window.addEventListener('message',e=>{
  if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='role')return
  enter(e.data.role)
})
useAppStore.subscribe((s,prev)=>{
  if(s.activeTab!==prev.activeTab)window.scrollTo({top:0,behavior:'instant'})
})
window.parent.postMessage({type:'demo-ready',role:useAppStore.getState().role},location.origin)
addEventListener('keydown',event=>{
  if(event.key==='Escape')window.parent.postMessage({type:'close'},location.origin)
})
