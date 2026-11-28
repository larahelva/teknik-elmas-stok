import Image from "next/image";
import amblem from "../../../public/marka/teknik-elmas-amblem.png";
import logo from "../../../public/marka/teknik-elmas-logo.png";

/** Tam logo (amblem + "TEKNİK ELMAS" yazısı). Açık zemin üzerinde kullanın. */
export function TamLogo({ className = "h-20 w-auto" }: { className?: string }) {
  return <Image src={logo} alt="Teknik Elmas" className={className} priority />;
}

/** Koyu zemin için: beyaz daire içinde amblem + beyaz yazı. */
export function KoyuZeminLogo() {
  return (
    <div className="flex items-center gap-3 text-white">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-sm">
        <Image src={amblem} alt="" className="size-8" />
      </span>
      <span className="leading-tight">
        <span className="block text-base font-bold tracking-wide">TEKNİK ELMAS</span>
        <span className="block text-xs font-medium text-marka-200">Stok Takip</span>
      </span>
    </div>
  );
}
