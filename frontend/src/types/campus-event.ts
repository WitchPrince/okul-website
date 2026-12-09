export type Category = "Seminer" | "Atölye" | "Söyleşi" | "Yarışma";
export interface CampusEvent {
  _id: string; owner: string; title: string; category: Category; capacity: number;
  date: string; time: string; location: string; description: string; image?: string;
}
export type EventFormData = Omit<CampusEvent, "_id" | "owner" | "image" | "capacity"> & { capacity: string };
export type EventInput = Omit<EventFormData, "capacity"> & { capacity: number };
export type EventFormErrors = Partial<Record<keyof EventFormData, string>>;
