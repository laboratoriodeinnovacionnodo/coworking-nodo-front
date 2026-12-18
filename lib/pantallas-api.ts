const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3550"

export type Ala = "ALA1" | "ALA2"
export type TipoContenido = "IMAGEN" | "VIDEO" | "WEB"

export interface PantallaItem {
  id: number
  pantallaId?: number
  tipo: TipoContenido
  url: string
  titulo: string | null
  duracionSeg: number
  orden?: number
  activo?: boolean
}

export interface Pantalla {
  id: number
  nombre: string
  ala: Ala
  slug: string
  activa: boolean
  items: PantallaItem[]
}

export interface PantallaPublica {
  nombre: string
  ala: Ala
  items: PantallaItem[]
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`Error ${res.status} al llamar ${path}`)
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
})

export const pantallasApi = {
  list: () => req<Pantalla[]>("/pantallas"),
  create: (d: { nombre: string; ala: Ala }) => req<Pantalla>("/pantallas", json("POST", d)),
  update: (id: number, d: Partial<Pick<Pantalla, "nombre" | "ala" | "activa">>) =>
    req<Pantalla>(`/pantallas/${id}`, json("PATCH", d)),
  remove: (id: number) => req<void>(`/pantallas/${id}`, json("DELETE")),
  regenerar: (id: number) => req<Pantalla>(`/pantallas/${id}/regenerar-link`, json("POST")),
  addItem: (id: number, d: { tipo: TipoContenido; url: string; titulo?: string; duracionSeg?: number }) =>
    req<PantallaItem>(`/pantallas/${id}/items`, json("POST", d)),
  updateItem: (itemId: number, d: Partial<PantallaItem>) =>
    req<PantallaItem>(`/pantallas/items/${itemId}`, json("PATCH", d)),
  removeItem: (itemId: number) => req<void>(`/pantallas/items/${itemId}`, json("DELETE")),
  publica: (slug: string) => req<PantallaPublica>(`/pantallas/publica/${encodeURIComponent(slug)}`),
}
