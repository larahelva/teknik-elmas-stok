/** Kullanıcıya gösterilebilecek iş kuralı hatası. */
export class IsKuraliHatasi extends Error {
  constructor(
    message: string,
    /** Hata belirli bir form alanına aitse */
    public alan?: string,
  ) {
    super(message);
  }
}
