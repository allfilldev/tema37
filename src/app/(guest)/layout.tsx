import Image from 'next/image'
import { GuestEffects } from '@/components/guest/GuestEffects'
import { Logo } from '@/components/ui/Logo'
import { ToastHost } from '@/components/ui/Toast'

/** Kolom HP 430 px di tengah pada ≥ 768 px, kolom kiri berisi pesan dan foto pada ≥ 1024 px (DDesktop). */
export default function GuestLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:bg-surface">
      <aside className="fixed left-6 top-1/2 hidden w-[min(340px,calc(50%-215px-56px))] -translate-y-1/2 flex-col gap-3.5 lg:flex xl:left-[calc(50%-620px)]">
        <Image
          src="/images/suasana/desktop-suasana.webp"
          alt="Dua teman makan mie di Kuah"
          width={1280}
          height={720}
          sizes="340px"
          className="aspect-[340/192] w-full rounded-[20px] object-cover"
        />
        <Logo size="lg" />
        <p className="text-[28px] font-extrabold leading-tight">Buka di HP untuk pengalaman terbaik.</p>
        <p className="text-[15px] leading-normal text-body">Web ini dibuat untuk dipakai di meja: pindai QR di meja kamu, lalu pesan dari HP.</p>
      </aside>
      <div className="relative mx-auto min-h-dvh w-full bg-white md:max-w-[430px] md:border-x md:border-line">{children}</div>
      <ToastHost className="bottom-28" />
      <GuestEffects />
    </div>
  )
}
