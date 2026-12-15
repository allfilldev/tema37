import { DEMO_MODE } from '@/lib/demo'

export function DemoBanner({ className = '' }: { className?: string }) {
  if (!DEMO_MODE) return null
  return <p className={`rounded-full bg-ink px-3 py-1.5 text-center text-xs font-bold text-white ${className}`}>Mode demo, nggak ada uang sungguhan</p>
}
