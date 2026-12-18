"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Copy, Eye, ExternalLink, Loader2, Monitor, Plus, RefreshCw, Trash2 } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/hooks/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { pantallasApi, type Ala, type Pantalla, type PantallaItem, type TipoContenido } from "@/lib/pantallas-api"

const ALAS: Ala[] = ["ALA1", "ALA2"]
const TIPO_LABEL: Record<TipoContenido, string> = { IMAGEN: "Imagen", VIDEO: "Video", WEB: "Web" }
const ALA_LABEL: Record<Ala, string> = { ALA1: "Ala 1", ALA2: "Ala 2" }

const urlPublica = (slug: string) => `${window.location.origin}/pantalla/${slug}`

export default function PantallasPage() {
  const router = useRouter()
  const { admin, loading: authLoading } = useAuth()
  const { toast } = useToast()
  const [pantallas, setPantallas] = useState<Pantalla[]>([])
  const [loading, setLoading] = useState(true)
  const [nombre, setNombre] = useState("")
  const [ala, setAla] = useState<Ala>("ALA1")

  useEffect(() => {
    if (!authLoading && !admin) router.push("/login")
  }, [admin, authLoading, router])

  const cargar = useCallback(async () => {
    try {
      setPantallas(await pantallasApi.list())
    } catch {
      toast({ title: "No se pudieron cargar las pantallas", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    if (admin) cargar()
  }, [admin, cargar])

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try {
      await fn()
      if (ok) toast({ title: ok })
      await cargar()
    } catch (e) {
      toast({
        title: "Ocurrió un error",
        description: e instanceof Error ? e.message : undefined,
        variant: "destructive",
      })
    }
  }

  const crear = () => {
    if (!nombre.trim()) {
      toast({ title: "Escribí un nombre para la pantalla", variant: "destructive" })
      return
    }
    run(async () => {
      await pantallasApi.create({ nombre: nombre.trim(), ala })
      setNombre("")
    }, "Pantalla creada")
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!admin) return null

  return (
    <div className="min-h-screen bg-background p-4 pb-28 md:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Monitor className="h-6 w-6 text-[#26a7fc]" /> Pantallas
        </h1>

        <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <Input
            placeholder="Nombre (ej. Tótem entrada)"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && crear()}
          />
          <div className="flex gap-1">
            {ALAS.map((a) => (
              <Button key={a} type="button" variant={ala === a ? "default" : "outline"} onClick={() => setAla(a)}>
                {ALA_LABEL[a]}
              </Button>
            ))}
          </div>
          <Button onClick={crear}>
            <Plus className="mr-1 h-4 w-4" /> Crear
          </Button>
        </Card>

        {loading ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
        ) : pantallas.length === 0 ? (
          <p className="text-center text-muted-foreground">Todavía no hay pantallas.</p>
        ) : (
          ALAS.map((a) => {
            const delAla = pantallas.filter((p) => p.ala === a)
            if (!delAla.length) return null
            return (
              <section key={a} className="space-y-3">
                <h2 className="text-lg font-semibold">{ALA_LABEL[a]}</h2>
                {delAla.map((p) => (
                  <PantallaCard key={p.id} p={p} run={run} toast={toast} />
                ))}
              </section>
            )
          })
        )}
      </div>
    </div>
  )
}

function PantallaCard({
  p,
  run,
  toast,
}: {
  p: Pantalla
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>
  toast: ReturnType<typeof useToast>["toast"]
}) {
  const [tipo, setTipo] = useState<TipoContenido>("IMAGEN")
  const [url, setUrl] = useState("")
  const [dur, setDur] = useState("10")
  const [preview, setPreview] = useState<PantallaItem | null>(null)
  const [confirmar, setConfirmar] = useState<"regenerar" | "eliminar" | null>(null)

  const copiar = async () => {
    await navigator.clipboard.writeText(urlPublica(p.slug))
    toast({ title: "Link copiado" })
  }

  return (
    <Card className={cn("space-y-4 p-4", !p.activa && "opacity-60")}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <p className="font-semibold">{p.nombre}</p>
          <p className="break-all text-xs text-muted-foreground">/pantalla/{p.slug}</p>
        </div>
        <Switch checked={p.activa} onCheckedChange={(v) => run(() => pantallasApi.update(p.id, { activa: v }))} />
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const activo = p.items.find((i) => i.activo)
            activo ? setPreview(activo) : toast({ title: "No hay contenido activo para previsualizar" })
          }}
        >
          <Eye className="mr-1 h-4 w-4" /> Vista previa
        </Button>
        <Button size="icon" variant="outline" title="Copiar link" onClick={copiar}>
          <Copy className="h-4 w-4" />
        </Button>
        <Button size="icon" variant="outline" title="Abrir" onClick={() => window.open(urlPublica(p.slug), "_blank")}>
          <ExternalLink className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          title="Generar link nuevo (invalida el anterior)"
          onClick={() => setConfirmar("regenerar")}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          title="Eliminar pantalla"
          onClick={() => setConfirmar("eliminar")}
        >
          <Trash2 className="h-4 w-4 text-red-500" />
        </Button>
      </div>

      <ul className="space-y-2">
        {p.items.map((it) => (
          <li key={it.id} className={cn("flex items-center gap-2 rounded-lg border p-2 text-sm", it.activo && "border-[#26a7fc] bg-[#26a7fc]/5")}>
            <span className="rounded bg-muted px-2 py-0.5 text-xs">{TIPO_LABEL[it.tipo]}</span>
            <span className="mr-auto truncate">{it.url}</span>
            {it.tipo !== "VIDEO" && <span className="text-xs text-muted-foreground">{it.duracionSeg}s</span>}
            <Button size="icon" variant="ghost" title="Vista previa" onClick={() => setPreview(it)}>
              <Eye className="h-4 w-4" />
            </Button>
            <Switch title="Mostrar en la pantalla (solo uno a la vez)" checked={it.activo ?? false} onCheckedChange={(v) => run(() => pantallasApi.updateItem(it.id, { activo: v }))} />
            <Button size="icon" variant="ghost" onClick={() => run(() => pantallasApi.removeItem(it.id))}>
              <Trash2 className="h-4 w-4 text-red-500" />
            </Button>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoContenido)}
          className="h-9 rounded-md border bg-background px-2 text-sm"
        >
          <option value="IMAGEN">Imagen</option>
          <option value="VIDEO">Video</option>
          <option value="WEB">Web</option>
        </select>
        <Input placeholder={tipo === "WEB" ? "URL de la web (https://...)" : "URL de la imagen o video (https://...)"} value={url} onChange={(e) => setUrl(e.target.value)} />
        {tipo !== "VIDEO" && (
          <Input className="sm:w-24" type="number" min={1} value={dur} onChange={(e) => setDur(e.target.value)} title="Segundos" />
        )}
        <Button
          onClick={() =>
            run(async () => {
              if (!url.trim()) throw new Error("Pegá la URL del contenido")
              await pantallasApi.addItem(p.id, {
                tipo,
                url: url.trim(),
                ...(tipo !== "VIDEO" ? { duracionSeg: Math.max(1, Number(dur) || 10) } : {}),
              })
              setUrl("")
            }, "Contenido agregado")
          }
        >
          Agregar
        </Button>
      </div>

      <Dialog open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Vista previa · {p.nombre}</DialogTitle>
          </DialogHeader>
          <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg bg-black">
            {preview?.tipo === "IMAGEN" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.url} alt={preview.titulo ?? ""} className="h-full w-full object-contain" />
            )}
            {preview?.tipo === "VIDEO" && (
              <video src={preview.url} autoPlay muted controls playsInline className="h-full w-full object-contain" />
            )}
            {preview?.tipo === "WEB" && (
              <iframe src={preview.url} title="Vista previa web" className="h-full w-full border-0 bg-white" />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmar !== null} onOpenChange={(o) => !o && setConfirmar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmar === "regenerar" ? "¿Generar un link nuevo?" : `¿Eliminar "${p.nombre}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmar === "regenerar"
                ? "El link actual dejará de funcionar y vas a tener que cargar el nuevo en la TV."
                : "Se eliminará la pantalla junto con todo su contenido. Esta acción no se puede deshacer."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                confirmar === "regenerar"
                  ? run(() => pantallasApi.regenerar(p.id), "Link regenerado")
                  : run(() => pantallasApi.remove(p.id), "Pantalla eliminada")
              }
            >
              {confirmar === "regenerar" ? "Generar link nuevo" : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
