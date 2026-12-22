// Botones de la portada: 48–52 px de alto para el dedo. Se aplican a <Link> y a <button>.
const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-center transition-colors " +
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"

export const btnPrimary = `${base} min-h-[52px] px-4 bg-primary text-on-primary hover:bg-primary-container`
export const btnSoft = `${base} min-h-[52px] px-4 bg-secondary-container text-primary hover:bg-primary-fixed`
export const btnNotice = `${base} min-h-[48px] px-[18px] bg-tertiary text-white hover:bg-tertiary-container disabled:opacity-60`
export const btnNoticeText = `${base} min-h-[48px] px-4 text-tertiary hover:bg-tertiary-fixed`

export const sectionTitle = "font-headline text-2xl font-extrabold tracking-tight text-on-surface"
