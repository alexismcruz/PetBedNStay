/** 1 December to 6 January, inclusive. */
export function isHolidaySeason(d: Date): boolean {
  const month = d.getMonth();
  return month === 11 || (month === 0 && d.getDate() <= 6);
}
