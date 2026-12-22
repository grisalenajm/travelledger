"use client"

import { useState } from "react"
import type { Trip } from "@/types"
import { cn } from "@/lib/utils"

/**
 * Foto real de la ciudad (portada de Unsplash o subida por el usuario).
 * Sin foto, o si falla la carga, no pinta nada: queda el color liso del contenedor. Nunca un dibujo.
 */
export function TripCover({ trip, className }: { trip: Trip; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (!trip.cover_image_path || failed) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/proxy/trips/${trip.id}/cover`}
      alt=""
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  )
}
