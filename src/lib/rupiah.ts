const fmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

/** Format rupiah tanpa spasi: Rp109.725 (PRD bagian 6). */
export function rupiah(n: number): string {
  return `${n < 0 ? '-' : ''}Rp${fmt.format(Math.abs(Math.round(n)))}`
}
