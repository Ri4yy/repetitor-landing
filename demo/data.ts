import { useAppStore } from '@/store/useAppStore'
import type { Booking, ScheduleSlot, StudentSummary, AppNotification, PaymentRecord } from '@/types/domain'

// Relative local dates keep the walkthrough usable every day and in any time zone.
export function dateAt(offset: number, hour: number, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export function seed() {
  const state = useAppStore.getInitialState()
  const subject = 'Математика'
  const tutor = { ...state.tutor, id:'teacher', name:'Елена Маркова', headline:'Математика ЕГЭ',
    monogram:'ЕМ', subjects:[subject,'Физика'], inviteCode:'DEMO', teachingFormat:'BOTH' as const,
    hourlyRateRub:1800, durationRatesRub:{45:1400,60:1800,90:2600}, offlineAddress:'Учебный класс' }
  const students: StudentSummary[] = ['Алиса Соколова','Саша Волков','Маша Белова','Антон Котов','Вика Фомина'].map((name,i)=>({
    ...state.student, id:'pupil-'+i, name, grade:i<3?'11 класс':'10 класс', goal:'Подготовка к ЕГЭ',
    monogram:name.split(' ').map(word=>word[0]).join(''), subject, subjects:[subject],
    completedLessons:12-i, attendanceRatePct:96, streakDays:5, longestStreak:7, xp:620, level:4,
    remainingLessons:i===3?1:6, totalLessons:10, parentInviteCode:'DEMO'+i, studentInviteCode:'TEST'+i,
    parentName:i===0?'Ирина Соколова':'',linkedParents:i===0?[{id:'family',name:'Ирина Соколова',
      relation:'Мама',phone:'',linkedAtIso:dateAt(-34,10)}]:[]
  }))
  const student=students[0]
  const slots:ScheduleSlot[]=[], bookings:Booking[]=[], payments:PaymentRecord[]=[]
  const topics=['Квадратные уравнения','Производная функции','Теория вероятностей','Площади фигур','Логарифмы']
  for(let day=-18;day<15;day++){
    for(const [index,hour] of [10,12,15,17,19].entries()){
      const startIso=dateAt(day,hour), endIso=dateAt(day,hour+1)
      const past=Date.parse(startIso)<Date.now()
      const free=!past && (index===1 || index===3 || day>6)
      const id='slot-'+day+'-'+hour
      const slot:ScheduleSlot={id,tutorId:tutor.id,startIso,endIso,durationMin:60,
        format:index===3?'OFFLINE':'ONLINE',status:free?'FREE':past?'COMPLETED':'BOOKED_BY_ME',subject}
      if(past && (index===1||index===3))continue
      slots.push(slot)
      if(free)continue
      const pupil=students[index===0?0:1+(Math.abs(day)+index)%4]
      const topic=topics[(Math.abs(day)+index)%topics.length]
      Object.assign(slot,{studentId:pupil.id,studentName:pupil.name,bookingId:'b-'+id,topic})
      bookings.push({id:slot.bookingId!,idempotencyKey:id,tutorId:tutor.id,studentId:pupil.id,slotId:id,startIso,
        durationMin:60,format:slot.format,subject,topic,status:past?'COMPLETED':'CONFIRMED',paymentMethod:'SUBSCRIPTION',
        paymentStatus:'PAID',amountRub:1800,homeworkDone:past && day<-1,attendanceConfirmed:true,createdAtIso:dateAt(day-2,9)})
      if(past) payments.push({id:'pay-'+id,idempotencyKey:id,studentId:pupil.id,studentName:pupil.name,
        bookingId:slot.bookingId,title:subject,amountRub:1800,method:index===2?'CASH':'PHONE_TRANSFER',
        status:'PAID',createdAtIso:startIso,confirmedAtIso:startIso})
    }
  }
  const mine=bookings.filter(b=>b.studentId===student.id)
  const next=mine.find(b=>b.status==='CONFIRMED')!
  const homework=mine.filter(b=>b.status==='COMPLETED').at(-1)!
  const notifications:AppNotification[]=(['TUTOR','STUDENT','PARENT'] as const).map((role,i)=>({
    id:'notice-'+i,scenario:'24h_reminder',targetRole:role,targetStudentId:student.id,relatedBookingId:next.id,
    title:i===0?'Алиса подтвердила занятие':'Ближайшее занятие',
    body:'Математика · '+next.topic+' · '+new Date(next.startIso).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}),
    createdAtIso:new Date().toISOString(),isRead:false,actions:[]
  }))
  const file={fileName:'Уравнения и корни.pdf',fileType:'pdf' as const,fileSizeLabel:'28 КБ',
    previewPages:['Решите уравнения.\n\n1. x² − 5x + 6 = 0\n2. 2x² − 8 = 0\n3. x² − 3x − 10 = 0\n\nПроверьте корни подстановкой.'],
    note:'Решите три уравнения и прикрепите фото решения.'}
  useAppStore.setState({
    ...state,role:'TUTOR',neonSyncStatus:'SYNCED',tutor,student,students,selectedStudentId:student.id,
    bookings,slots,payments,notifications,bookingWizard:{...state.bookingWizard,subject},
    subscription:{...state.subscription,id:'pass',title:'10 занятий',isActive:true,studentId:student.id,
      totalLessons:10,remainingLessons:6,pricePerLesson:1800,updatedAtIso:dateAt(-3,10)},
    modules:['Алгебра','Геометрия','Математический анализ'].map((title,i)=>({
      id:'mod-'+i,order:i+1,title,subject,description:'Подготовка к профильному ЕГЭ',studentId:student.id,
      status:'ACTIVE',progressPct:50,topics:[['Квадратные уравнения','Логарифмы','Степени'],['Площади','Векторы','Окружности'],['Производная','Экстремумы','Интегралы']][i]
      .map((title,j)=>({id:i+'-'+j,title,status:j===0?'MASTERED':j===1?'IN_PROGRESS':'TODO'}))
    })),
    attachments:[{...file,id:'file',category:'LESSON_MATERIAL',uploaderName:tutor.name,uploaderRole:'TUTOR',slotId:homework.slotId,
      studentId:student.id,studentName:student.name,bookingId:homework.id,uploadedAtIso:homework.startIso}],
    libraryItems:[{...file,id:'example',subject,title:'Уравнения и корни',topicTag:topics[0],assignedStudentIds:[student.id],createdAtIso:dateAt(-4,15)}],
    lessonReports:bookings.filter(b=>b.status==='COMPLETED').slice(0,-1).reverse().map(b=>({
      id:'rep-'+b.id,bookingId:b.id,slotId:b.slotId,studentId:b.studentId,studentName:students.find(s=>s.id===b.studentId)!.name,
      subject,topic:b.topic,masteryLevel:'MASTERED',homeworkStatus:'DONE',comment:'Самостоятельно решены 4 задачи из 5.',
      nextHomeworkNote:'Повторить формулы и решить задания на листе.',createdAtIso:b.startIso
    }))
  }, true)
}
