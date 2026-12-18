"use client"

import { use, useCallback, useEffect, useRef, useState } from "react"
import { pantallasApi, type PantallaPublica } from "@/lib/pantallas-api"

const REFRESCO_MS = 60_000

/** Reproductor a pantalla completa para TV / tótem. */
export default function PantallaPublicaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const [data, setData] = useState<PantallaPublica | null>(null)
  const [error, setError] = useState(false)
  const [idx, setIdx] = useState(0)
  const firma = useRef("")

  const cargar = useCallback(async () => {
    try {
      const d = await pantallasApi.publica(slug)
      const f = JSON.stringify(d.items)
      if (f !== firma.current) {
        firma.current = f
        setData(d)
        setIdx(0)
      }
      setError(false)
    } catch {
      setError(true)
    }
  }, [slug])

  useEffect(() => {
    cargar()
    const t = setInterval(cargar, REFRESCO_MS)
    return () => clearInterval(t)
  }, [cargar])

  const items = data?.items ?? []
  const actual = items.length ? items[idx % items.length] : null
  const siguiente = useCallback(() => setIdx((i) => i + 1), [])

  // Las imágenes y webs avanzan por tiempo; los videos avanzan en onEnded.
  useEffect(() => {
    if (!actual || actual.tipo === "VIDEO") return
    const t = setTimeout(siguiente, Math.max(1, actual.duracionSeg) * 1000)
    return () => clearTimeout(t)
  }, [actual, idx, siguiente])

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black text-white">
      {actual?.tipo === "IMAGEN" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${actual.id}-${idx}`} src={actual.url} alt={actual.titulo ?? ""} className="h-full w-full object-contain" />
      )}
      {actual?.tipo === "WEB" && (
        <iframe
          key={`${actual.id}-${idx}`}
          src={actual.url}
          title={actual.titulo ?? "Web"}
          className="h-full w-full border-0 bg-white"
          allow="autoplay; fullscreen"
        />
      )}
      {actual?.tipo === "VIDEO" && (
        <video
          key={`${actual.id}-${idx}`}
          src={actual.url}
          autoPlay
          muted
          playsInline
          loop={items.length === 1}
          onEnded={siguiente}
          onError={siguiente}
          className="h-full w-full object-contain"
        />
      )}
      {!actual && (
        <p className="text-2xl text-white/60">
          {error ? "Pantalla no disponible" : data ? "Sin contenido para mostrar" : "Cargando..."}
        </p>
      )}
    </div>
  )
}
