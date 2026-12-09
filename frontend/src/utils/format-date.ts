export function apiDateToInput(date: string): string {
  const [day, month, year] = date.split("-");
  return `${year}-${month}-${day}`;
}

export function inputDateToApi(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}-${month}-${year}`;
}
export function formatDate(date: string): string {
  const [day, month, year] = date.split("-");
  return `${day}.${month}.${year}`;
}
