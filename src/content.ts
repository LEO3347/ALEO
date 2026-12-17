export type Campaign = {
  id: string
  title: string
  date: string
  time: string
  location: string
  seats: string
  kind: string
  status: 'Borrador' | 'Publicada' | 'Cancelada'
}

const KEY = 'aleo-content-campaigns-v1'
export const initialCampaigns: Campaign[] = [
  { id: 'e71a0a3e-7a19-4c2a-9bb2-6ac6657c8a01', title: 'Nueva jornada de esterilización', date: '', time: '', location: 'Tapachula, Chiapas', seats: '', kind: 'Salud y bienestar', status: 'Borrador' },
  { id: 'e71a0a3e-7a19-4c2a-9bb2-6ac6657c8a02', title: 'Nueva actividad comunitaria', date: '', time: '', location: 'Tapachula, Chiapas', seats: '', kind: 'Voluntariado', status: 'Borrador' },
]

export function readCampaigns(): Campaign[] {
  try {
    const value = localStorage.getItem(KEY)
    return value ? JSON.parse(value) as Campaign[] : initialCampaigns
  } catch { return initialCampaigns }
}

export function saveCampaigns(campaigns: Campaign[]) {
  localStorage.setItem(KEY, JSON.stringify(campaigns))
  window.dispatchEvent(new Event('aleo-content-updated'))
}
