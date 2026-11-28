"use server";
import { redirect } from "next/navigation";
import { mevcutKullanici, oturumuKapat } from "@/lib/auth/oturum";
import { denetimKaydet } from "@/server/denetim";

export async function cikisYap() {
  const k = await mevcutKullanici();
  if (k) await denetimKaydet({ islem: "CIKIS", kullanici: k });
  await oturumuKapat();
  redirect("/giris");
}
