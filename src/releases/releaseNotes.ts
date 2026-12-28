export const releaseNotes: Record<
  string,
  {
    isPro: boolean;
    date?: Date;
  }
> = {
  '3.33.0': {
    // Pro users receive the new Pro bundle only when this is true.
    isPro: true,
    date: new Date('2026-12-28'),
  },
};
