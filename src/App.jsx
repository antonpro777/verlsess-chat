import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown, ArrowLeft, ArrowUp, AudioLines, Check, CheckCheck, ChevronDown, CircleHelp,
  Download, File, Image as ImageIcon, Lock, LogIn, LogOut, Mic, MoreHorizontal, Paperclip,
  Play, Plus, Search, Send, Settings, ShieldCheck, Smile, Sparkles, StopCircle, Upload,
  UserRound, Users, X, Eye, Volume2, Camera, MessageCircle, Menu
} from 'lucide-react'
import { isSupabaseConfigured, supabase, internalEmail } from './lib/supabase'

const prettySize = (n=0) => n < 1024 ? n + ' B' : n < 1048576 ? (n/1024).toFixed(1)+' KB' : (n/1048576).toFixed(1)+' MB'
const initials = (name='?') => name.slice(0,2).toUpperCase()
const formatTime = (date) => new Date(date).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})
const formatDuration = (s=0) => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`
const waves = (seed=1,count=38) => Array.from({length:count},(_,i)=>Math.max(4,Math.round((Math.sin((i+seed)*1.71)*.5+.5)*27 + (Math.cos((i+seed)*.39)*.5+.5)*20)))
const compressWaveform = (samples,count=48) => {if(!samples?.length)return waves(3,count);return Array.from({length:count},(_,i)=>{const start=Math.floor(i*samples.length/count),end=Math.max(start+1,Math.floor((i+1)*samples.length/count));const slice=samples.slice(start,end);return Math.max(4,Math.round(slice.reduce((sum,n)=>sum+n,0)/slice.length))})}

function Avatar({src,name='V',size='md',online=false}) {
  return <span className={`avatar avatar-${size}`}>
    {src ? <img src={src} alt="" /> : <span>{initials(name)}</span>}
    {online && <i className="online-dot" />}
  </span>
}

function AuthScreen({onAuth}) {
  const [mode,setMode] = useState('signup')
  const [displayName,setDisplayName] = useState('')
  const [username,setUsername] = useState('')
  const [telegramUsername,setTelegramUsername] = useState('')
  const [password,setPassword] = useState('')
  const [confirm,setConfirm] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [showPass,setShowPass] = useState(false)
  const checks = useMemo(()=>({
    length:password.length>=8, upper:/[A-Z]/.test(password), lower:/[a-z]/.test(password),
    number:/\d/.test(password)
  }),[password])
  const score = Object.values(checks).filter(Boolean).length
  const validName = /^[a-zA-Z0-9_]{3,24}$/.test(username)
  const cleanTelegram = telegramUsername.trim().replace(/^@/,'')
  const validTelegram = !cleanTelegram || /^[A-Za-z0-9_]{5,32}$/.test(cleanTelegram)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (!isSupabaseConfigured) { setError('Подключение Supabase ещё не настроено.'); return }
    if (!validName) { setError('Юзернейм: 3–24 символа, латиница, цифры и _.'); return }
    if (mode==='signup' && !displayName.trim()) { setError('Укажи своё имя.'); return }
    if (mode==='signup' && !validTelegram) { setError('Telegram username: 5–32 символа, латиница, цифры и _.'); return }
    if (mode==='signup' && (score<4 || password!==confirm)) { setError(password!==confirm?'Пароли не совпадают.':'Придумай более сложный пароль.'); return }
    setBusy(true)
    try {
      const email=internalEmail(username)
      const result = mode==='signup'
        ? await supabase.auth.signUp({email,password,options:{data:{name:displayName.trim(),username:username.toLowerCase(),telegram_username:cleanTelegram}}})
        : await supabase.auth.signInWithPassword({email,password})
      if (result.error) throw result.error
      if (mode==='signup' && !result.data.session) throw new Error('Включено подтверждение email. Для входа по логину отключи Email confirmations в настройках Supabase Auth.')
      if (result.data.session) onAuth(result.data.session,mode==='signup')
    } catch(err) { setError(err.message || 'Не удалось выполнить вход.') }
    finally { setBusy(false) }
  }
  return <main className="auth-page">
    <div className="auth-glow glow-a"/><div className="auth-glow glow-b"/>
    <section className="auth-card">
      <div className="brand-lockup"><div className="brand-mark"><span/><span/><span/></div><div><b>vrlss</b><small>YOUR SPACE TO TALK</small></div></div>
      <div className="auth-orbit"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core"><MessageCircle size={31}/><i/></div><span className="orbit-spark spark-one">✦</span><span className="orbit-spark spark-two">✧</span></div>
      <div className="auth-heading"><div className="eyebrow"><Sparkles size={13}/> ОБЩЕНИЕ БЕЗ ГРАНИЦ</div><h1>{mode==='signup'?'Твоё место. Твои люди.':'С возвращением.'}</h1><p>{mode==='signup'?'Создай аккаунт и присоединяйся к разговору.':'Войди, чтобы продолжить общение.'}</p></div>
      <form className="auth-form" onSubmit={submit}>
        {mode==='signup' && <label>Имя<input autoComplete="name" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Как тебя зовут" maxLength={40}/></label>}
        <label>Юзернейм<input autoComplete="username" value={username} onChange={e=>setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g,''))} placeholder="например, alex_07" maxLength={24}/></label>
        {mode==='signup' && <label>Юзернейм в Telegram <span className="field-hint">Необязательно, можно с @</span><input value={telegramUsername} onChange={e=>setTelegramUsername(e.target.value.replace(/^@/,'').replace(/[^a-zA-Z0-9_]/g,''))} placeholder="например, alex_telegram" maxLength={32}/></label>}
        <label>Пароль<div className="password-field"><input type={showPass?'text':'password'} autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Введи пароль"/><button type="button" className="plain-icon" onClick={()=>setShowPass(!showPass)}>{showPass?'Скрыть':'Показать'}</button></div></label>
        {mode==='signup' && <>
          <div className="strength"><div className="strength-bars">{[1,2,3,4].map(n=><i key={n} className={score>=n?'filled':''}/>) }</div><span>{score<2?'Слабый':score<4?'Средний':'Надёжный'} пароль</span></div>
          <div className="password-rules">{[['length','8+ символов'],['upper','Заглавная латинская'],['lower','Строчная латинская'],['number','Цифра']].map(([key,label])=><span className={checks[key]?'ok':''} key={key}><Check size={11}/>{label}</span>)}</div>
          <label>Повтори пароль<input type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Повтори пароль"/></label>
        </>}
        {error && <div className="form-error">{error}</div>}
        <button className="primary-button" disabled={busy || !isSupabaseConfigured}>{busy?'Подожди…':mode==='signup'?'Создать аккаунт':'Войти'}<ArrowUp size={17}/></button>
        {!isSupabaseConfigured && <div className="setup-hint"><Lock size={14}/> Подключение базы данных ожидает настройки проекта Supabase.</div>}
      </form>
      <div className="auth-switch">{mode==='signup'?'Уже есть аккаунт?':'Впервые здесь?'} <button onClick={()=>{setMode(mode==='signup'?'login':'signup');setError('')}}>{mode==='signup'?'Войти':'Создать аккаунт'}</button></div>
      <div className="auth-foot"><ShieldCheck size={13}/> Личные сообщения доступны только участникам чата</div>
    </section>
    <div className="auth-bottom">VRLSS <span>•</span> A LITTLE SPACE FOR EVERYONE</div>
  </main>
}

function Waveform({values,active=false}) {
  return <div className={`waveform ${active?'wave-active':''}`}>{values.map((v,i)=><i key={i} style={{height:v+'px',animationDelay:(i%12)*.035+'s'}}/>)}</div>
}

function VoiceMessage({message,own}) {
  const audioRef=useRef(null)
  const [playing,setPlaying]=useState(false)
  const [progress,setProgress]=useState(0)
  const duration=message.duration || 1
  useEffect(()=>{
    const a=audioRef.current;if(!a)return
    const update=()=>setProgress(a.currentTime/duration)
    const end=()=>{setPlaying(false);setProgress(0)}
    a.addEventListener('timeupdate',update);a.addEventListener('ended',end)
    return()=>{a.removeEventListener('timeupdate',update);a.removeEventListener('ended',end)}
  },[duration])
  const toggle=async()=>{const a=audioRef.current;if(!a)return;if(playing){a.pause();setPlaying(false)}else{try{await a.play();setPlaying(true)}catch{}}}
  return <div className={`voice-card ${own?'voice-own':''}`}>
    <audio ref={audioRef} src={message.file_url} preload="metadata"/>
    <button className="voice-play" onClick={toggle} aria-label={playing?'Пауза':'Воспроизвести'}>{playing?<span className="pause-symbol">Ⅱ</span>:<Play size={16} fill="currentColor"/>}</button>
    <div className="voice-main"><div className="voice-wave-wrap"><Waveform values={message.waveform?.length?message.waveform:waves(message.id?.length||3,42)} active={playing}/><div className="wave-progress" style={{width:(progress*100)+'%'}}/></div><div className="voice-meta"><span>{playing?formatDuration(progress*duration):formatDuration(duration)}</span><span>ГОЛОСОВОЕ</span></div></div>
  </div>
}

function MessageBubble({message,own,onReply,onSeen,allMessages,viewers=[],onShowViewers,showViewers}) {
  const messageRef=useRef(null)
  const downloadFile=async(e)=>{e.preventDefault();try{const response=await fetch(message.file_url);if(!response.ok)throw new Error('download');const blob=await response.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=message.file_name||'vrlss-file';document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000)}catch{window.open(message.file_url,'_blank','noopener,noreferrer')}}
  useEffect(()=>{if(own||!message.id||!messageRef.current)return;const node=messageRef.current;const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRect.height>=Math.min(80,entry.boundingClientRect.height*.5))){onSeen?.(message.id);observer.disconnect()}},{threshold:[0,.25,.5]});observer.observe(node);return()=>observer.disconnect()},[message.id,own])
  const file=message.file_url
  const replied=message.reply_to ? allMessages.find(item=>item.id===message.reply_to) : null
  return <div ref={messageRef} className={`message-row ${own?'mine':'theirs'}`}>
    <Avatar name={message.username} src={message.avatar_url} size="sm"/>
    <div className="message-content">
      <div className="message-author"><b>{message.display_name||message.username}</b>{message.display_name&&message.username&&message.display_name!==message.username&&<small>@{message.username}</small>}</div>
      <div className="bubble-wrap">
        <div className={`message-bubble ${own?'bubble-own':''} ${message.kind==='voice'?'bubble-voice':''}`}>
          {message.reply_to && <div className="reply-quote"><span>{replied?.display_name||replied?.username||'Ответ'}</span><p>{replied?.content || (replied?.kind==='voice'?'Голосовое сообщение':replied?.file_name||'Вложение')}</p></div>}
          {message.kind==='voice' ? <VoiceMessage message={message} own={own}/> :
            message.kind==='image' ? <a href={file} target="_blank" rel="noreferrer" className="image-attachment" onClick={e=>{e.preventDefault();window.dispatchEvent(new CustomEvent('vrlss:lightbox',{detail:file}))}}><img src={file} alt={message.file_name||'Изображение'}/></a> :
            message.kind==='video' ? <video className="video-attachment" src={file} controls/> :
            message.kind==='file' ? <a className="file-attachment" href={file} onClick={downloadFile}><span className="file-icon"><File size={18}/></span><span><b>{message.file_name||'Файл'}</b><small>{prettySize(message.file_size)}</small></span><Download size={16}/></a> :
            <p className="message-text">{message.content}</p>}
          <div className="bubble-footer"><time>{formatTime(message.created_at)}</time>{own&&<span className="message-status"><CheckCheck size={14}/></span>}</div>
        </div>
        <button className="reply-action" title="Ответить" onClick={()=>onReply(message)}><ArrowLeft size={13}/></button>
      </div>
      <div className="message-stats"><button className="views-button" onClick={onShowViewers}><Eye size={12}/>{message.views_count??0}</button><button onClick={()=>onReply(message)}><MessageCircle size={12}/> Ответить</button></div>{showViewers&&<div className="viewers-panel"><b>Просмотрели ({viewers.length})</b>{viewers.length?viewers.map((v,i)=><div key={v.user_id||i}><Avatar src={v.avatar_url} name={v.name||v.username} size="xs"/><span>{v.name||v.username||'Участник'}</span><time>{v.viewed_at?formatTime(v.viewed_at):''}</time></div>):<small>Пока никто не просмотрел</small>}</div>}
    </div>
  </div>
}

function App() {
  const [session,setSession]=useState(null)
  const [welcome,setWelcome]=useState(false)
  const [profile,setProfile]=useState(null)
  const [messages,setMessages]=useState([])
  const [online,setOnline]=useState(0)
  const [onlineIds,setOnlineIds]=useState([])
  const [total,setTotal]=useState(0)
  const [draft,setDraft]=useState('')
  const [reply,setReply]=useState(null)
  const [sending,setSending]=useState(false)
  const sendingRef=useRef(false)
  const [settings,setSettings]=useState(false)
  const [profileName,setProfileName]=useState('')
  const [displayName,setDisplayName]=useState('')
  const [telegramUsername,setTelegramUsername]=useState('')
  const [avatarUrl,setAvatarUrl]=useState('')
  const [avatarFile,setAvatarFile]=useState(null)
  const [avatarCandidates,setAvatarCandidates]=useState([])
  const avatarPreviewUrl=useMemo(()=>avatarFile?URL.createObjectURL(avatarFile):null,[avatarFile])
  const avatarCandidateUrls=useMemo(()=>avatarCandidates.map(file=>URL.createObjectURL(file)),[avatarCandidates])
  useEffect(()=>()=>{if(avatarPreviewUrl)URL.revokeObjectURL(avatarPreviewUrl)},[avatarPreviewUrl])
  useEffect(()=>()=>{avatarCandidateUrls.forEach(url=>URL.revokeObjectURL(url))},[avatarCandidateUrls])
  const [cropZoom,setCropZoom]=useState(1)
  const [cropOffset,setCropOffset]=useState({x:50,y:50})
  const cropDrag=useRef(null)
  const [uploading,setUploading]=useState(false)
  const [recording,setRecording]=useState(false)
  const [locked,setLocked]=useState(false)
  const [recordTime,setRecordTime]=useState(0)
  const [recordWave,setRecordWave]=useState([])
  const [mobileMenu,setMobileMenu]=useState(false)
  const [toast,setToast]=useState('')
  const [draggingFiles,setDraggingFiles]=useState(false)
  const [search,setSearch]=useState('')
  const [pickerOpen,setPickerOpen]=useState(false)
  const [lightbox,setLightbox]=useState(null)
  const [viewers,setViewers]=useState({})
  const [showViewers,setShowViewers]=useState(null)
  const [memberResults,setMemberResults]=useState([])
  const [selectedMember,setSelectedMember]=useState(null)
  const [theme,setTheme]=useState(()=>localStorage.getItem('vrlss-theme')||'dark')
  const bottomRef=useRef(null)
  const inputRef=useRef(null)
  const fileRef=useRef(null)
  const avatarRef=useRef(null)
  const mediaRef=useRef(null)
  const recorderRef=useRef(null)
  const recordWaveRef=useRef([])
  const chunksRef=useRef([])
  const streamRef=useRef(null)
  const audioContextRef=useRef(null)
  const rafRef=useRef(null)
  const startY=useRef(0)
  const recordStart=useRef(0)
  const lastWaveSample=useRef(0)
  const recordPressActive=useRef(false)
  const lockedRef=useRef(false)
  const replyTarget=useMemo(()=>reply?messages.find(m=>m.id===reply.id)||reply:null,[reply,messages])
  useEffect(()=>{localStorage.setItem('vrlss-theme',theme)},[theme])
  useEffect(()=>{const open=e=>setLightbox(e.detail);window.addEventListener('vrlss:lightbox',open);return()=>window.removeEventListener('vrlss:lightbox',open)},[])
  useEffect(()=>{if(!session||!search.trim()){setMemberResults([]);return}let active=true;const timer=setTimeout(async()=>{const q=search.trim().replace(/^@/,'').replace(/[^a-zA-Z0-9_ ]/g,'').trim();if(q.length<2)return;const {data}=await supabase.from('profiles').select('id,name,username,avatar_url,last_seen').or(`username.ilike.%${q}%,name.ilike.%${q}%`).neq('id',session.user.id).limit(8);if(active)setMemberResults(data||[])},220);return()=>{active=false;clearTimeout(timer)}},[search,session])

  const notify=useCallback((text)=>{setToast(text);window.setTimeout(()=>setToast(''),2600)},[])
  const handleAuth=(nextSession,isNew=false)=>{setSession(nextSession);if(isNew){setWelcome(true);window.setTimeout(()=>setWelcome(false),2100)}}
  useEffect(()=>{if(!supabase)return;supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));return()=>subscription.unsubscribe()},[])
  useEffect(()=>{
    if(!session||!supabase)return
    let channel
    const load=async()=>{
      const uid=session.user.id
      const {data:profileData}=await supabase.from('profiles').select('*').eq('id',uid).maybeSingle()
      if(profileData){setProfile(profileData);setProfileName(profileData.username);setDisplayName(profileData.name||'');setTelegramUsername(profileData.telegram_username||'');setAvatarUrl(profileData.avatar_url||'')}
      const {data}=await supabase.from('messages').select('*, profiles(username,name,avatar_url)').order('created_at',{ascending:true}).limit(150)
      if(data)setMessages(data.map(m=>({...m,username:m.profiles?.username||'user',display_name:m.profiles?.name||'',avatar_url:m.profiles?.avatar_url})))
      const messageIds=(data||[]).map(m=>m.id)
      if(messageIds.length){const {data:seenRows}=await supabase.from('message_views').select('message_id,user_id,viewed_at,profiles(username,name,avatar_url)').in('message_id',messageIds);if(seenRows){const grouped={};for(const row of seenRows){(grouped[row.message_id]||= []).push({...row.profiles,user_id:row.user_id,viewed_at:row.viewed_at})}setViewers(grouped)}}
      const {count}=await supabase.from('profiles').select('*',{count:'exact',head:true});setTotal(count||0)
    }
    load()
    channel=supabase.channel('vrlss-lobby',{config:{presence:{key:session.user.id}}})
      .on('postgres_changes',{event:'*',schema:'public',table:'messages'},async(payload)=>{
        if(payload.eventType==='INSERT'){
          const {data}=await supabase.from('messages').select('*, profiles(username,name,avatar_url)').eq('id',payload.new.id).single()
          if(data)setMessages(prev=>prev.some(m=>m.id===data.id)?prev:[...prev,{...data,username:data.profiles?.username||'user',display_name:data.profiles?.name||'',avatar_url:data.profiles?.avatar_url}])
        }
      })
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages'},payload=>setMessages(prev=>prev.map(m=>m.id===payload.new.id?{...m,...payload.new}:m)))
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'message_views'},async(payload)=>{const {data:seen}=await supabase.from('profiles').select('id,username,name,avatar_url').eq('id',payload.new.user_id).maybeSingle();if(seen)setViewers(prev=>({...prev,[payload.new.message_id]:[...(prev[payload.new.message_id]||[]).filter(v=>v.user_id!==seen.id),{...seen,user_id:seen.id,viewed_at:payload.new.viewed_at}]}))})
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'profiles'},()=>supabase.from('profiles').select('*',{count:'exact',head:true}).then(({count})=>setTotal(count||0)))
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'profiles'},payload=>setMessages(prev=>prev.map(m=>m.user_id===payload.new.id?{...m,username:payload.new.username,display_name:payload.new.name,avatar_url:payload.new.avatar_url}:m)))
      .on('presence',{event:'sync'},()=>{const ids=Object.keys(channel.presenceState());setOnline(ids.length);setOnlineIds(ids)})
      .subscribe(async status=>{if(status==='SUBSCRIBED')await channel.track({online_at:new Date().toISOString()})})
    return()=>{if(channel)supabase.removeChannel(channel)}
  },[session])
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:'smooth'})},[messages,recording,locked])
  useEffect(()=>{if(!session||!supabase)return;const update=()=>supabase.from('profiles').update({last_seen:new Date().toISOString()}).eq('id',session.user.id);update();const id=setInterval(update,30000);const onVisible=()=>{if(document.visibilityState==='visible')update()};document.addEventListener('visibilitychange',onVisible);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',onVisible)}},[session])

  const markSeen=async(id)=>{
    if(!supabase||!session)return
    const {data,error}=await supabase.from('message_views').upsert({message_id:id,user_id:session.user.id},{onConflict:'message_id,user_id',ignoreDuplicates:true}).select('message_id,user_id,viewed_at').maybeSingle()
    if(!error&&data&&!viewers[id]?.some(v=>v.user_id===session.user.id))setViewers(prev=>({...prev,[id]:[...(prev[id]||[]),{user_id:session.user.id,username, name:displayName,avatar_url:avatarUrl,viewed_at:data.viewed_at}]}))
  }
  const sendMessage=async(content=draft,kind='text',extra={})=>{
    if(!supabase||!session||sendingRef.current)return
    if(kind==='text'&&!content.trim())return
    sendingRef.current=true
    setSending(true)
    try{
      const row={user_id:session.user.id,content:kind==='text'?content.trim():null,kind,reply_to:replyTarget?.id||null,...extra}
      const {data,error}=await supabase.from('messages').insert(row).select('*, profiles(username,name,avatar_url)').single()
      if(error)throw error
      setMessages(prev=>prev.some(m=>m.id===data.id)?prev:[...prev,{...data,username:data.profiles?.username||profile?.username||'user',display_name:data.profiles?.name||profile?.name||'',avatar_url:data.profiles?.avatar_url||avatarUrl}])
      setDraft('');setReply(null);setPickerOpen(false)
    }catch(error){notify(error?.message||'Не удалось отправить сообщение.')}
    finally{sendingRef.current=false;setSending(false)}
  }
  const uploadToR2=async(file,fallbackBucket='chat-files')=>{
    const {data:{session:currentSession}}=await supabase.auth.getSession()
    if(!currentSession?.access_token)throw new Error('Сессия истекла. Войди в аккаунт снова.')
    const response=await fetch('/api/r2-upload',{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':`Bearer ${currentSession.access_token}`},
      body:JSON.stringify({fileName:file.name,contentType:file.type||'application/octet-stream',size:file.size})
    })
    const payload=await response.json().catch(()=>({}))
    // Until R2 credentials are configured in Vercel, keep uploads working via the existing bucket.
    if(response.status===503){
      const safeName=file.name.replace(/[^\\w.-]/g,'_')||'upload'
      const path=`${session.user.id}/${Date.now()}-${safeName}`
      const {error}=await supabase.storage.from(fallbackBucket).upload(path,file,{upsert:false,contentType:file.type||undefined})
      if(error)throw error
      return supabase.storage.from(fallbackBucket).getPublicUrl(path).data.publicUrl
    }
    if(!response.ok)throw new Error(payload.error||'Не удалось подготовить загрузку файла.')
    const uploaded=await fetch(payload.uploadUrl,{method:'PUT',headers:{'Content-Type':file.type||'application/octet-stream'},body:file})
    if(!uploaded.ok)throw new Error('Cloudflare R2 отклонил загрузку. Проверьте CORS и настройки бакета.')
    return payload.publicUrl
  }
  const uploadAndSend=async(file)=>{
    if(!file||!supabase||!session)return
    if(file.size>50*1024*1024){notify('Файл больше 50 МБ.');return}
    const safeName=file.name.replace(/[^\\w.-]/g,'_')||'upload'
    const path=`${session.user.id}/${Date.now()}-${safeName}`
    setUploading(true)
    try{
      const publicUrl=await uploadToR2(file)
      const kind=file.type.startsWith('image/')?'image':file.type.startsWith('video/')?'video':'file'
      await sendMessage('',kind,{file_url:publicUrl,file_name:file.name,file_size:file.size})
    }catch(error){notify(error?.message||'Не удалось загрузить файл.')}
    finally{setUploading(false)}
  }
  const startRecording=async()=>{
    if(!supabase||!session){notify('Сначала подключи аккаунт.');return}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true})
      streamRef.current=stream
      const supportedType=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(type=>MediaRecorder.isTypeSupported?.(type));const recorder=supportedType?new MediaRecorder(stream,{mimeType:supportedType}):new MediaRecorder(stream)
      recorderRef.current=recorder;chunksRef.current=[]
      const ctx=new (window.AudioContext||window.webkitAudioContext)()
      audioContextRef.current=ctx
      const source=ctx.createMediaStreamSource(stream), analyser=ctx.createAnalyser()
      analyser.fftSize=128;source.connect(analyser)
      const data=new Uint8Array(analyser.frequencyBinCount)
      const draw=()=>{analyser.getByteFrequencyData(data);const now=Date.now();if(now-lastWaveSample.current>=100){const value=Math.max(4,Math.round(data.reduce((a,b)=>a+b,0)/data.length/2.7));recordWaveRef.current=[...recordWaveRef.current,value];setRecordWave(recordWaveRef.current.slice(-48));lastWaveSample.current=now}rafRef.current=requestAnimationFrame(draw)}
      draw()
      recorder.ondataavailable=e=>{if(e.data.size)chunksRef.current.push(e.data)}
      recorder.onstop=async()=>{
        cancelAnimationFrame(rafRef.current);stream.getTracks().forEach(t=>t.stop())
        try{await ctx.close()}catch{}
        const blob=new Blob(chunksRef.current,{type:recorder.mimeType||'audio/webm'})
        const duration=Math.max(1,Math.round((Date.now()-recordStart.current)/1000))
        const waveform=compressWaveform(recordWaveRef.current,48)
        setRecording(false);setLocked(false);lockedRef.current=false;recordPressActive.current=false;setRecordTime(0);setRecordWave([]);recordWaveRef.current=[]
        if(blob.size>0){
          const extension=blob.type.includes('mp4')?'m4a':'webm'
          const file=new File([blob],'voice-'+Date.now()+'.'+extension,{type:blob.type})
          const path=session.user.id+'/voice-'+Date.now()+'.'+extension
          setUploading(true)
          try{
            const publicUrl=await uploadToR2(file)
            await sendMessage('', 'voice',{file_url:publicUrl,file_name:file.name,file_size:file.size,duration,waveform})
          }catch(error){notify(error?.message||'Не удалось отправить голосовое сообщение.')}
          finally{setUploading(false)}
        }
        chunksRef.current=[]
      }
      recordStart.current=Date.now();lastWaveSample.current=0;recorder.start(200);setRecording(true);setLocked(lockedRef.current)
      const timer=setInterval(()=>setRecordTime(Math.floor((Date.now()-recordStart.current)/1000)),250)
      recorderRef.current._timer=timer
      if(!recordPressActive.current&&!lockedRef.current)window.setTimeout(()=>stopRecording(false),0)
    }catch{recordPressActive.current=false;notify('Разреши доступ к микрофону в браузере.')}
  }
  const stopRecording=(discard=false)=>{
    const rec=recorderRef.current;if(!rec||rec.state==='inactive')return
    clearInterval(rec._timer)
    if(discard)rec.onstop=()=>{streamRef.current?.getTracks().forEach(t=>t.stop());cancelAnimationFrame(rafRef.current);audioContextRef.current?.close();setRecording(false);setLocked(false);lockedRef.current=false;recordPressActive.current=false;setRecordWave([]);recordWaveRef.current=[];setRecordTime(0)}
    rec.stop()
  }
  const pointerDown=async(e)=>{if(draft.trim())return;e.preventDefault();recordPressActive.current=true;lockedRef.current=false;startY.current=e.clientY;e.currentTarget.setPointerCapture?.(e.pointerId);await startRecording()}
  const pointerMove=(e)=>{if(!recordPressActive.current||lockedRef.current)return;const delta=startY.current-e.clientY;if(delta>75){lockedRef.current=true;setLocked(true)}}
  const pointerUp=()=>{recordPressActive.current=false;if(recording&&!lockedRef.current)stopRecording(false)}
  useEffect(()=>{if(!recording)return;const move=e=>pointerMove(e);const up=()=>pointerUp();window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up)}},[recording,locked])
  const makeCroppedAvatar=async(file)=>{
    if(!file)return null
    const bitmap=await createImageBitmap(file)
    const side=Math.min(bitmap.width,bitmap.height)/cropZoom
    const sx=(bitmap.width-side)*(cropOffset.x/100)
    const sy=(bitmap.height-side)*(cropOffset.y/100)
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512
    const ctx=canvas.getContext('2d')
    ctx.drawImage(bitmap,sx,sy,side,side,0,0,512,512);bitmap.close?.()
    return await new Promise(resolve=>canvas.toBlob(blob=>resolve(blob?new File([blob],'vrlss-avatar.jpg',{type:'image/jpeg'}):file),'image/jpeg',.9))
  }
  const saveProfile=async()=>{
    if(!supabase||!session)return
    if(!displayName.trim()){notify('Укажи своё имя.');return}
    if(!/^[a-zA-Z0-9_]{3,24}$/.test(profileName)){notify('Юзернейм: 3–24 символа, латиница, цифры и _.');return}
    const cleanTelegram=telegramUsername.trim().replace(/^@/,'')
    if(cleanTelegram&&!/^[A-Za-z0-9_]{5,32}$/.test(cleanTelegram)){notify('Telegram username: 5–32 символа, латиница, цифры и _.');return}
    setUploading(true)
    let nextAvatar=avatarUrl
    if(avatarFile){let cropped;try{cropped=await makeCroppedAvatar(avatarFile)}catch{notify('Не удалось обработать изображение.');setUploading(false);return}try{nextAvatar=await uploadToR2(cropped||avatarFile,'avatars')}catch(error){notify(error?.message||'Не удалось загрузить аватар.');setUploading(false);return}}
    const {error}=await supabase.from('profiles').update({name:displayName.trim(),username:profileName.toLowerCase(),telegram_username:cleanTelegram||null,avatar_url:nextAvatar}).eq('id',session.user.id)
    if(error)notify(error.message);else{setProfile({...profile,name:displayName.trim(),username:profileName.toLowerCase(),telegram_username:cleanTelegram||null,avatar_url:nextAvatar});setAvatarUrl(nextAvatar);setAvatarFile(null);setSettings(false);notify('Профиль обновлён.')}
    setUploading(false)
  }
  const signOut=async()=>{await supabase?.auth.signOut();setSession(null);setProfile(null)}
  const handleDrop=(e)=>{e.preventDefault();setDraggingFiles(false);const files=Array.from(e.dataTransfer.files||[]);files.reduce((chain,file)=>chain.then(()=>uploadAndSend(file)),Promise.resolve())}
  if(!session)return <AuthScreen onAuth={handleAuth}/>
  const username=profile?.username||session.user.user_metadata?.username||'user'
  const filtered=messages.filter(m=>!search||m.content?.toLowerCase().includes(search.toLowerCase())||m.username?.toLowerCase().includes(search.toLowerCase())||m.display_name?.toLowerCase().includes(search.toLowerCase()))
  return <main className={`app-shell theme-${theme}`} onDragEnter={e=>{e.preventDefault();setDraggingFiles(true)}} onDragOver={e=>e.preventDefault()} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setDraggingFiles(false)}} onDrop={handleDrop}>
    {welcome&&<div className="welcome-splash"><div className="welcome-splash-mark"><MessageCircle size={31}/><i/></div><b>Добро пожаловать</b><span>Теперь ты в Vrlss</span></div>}
    <aside className={`sidebar ${mobileMenu?'sidebar-open':''}`}>
      <div className="sidebar-brand"><div className="brand-mark small"><span/><span/><span/></div><b>vrlss</b><button className="plain-icon mobile-only" onClick={()=>setMobileMenu(false)}><X/></button></div>
      <div className="sidebar-caption">ОБЩЕНИЕ</div>
      <button className="room-item active"><span className="room-icon"><MessageCircle size={17}/></span><span><b>Общий чат</b><small>Все собеседники</small></span><i className="room-pulse"/></button>
      <div className="sidebar-spacer"/>
      <div className="sidebar-user"><Avatar name={username} src={avatarUrl} online/><div className="user-copy"><b>{username}</b><small>В сети</small></div><button className="plain-icon" onClick={()=>setSettings(true)} title="Настройки"><Settings size={17}/></button></div>
    </aside>
    {mobileMenu&&<button className="mobile-backdrop" onClick={()=>setMobileMenu(false)}/>}
    <section className="chat-panel">
      <header className="chat-header">
        <button className="plain-icon mobile-only" onClick={()=>setMobileMenu(true)}><Menu/></button>
        <div className="header-room-icon"><MessageCircle size={19}/><i/></div>
        <div className="header-title"><div className="title-line"><h2>Чат для общения <span>Vrlss</span></h2><span className="live-tag"><i/> LIVE</span></div><div className="header-stats"><span><Users size={12}/>{total} собеседников</span><b>·</b><span className="online-stat">{online} онлайн</span></div></div>
        <div className="header-actions"><div className="search-wrap"><div className="search-box"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Поиск в чате и участниках"/></div>{memberResults.length>0&&<div className="member-search-results">{memberResults.map(member=><button key={member.id} onClick={()=>{setSelectedMember(member);setMemberResults([])}}><Avatar src={member.avatar_url} name={member.name||member.username}/><span><b>{member.name||member.username}</b><small>@{member.username}{onlineIds.includes(member.id)?' · онлайн':''}</small></span></button>)}</div>}</div><button className="plain-icon" onClick={()=>setSettings(true)}><Settings size={18}/></button></div>
      </header>
      <div className="chat-scroll" onClick={()=>setPickerOpen(false)}>
        <div className="day-divider"><span>СЕГОДНЯ</span></div>
        <div className="welcome-note"><div className="welcome-icon"><Sparkles size={16}/></div><div><b>Добро пожаловать в Vrlss</b><p>Здесь начинается новый разговор. Будь собой.</p></div></div>
        {filtered.map(m=><MessageBubble key={m.id} message={m} own={m.user_id===session.user.id} onReply={setReply} onSeen={markSeen} allMessages={messages} viewers={viewers[m.id]||[]} onShowViewers={()=>setShowViewers(showViewers===m.id?null:m.id)} showViewers={showViewers===m.id}/>)}
        <div ref={bottomRef}/>
      </div>
      {replyTarget&&<div className="reply-composer"><div><b>Ответ для {replyTarget.display_name||replyTarget.username}</b><span>{replyTarget.content||'Голосовое или вложение'}</span></div><button className="plain-icon" onClick={()=>setReply(null)}><X size={17}/></button></div>}
      <footer className="composer-area">
        {recording ? <div className={`recording-bar ${locked?'record-locked':''}`}>
          <button className="record-cancel" onClick={()=>stopRecording(true)}><X size={18}/></button>
          <div className="record-live"><span className="record-dot"/><b>{formatDuration(recordTime)}</b></div>
          <div className="record-wave"><Waveform values={recordWave.length?recordWave:waves(5,48)} active/></div>
          <span className="record-instruction">{locked?'Запись закреплена':'Потяни вверх, чтобы закрепить'}</span>
          {locked&&<button className="record-send" onClick={()=>stopRecording(false)}><Send size={17}/></button>}
        </div> : <div className="composer">
          <div className="attach-wrap"><button className={`composer-icon ${pickerOpen?'selected':''}`} onClick={()=>setPickerOpen(!pickerOpen)} title="Медиа и файлы"><MoreHorizontal size={22}/></button>
            {pickerOpen&&<div className="attach-menu"><button onClick={()=>{fileRef.current?.click();setPickerOpen(false)}}><Paperclip size={17}/><span><b>Файл</b><small>Любой формат</small></span></button><button onClick={()=>{mediaRef.current?.click();setPickerOpen(false)}}><ImageIcon size={17}/><span><b>Фото и видео</b><small>Из галереи или файлов</small></span></button></div>}
          </div>
          <input ref={fileRef} type="file" multiple hidden onChange={e=>{const files=Array.from(e.target.files||[]);e.target.value='';files.reduce((chain,file)=>chain.then(()=>uploadAndSend(file)),Promise.resolve())}}/>
          <input ref={mediaRef} type="file" accept="image/*,video/*" multiple hidden onChange={e=>{const files=Array.from(e.target.files||[]);e.target.value='';files.reduce((chain,file)=>chain.then(()=>uploadAndSend(file)),Promise.resolve())}}/>
          <textarea ref={inputRef} rows="1" value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage()}}} placeholder={uploading?'Загружаем файл…':'Напиши сообщение…'}/>
          <div className="composer-end">{draft.trim()?<button className="send-button" onClick={()=>sendMessage()} disabled={sending||uploading}><Send size={17}/></button>:<button className="mic-button" disabled={uploading||sending} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onContextMenu={e=>e.preventDefault()} title="Удерживай для записи"><Mic size={19}/></button>}</div>
        </div>}
        <div className="composer-hint">{recording?'':<> <span>Enter</span> отправить <i>·</i> <span>Shift + Enter</span> новая строка</>}</div>
      </footer>
    </section>
    {settings&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSettings(false)}}><section className="profile-modal">
      <header><div><span className="eyebrow">НАСТРОЙКИ</span><h2>Мой профиль</h2></div><button className="plain-icon" onClick={()=>setSettings(false)}><X/></button></header>
      <div className="theme-setting"><b>Оформление</b><div><button className={theme==='dark'?'chosen':''} onClick={()=>setTheme('dark')}>Тёмная тема</button><button className={theme==='light'?'chosen':''} onClick={()=>setTheme('light')}>Светлая тема</button></div></div>
      <div className="avatar-editor"><div className="avatar-preview"><div className="avatar-crop" onPointerDown={e=>{cropDrag.current={x:e.clientX,y:e.clientY,offset:{...cropOffset}};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!cropDrag.current)return;setCropOffset({x:Math.max(0,Math.min(100,cropDrag.current.offset.x+(e.clientX-cropDrag.current.x)*.8)),y:Math.max(0,Math.min(100,cropDrag.current.offset.y+(e.clientY-cropDrag.current.y)*.8))})}} onPointerUp={()=>{cropDrag.current=null}}>{(avatarFile||avatarUrl)&&<img src={avatarPreviewUrl||avatarUrl} style={{transform:`scale(${cropZoom})`,objectPosition:`${cropOffset.x}% ${cropOffset.y}%`}} onError={e=>e.currentTarget.style.display='none'} alt=""/>}{!avatarUrl&&!avatarFile&&<span>{initials(username)}</span>}</div><button className="camera-button" onClick={()=>avatarRef.current?.click()}><Camera size={16}/></button></div><div><b>Фотография профиля</b><p>Выбери фото и настрой кадрирование.</p></div><input ref={avatarRef} type="file" accept="image/*" multiple hidden onChange={e=>{const files=Array.from(e.target.files||[]);setAvatarCandidates(files);setAvatarFile(files[0]||null);setCropZoom(1);setCropOffset({x:50,y:50})}}/></div>
      {avatarCandidates.length>1&&<div className="avatar-gallery">{avatarCandidates.map((file,index)=><button type="button" className={avatarFile===file?'active':''} key={`${file.name}-${index}`} onClick={()=>{setAvatarFile(file);setCropZoom(1);setCropOffset({x:50,y:50})}}><img src={avatarCandidateUrls[index]} alt={`Фото ${index+1}`}/></button>)}</div>}
      {avatarFile&&<div className="crop-controls"><span>МАСШТАБ</span><input type="range" min="1" max="2.5" step=".05" value={cropZoom} onChange={e=>setCropZoom(Number(e.target.value))}/><b>{Math.round(cropZoom*100)}%</b></div>}
      <label className="profile-label">Имя<input value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={40}/></label>
      <label className="profile-label">Юзернейм<input value={profileName} onChange={e=>setProfileName(e.target.value.replace(/[^a-zA-Z0-9_]/g,''))} maxLength={24}/></label>
      <label className="profile-label">Юзернейм в Telegram <span className="field-hint">Можно оставить пустым</span><input value={telegramUsername} onChange={e=>setTelegramUsername(e.target.value.replace(/^@/,'').replace(/[^a-zA-Z0-9_]/g,''))} maxLength={32} placeholder="telegram_username"/></label>
      <div className="profile-id"><span>Идентификатор</span><code>{session.user.id.slice(0,8)}…</code></div>
      <button className="primary-button save-profile" onClick={saveProfile} disabled={uploading}>{uploading?'Сохраняем…':'Сохранить изменения'}<Check size={17}/></button>
      <button className="logout-button" onClick={signOut}><LogOut size={16}/> Выйти из аккаунта</button>
    </section></div>}
    {lightbox&&<div className="image-lightbox" onClick={()=>setLightbox(null)}><button className="plain-icon" onClick={()=>setLightbox(null)}><X/></button><img src={lightbox} alt="Просмотр изображения"/></div>}
    {selectedMember&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedMember(null)}}><section className="member-card"><button className="plain-icon member-close" onClick={()=>setSelectedMember(null)}><X/></button><Avatar src={selectedMember.avatar_url} name={selectedMember.name||selectedMember.username} size="lg"/><h3>{selectedMember.name||selectedMember.username}</h3><p>@{selectedMember.username}</p><small>Участник Vrlss</small>{selectedMember.telegram_username&&<div className="member-telegram">Telegram: @{selectedMember.telegram_username}</div>}</section></div>}
    {toast&&<div className="toast"><CircleHelp size={15}/>{toast}</div>}
    {draggingFiles&&<div className="drop-overlay visible" aria-hidden="true"><Upload size={30}/><b>Отпусти, чтобы отправить файл</b></div>}
  </main>
}
export default App
