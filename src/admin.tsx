import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, CalendarDays, Check, ChevronRight, Clock3, Heart, MapPin, PawPrint, Plus, Save, Trash2, Eye, Info } from 'lucide-react'
import { Campaign, readCampaigns, saveCampaigns } from './content'
import './styles.css'
import './admin.css'
import './admin-login.css'

function Admin() {
  const [campaigns, setList] = useState<Campaign[]>(readCampaigns())
  const [saved, setSaved] = useState(false)
  const [active, setActive] = useState('Campañas y fechas')
  const [backendAvailable, setBackendAvailable] = useState<boolean | null>(null)
  const [token, setToken] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  useEffect(() => { fetch('/api/health').then(r => r.ok ? r.json() : Promise.reject()).then(() => setBackendAvailable(true)).catch(() => setBackendAvailable(false)) }, [])
  useEffect(() => { if (!token) return; fetch('/api/admin/campaigns', { headers: { Authorization: `Bearer ${token}` } }).then(async r => { const data = await r.json(); if (!r.ok) throw new Error(data.error || 'No se pudieron cargar las campañas.'); setList(data); }).catch(err => { setToken(''); setLoginError(err.message) }) }, [token])
  const change = (id: string, field: keyof Campaign, value: string) => setList(list => list.map(item => item.id === id ? { ...item, [field]: value } : item))
  const persist = async () => {
    if (backendAvailable && token) {
      const response = await fetch('/api/admin/campaigns', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ campaigns }) })
      const result = await response.json()
      if (response.status === 401) { setToken(''); setLoginError('Tu sesión venció. Inicia sesión de nuevo.'); return }
      if (!response.ok) { setLoginError(result.error || 'No se guardaron los cambios.'); return }
      setList(result.campaigns)
    } else saveCampaigns(campaigns)
    setLoginError(''); setSaved(true); window.setTimeout(() => setSaved(false), 2800)
  }
  const login = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setLoginBusy(true); setLoginError('')
    try { const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'No se pudo iniciar sesión.'); setToken(data.token); setPassword('') }
    catch (error) { setLoginError(error instanceof Error ? error.message : 'No se pudo iniciar sesión.') }
    finally { setLoginBusy(false) }
  }
  const add = () => setList(list => [...list, { id: crypto.randomUUID(), title: 'Nueva campaña', date: '', time: '', location: 'Tapachula, Chiapas', seats: '', kind: 'Salud y bienestar', status: 'Borrador' }])
  const remove = (id: string) => setList(list => list.filter(item => item.id !== id))

  if (backendAvailable === null) return <div className="admin-loading">Conectando con Aleo Huellitas…</div>
  if (backendAvailable && !token) return <div className="admin-login"><div className="admin-login-card"><a className="brand" href="/" aria-label="Volver al inicio"><span className="brand-mark"><Heart size={18} fill="currentColor"/><PawPrint size={14}/></span><span><b>aleo</b><small>huellitas</small></span></a><div className="admin-overline"><span/> ACCESO ADMINISTRATIVO</div><h1>Qué bueno<br/><em>que estés aquí.</em></h1><p>Inicia sesión con el correo y la contraseña configurados en el servidor para administrar las fechas.</p><form onSubmit={login}><label>Correo administrativo<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@tudominio.mx"/></label><label>Contraseña<input type="password" autoComplete="current-password" minLength={16} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Contraseña segura"/></label>{loginError&&<div className="login-error">{loginError}</div>}<button className="add-campaign" disabled={loginBusy}>{loginBusy?'Conectando…':'Iniciar sesión'} <ChevronRight size={15}/></button></form><a className="login-home" href="/">← Volver al sitio</a></div></div>
  return <div className="admin-shell">
    <header className="admin-top"><a className="brand" href="/" aria-label="Volver al inicio"><span className="brand-mark"><Heart size={18} fill="currentColor"/><PawPrint size={14}/></span><span><b>aleo</b><small>huellitas</small></span></a><div className="admin-top-tag"><span/> PANEL DE CONTENIDO</div><a className="admin-preview" href="/" target="_blank"><Eye size={15}/> Ver sitio <ArrowLeft className="preview-back" size={14}/></a></header>
    <div className="admin-layout"><aside className="admin-sidebar"><div className="side-overline">GESTIÓN DEL SITIO</div>{['Campañas y fechas','Contenido de inicio','Historias felices','Configuración'].map((item,i)=><button key={item} className={active===item?'on':''} onClick={()=>setActive(item)}>{i===0?<CalendarDays/>:i===1?<PawPrint/>:i===2?<Heart/>:<Info/>}{item}{i===0&&<ChevronRight className="side-chevron"/>}</button>)}<div className="sidebar-bottom"><div className="admin-shield"><Info size={16}/></div><b>Edición local</b><p>Los cambios de este panel se guardan en este navegador.</p><span>Sin servidor conectado</span></div></aside>
      <main className="admin-main"><div className="admin-breadcrumb"><a href="/">Inicio</a><ChevronRight size={13}/><span>Administración</span><ChevronRight size={13}/><b>{active}</b></div>
      {active==='Campañas y fechas'?<><div className="admin-heading"><div><div className="admin-overline"><span/> CALENDARIO Y ACTIVIDADES</div><h1>Fechas de la<br/><em>comunidad.</em></h1><p>Organiza campañas, jornadas y eventos. Las fechas publicadas aparecerán en el calendario del sitio.</p></div><div className="heading-date"><CalendarDays size={17}/><span>Tapachula, Chiapas<small>Zona horaria local</small></span></div></div>
        <div className="admin-notice"><Info size={17}/><span><b>{backendAvailable?'Conectado a PostgreSQL.':'Modo local: el backend no está disponible.'}</b> {backendAvailable?'Las campañas se guardan en la base de datos. Confirma fecha, horario y punto de entrega antes de publicar.':'Los cambios se guardan solo en este navegador. Inicia el backend para sincronizarlos desde el servidor.'} Solo las campañas publicadas aparecen en el inicio.</span></div>
        <div className="content-toolbar"><div><span>CONTENIDO EDITABLE</span><h2>Tus campañas <small>{campaigns.length}</small></h2></div><button className="add-campaign" onClick={add}><Plus size={16}/> Agregar fecha</button></div>
        {campaigns.length===0&&<div className="empty-campaigns"><CalendarDays size={24}/><b>Aún no hay campañas</b><span>Agrega una actividad para empezar a organizar el calendario.</span></div>}
        <div className="admin-campaigns">{campaigns.map((item,index)=><article className="edit-campaign" key={item.id}><div className="edit-card-head"><div className="edit-index">{String(index+1).padStart(2,'0')}</div><div className="edit-name"><label>TÍTULO DE LA ACTIVIDAD</label><input value={item.title} onChange={e=>change(item.id,'title',e.target.value)} placeholder="Ej. Jornada de vacunación"/></div><label className="status-select"><span>ESTADO</span><select value={item.status} onChange={e=>change(item.id,'status',e.target.value)}><option>Borrador</option><option>Publicada</option><option>Cancelada</option></select></label><button className="delete-campaign" onClick={()=>remove(item.id)} aria-label={`Eliminar ${item.title}`}><Trash2 size={17}/></button></div>
          <div className="edit-fields"><label><span><CalendarDays/> FECHA</span><input type="date" value={item.date} onChange={e=>change(item.id,'date',e.target.value)}/></label><label><span><Clock3/> HORA DE INICIO</span><input type="time" value={item.time} onChange={e=>change(item.id,'time',e.target.value)}/></label><label><span><MapPin/> UBICACIÓN GENERAL</span><input value={item.location} onChange={e=>change(item.id,'location',e.target.value)} placeholder="Colonia o punto público"/></label><label><span><PawPrint/> TIPO DE ACTIVIDAD</span><select value={item.kind} onChange={e=>change(item.id,'kind',e.target.value)}><option>Salud y bienestar</option><option>Esterilización</option><option>Vacunación</option><option>Desparasitación</option><option>Jornada de rescate</option><option>Jornada de alimentación</option><option>Recolección de artículos</option><option>Evento de adopción</option><option>Voluntariado</option><option>Actividad educativa</option><option>Otro</option></select></label><label className="wide-field"><span><Heart/> CUPO / INFORMACIÓN BREVE</span><input value={item.seats} onChange={e=>change(item.id,'seats',e.target.value)} placeholder="Ej. Registro abierto · 20 lugares"/></label></div><div className="edit-card-foot"><span>{item.status==='Publicada'&&item.date?<><Check size={14}/> Visible en el calendario del inicio</>:<>Borrador: aún no aparecerá como actividad real</>}</span><span>La ubicación pública debe ser un punto seguro</span></div></article>)}</div>
        <div className="admin-savebar"><span><ShieldCheckIcon/> {backendAvailable?'Guardado protegido por la sesión administrativa.':'El modo local guarda en este navegador.'}</span>{loginError&&<b className="save-error">{loginError}</b>}<button onClick={persist} className={saved?'saved':''}>{saved?<><Check size={16}/> Guardado</>:<><Save size={16}/> Guardar cambios</>}</button></div>
      </>:<div className="coming-admin"><div className="admin-overline"><span/> PANEL DE CONTENIDO</div><h1>{active}<br/><em>en preparación.</em></h1><p>En esta primera versión, el editor disponible permite actualizar el calendario y las fechas de las campañas.</p><button onClick={()=>setActive('Campañas y fechas')} className="add-campaign">Ir a campañas <ArrowLeft size={15}/></button></div>}
      </main></div>
  </div>
}
function ShieldCheckIcon(){return <Info size={15}/>}

createRoot(document.getElementById('admin-root')!).render(<React.StrictMode><Admin/></React.StrictMode>)
