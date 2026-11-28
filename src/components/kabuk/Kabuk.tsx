"use client";
import Image from "next/image";
import Link from "next/link";
import amblem from "../../../public/marka/teknik-elmas-amblem.png";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { izinVarMi, ROL_ADLARI, type Izin, type Rol } from "@/lib/auth/yetkiler";
import { KoyuZeminLogo } from "@/components/marka/Logo";
import { Ikon } from "./Ikon";
import { MENU } from "./menu";

type Props = {
  kullanici: { adSoyad: string; rol: Rol; izinler: Izin[] };
  cikisEylemi: () => Promise<void>;
  children: ReactNode;
};

export function Kabuk({ kullanici, cikisEylemi, children }: Props) {
  const yol = usePathname();
  const [acik, setAcik] = useState(false);
  const ogeler = MENU.filter((o) => !o.izin || izinVarMi(kullanici, o.izin));

  const aktifMi = (href: string) => (href === "/" ? yol === "/" : yol === href || yol.startsWith(`${href}/`));

  const menu = (
    <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Ana menü">
      {ogeler.map((o) => (
        <Link
          key={o.href}
          href={o.href}
          onClick={() => setAcik(false)}
          aria-current={aktifMi(o.href) ? "page" : undefined}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-marka-100 hover:bg-marka-800 hover:text-white aria-[current=page]:bg-marka-800 aria-[current=page]:text-white"
        >
          <Ikon ad={o.ikon} />
          {o.ad}
        </Link>
      ))}
    </nav>
  );

  const altBilgi = (
    <div className="border-t border-marka-800 p-3">
      <div className="px-3 pb-2">
        <p className="truncate font-medium text-white">{kullanici.adSoyad}</p>
        <p className="text-sm text-marka-200">{ROL_ADLARI[kullanici.rol]}</p>
      </div>
      <form action={cikisEylemi}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-marka-100 hover:bg-marka-800 hover:text-white">
          <Ikon ad="cikis" />
          Çıkış yap
        </button>
      </form>
    </div>
  );

  return (
    <div className="min-h-dvh md:pl-64">
      {/* Masaüstü yan menü */}
      <aside className="yazdirma-gizle fixed inset-y-0 left-0 hidden w-64 flex-col bg-marka-900 md:flex">
        <Logo />
        {menu}
        {altBilgi}
      </aside>

      {/* Mobil üst çubuk */}
      <header className="yazdirma-gizle sticky top-0 z-30 flex h-14 items-center gap-2 bg-marka-900 px-2 text-white md:hidden">
        <button type="button" onClick={() => setAcik(true)} className="rounded-lg p-2.5 hover:bg-marka-800" aria-label="Menüyü aç" aria-expanded={acik}>
          <Ikon ad="menu" className="size-6" />
        </button>
        <span className="flex items-center gap-2 font-semibold">
          <Image src={amblem} alt="" className="size-7 rounded-full bg-white p-0.5" />
          Teknik Elmas Stok
        </span>
      </header>

      {/* Mobil çekmece menü */}
      {acik && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menü">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setAcik(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-marka-900 shadow-xl">
            <div className="flex items-center justify-between pr-2">
              <Logo />
              <button type="button" onClick={() => setAcik(false)} className="rounded-lg p-2.5 text-marka-100 hover:bg-marka-800" aria-label="Menüyü kapat">
                <Ikon ad="kapat" className="size-6" />
              </button>
            </div>
            {menu}
            {altBilgi}
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}

function Logo() {
  return (
    <div className="flex h-16 items-center px-5">
      <KoyuZeminLogo />
    </div>
  );
}
