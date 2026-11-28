import { Kabuk } from "@/components/kabuk/Kabuk";
import { oturumGerekli } from "@/lib/auth/oturum";
import { cikisYap } from "./actions";

// Not: Layout yalnızca menü için kullanıcıyı okur. Yetki kontrolü
// her sayfada ve her Server Action'da ayrıca yapılır.
export default async function UygulamaLayout({ children }: LayoutProps<"/">) {
  const k = await oturumGerekli();
  return (
    <Kabuk kullanici={{ adSoyad: k.adSoyad, rol: k.rol, izinler: k.izinler }} cikisEylemi={cikisYap}>
      {children}
    </Kabuk>
  );
}
