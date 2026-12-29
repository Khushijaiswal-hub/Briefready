export type Status = "confirmed" | "unclear" | "missing" | "unverified";

export type Item = {
  id: string;
  category: string;
  text: string;
  status: Status;
  quote: string;
  question: string;
  priority: "blocker" | "important" | "minor";
  review_note: string;
  updated_by: string;
  updated_at: string;
};

export type Brief = { review_ran: boolean; items: Item[] };