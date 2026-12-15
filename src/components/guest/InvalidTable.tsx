import Image from 'next/image'
import Link from 'next/link'
import { Logo } from '@/components/ui/Logo'

/** Meja tidak valid (MMejaTidakValid): QR salah, meja nonaktif, atau tanpa sesi. */
export function InvalidTable({ reason }: { reason?: 'expired' }) {
  return (
    <main className="flex min-h-dvh flex-col px-5 pb-7 pt-3.5">
      <Logo />
      <div className="flex flex-col items-start gap-3.5 pt-10">
        <Image src="/images/suasana/meja-qr.webp" alt="Kartu QR di atas meja" width={1280} height={720} sizes="(min-width: 768px) 390px, 100vw" className="h-[196px] w-full rounded-[20px] object-cover" priority />
        <h1 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em]">
          {reason === 'expired' ? 'Meja ini perlu dipindai ulang.' : 'Kartu QR-nya nggak kebaca.'}
        </h1>
        <p className="text-base leading-normal text-body">
          {reason === 'expired'
            ? 'Sudah lama nggak ada pesanan, atau kasir sudah menutup meja ini. Pindai lagi kartu QR di meja kalau mau pesan lagi.'
            : 'Minta kartu QR ke kasir, ya. Nomor meja dibutuhkan supaya pesanan sampai ke meja yang benar.'}
        </p>
      </div>
      <div className="mt-auto flex flex-col gap-2.5 pt-8">
        <Link href="/menu?lihat=1" className="flex h-[54px] items-center justify-center rounded-2xl border-[1.5px] border-ink text-[15px] font-extrabold">
          Lihat menu saja
        </Link>
        <p className="text-center text-xs text-muted">Menu bisa dilihat, tombol tambah disembunyikan.</p>
      </div>
    </main>
  )
}
