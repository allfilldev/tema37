type Props = { className?: string; withName?: boolean; size?: 'sm' | 'md' | 'lg'; tone?: 'light' | 'dark' }

const SIZES = { sm: 'h-[17px] w-6', md: 'h-5 w-7', lg: 'h-[23px] w-8' }
const TEXT = { sm: 'text-[15px]', md: 'text-[17px]', lg: 'text-xl' }

/** Logo All Fill Dev (mask) + nama Kuah. Ungu di latar terang, ungu muda di latar gelap. */
export function Logo({ className = '', withName = true, size = 'md', tone = 'light' }: Props) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <span aria-hidden="true" className={`afd-logo-mark ${SIZES[size]} ${tone === 'dark' ? 'text-logo-light' : 'text-logo'}`} />
      {withName ? <span className={`${TEXT[size]} font-extrabold`}>Kuah</span> : <span className="sr-only">Kuah</span>}
    </span>
  )
}
