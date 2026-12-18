import { useAppStore } from '@/store/useAppStore'
import { useChatStore } from '@/store/useChatStore'
import type { ChatMessage } from '@/types/domain'

const history = new Map<string, ChatMessage[]>()

export function prepareThreads() {
  const { students, tutor, role, student }=useAppStore.getState()
  const chat=useChatStore.getState()
  chat.resetChat()
  if(role==='PARENT')return
  chat.setSseConnected(true)
  chat.setThreads((role==='STUDENT'?[student]:students).map(pupil=>{
    if(!history.has(pupil.id)){
      history.set(pupil.id,['Добрый день! Пришлю задачи прямо здесь.', 'Спасибо! Можно на уроке разобрать третью задачу?', 'Да, начнём с неё.'].map((body,i)=>({
        id:pupil.id+'-'+i,tutorId:tutor.id,studentId:pupil.id,senderRole:i===1?'STUDENT':'TUTOR',
        senderName:i===1?pupil.name:tutor.name,body,readAtIso:new Date().toISOString(),
        createdAtIso:new Date(Date.now()-(3-i)*600000).toISOString()
      })))
    }
    const last=history.get(pupil.id)!.at(-1)!
    return {tutorId:tutor.id,studentId:pupil.id,counterpartName:role==='TUTOR'?pupil.name:tutor.name,
      counterpartSubtitle:role==='TUTOR'?pupil.grade:tutor.headline,lastMessageBody:last.body,
      lastMessageSenderRole:last.senderRole,lastMessageHasAttachment:!!last.attachment,
      lastMessageReadAtIso:last.readAtIso,lastMessageAtIso:last.createdAtIso,unreadCount:0}
  }))
}

// Only the ChatTab module uses this adapter. No global fetch override.
export async function localChat(path:string, options:RequestInit={}) {
  const url = new URL(path,location.origin)
  const payload = JSON.parse(String(options.body||'{}'))
  const id = payload.studentId || url.searchParams.get('studentId')
  const rows=history.get(id)||[]
  if(url.pathname.endsWith('/read'))return Response.json({ok:true})
  if(options.method!=='POST')return Response.json({messages:rows,hasMore:false})
  const {tutor,role,student}=useAppStore.getState()
  const file=payload.attachment
  const message:ChatMessage={
    id:'chat-'+payload.clientMsgId,clientMsgId:payload.clientMsgId,tutorId:tutor.id,studentId:id,
    senderRole:role==='TUTOR'?'TUTOR':'STUDENT',senderName:role==='TUTOR'?tutor.name:student.name,body:payload.body,
    readAtIso:null,createdAtIso:new Date().toISOString(),deliveryStatus:'sent',
    attachment:file?{name:file.name,mime:file.mime,size:Math.round(file.dataUrl.length*.75),
      kind:file.mime.startsWith('image/')?'image':'file',url:file.dataUrl}:null
  }
  history.set(id,[...rows,message])
  return Response.json({ok:true,message})
}
