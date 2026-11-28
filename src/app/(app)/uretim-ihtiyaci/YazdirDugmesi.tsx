"use client";
import { Dugme } from "@/components/ui/Dugme";

export function YazdirDugmesi() {
  return (
    <Dugme varyant="ikincil" onClick={() => window.print()}>
      Yazdır
    </Dugme>
  );
}
