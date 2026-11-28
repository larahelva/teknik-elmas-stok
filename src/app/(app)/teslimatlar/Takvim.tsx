"use client";
import type { EventContentArg, EventInput, EventSourceFuncArg } from "@fullcalendar/core";
import trLocale from "@fullcalendar/core/locales/tr";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin, { type DateClickArg } from "@fullcalendar/interaction";
import listPlugin from "@fullcalendar/list";
import FullCalendar from "@fullcalendar/react";
import { useRouter } from "next/navigation";
import { useCallback, useSyncExternalStore } from "react";
import { TESLIMAT_DURUM_ADLARI, type TeslimatDurumuAdi } from "@/lib/etiketler";
import { DURUM_RENK, EKSIK_RENK as EKSIK } from "@/lib/teslimatRenk";
import { teslimatOlaylari } from "./actions";

const gun = (d: Date) => {
  // FullCalendar "allDay" aralıkları yerel gece yarısıdır; yerel tarih parçalarıyla YYYY-MM-DD üret
  const y = d.getFullYear();
  const a = String(d.getMonth() + 1).padStart(2, "0");
  const g = String(d.getDate()).padStart(2, "0");
  return `${y}-${a}-${g}`;
};

const mobilSorgu = "(max-width: 639px)";
function mobilAbone(cb: () => void) {
  const m = window.matchMedia(mobilSorgu);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

export function Takvim({ yeniEklenebilir }: { yeniEklenebilir: boolean }) {
  const router = useRouter();
  const mobil = useSyncExternalStore(
    mobilAbone,
    () => window.matchMedia(mobilSorgu).matches,
    () => false,
  );

  const olaylar = useCallback(async (info: EventSourceFuncArg): Promise<EventInput[]> => {
    const liste = await teslimatOlaylari(gun(info.start), gun(info.end));
    return liste.map((o) => {
      const r = o.eksikVar ? EKSIK : DURUM_RENK[o.durum];
      return {
        id: o.id,
        title: o.musteriAdi,
        start: o.tarih,
        allDay: true,
        backgroundColor: r.zemin,
        borderColor: r.kenar,
        textColor: r.yazi,
        classNames: [o.durum === "IPTAL" ? "line-through" : "", o.eksikVar ? "te-eksik" : ""],
        extendedProps: { durum: o.durum, eksikVar: o.eksikVar, kalemSayisi: o.kalemSayisi },
      };
    });
  }, []);

  function icerik(arg: EventContentArg) {
    const { durum, eksikVar, kalemSayisi } = arg.event.extendedProps as { durum: TeslimatDurumuAdi; eksikVar: boolean; kalemSayisi: number };
    if (arg.view.type.startsWith("list")) {
      return (
        <div className="min-w-0">
          <p className={`font-semibold ${eksikVar ? "text-red-700" : "text-slate-900"} ${durum === "IPTAL" ? "line-through" : ""}`}>
            {eksikVar && "⚠ "}
            {arg.event.title}
          </p>
          <p className="text-xs text-slate-500">
            {TESLIMAT_DURUM_ADLARI[durum]} · {kalemSayisi} kalem{eksikVar && " · stok yetmiyor"}
          </p>
        </div>
      );
    }
    return (
      <div className="flex min-w-0 items-center gap-1 overflow-hidden px-1 py-0.5 text-xs font-semibold">
        {eksikVar && (
          <span aria-label="Stok yetmiyor" title="Stok yetmiyor">
            ⚠
          </span>
        )}
        <span className="truncate">{arg.event.title}</span>
      </div>
    );
  }

  return (
    <div className="te-takvim">
      <FullCalendar
        key={mobil ? "mobil" : "masaustu"}
        plugins={[dayGridPlugin, listPlugin, interactionPlugin]}
        locale={trLocale}
        timeZone="UTC"
        initialView={mobil ? "listMonth" : "dayGridMonth"}
        headerToolbar={
          mobil
            ? { left: "prev,next", center: "title", right: "today" }
            : { left: "prev,next today", center: "title", right: "dayGridMonth,dayGridWeek,listMonth" }
        }
        footerToolbar={mobil ? { center: "listWeek,listMonth,dayGridMonth" } : undefined}
        buttonText={{ today: "Bugün" }}
        views={{
          listWeek: { buttonText: "Hafta" },
          listMonth: { buttonText: mobil ? "Ay" : "Liste" },
          dayGridMonth: { buttonText: mobil ? "Takvim" : "Ay" },
          dayGridWeek: { buttonText: "Hafta" },
        }}
        firstDay={1}
        displayEventTime={false}
        height="auto"
        dayMaxEvents={4}
        moreLinkText={(n) => `+${n} daha`}
        noEventsText="Bu dönemde teslimat yok"
        events={olaylar}
        eventContent={icerik}
        eventClick={(arg) => {
          arg.jsEvent.preventDefault();
          router.push(`/teslimatlar/${arg.event.id}`);
        }}
        dateClick={
          yeniEklenebilir
            ? (arg: DateClickArg) => router.push(`/teslimatlar/yeni?tarih=${arg.dateStr.slice(0, 10)}`)
            : undefined
        }
      />
    </div>
  );
}
