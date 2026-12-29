import type { Brief, Item } from "./types";

const API = process.env.NEXT_PUBLIC_API_URL;
export const usingFakeData = !API;

function item(id: string, category: string, text: string, status: Item["status"],
  priority: Item["priority"], quote = "", question = ""): Item {
  return { id, category, text, status, priority, quote, question,
    review_note: "", updated_by: "ai", updated_at: new Date().toISOString() };
}

export async function analyze(message: string): Promise<Brief> {
  if (!API) {
    await new Promise((r) => setTimeout(r, 600));
    return {
      review_ran: false,
      items: [
        item("1", "website_type", "Bakery website", "confirmed", "important", "bakery website"),
        item("2", "page", "Menu page", "confirmed", "important", "with a menu page"),
        item("3", "design", "Modern design", "unclear", "important", "modern",
          "Which websites look modern to you?"),
        item("4", "deadline", "Delivery date", "unclear", "blocker", "ASAP",
          "What exact date do you need the site live?"),
        item("5", "budget", "Budget", "missing", "blocker", "", "What is your budget?"),
        item("6", "content", "Content owner", "missing", "important", "",
          "Who will provide the menu text and photos?"),
        item("7", "acceptance", "Completion criteria", "missing", "important", "",
          "What must work for you to call the site finished?"),
      ],
    };
  }
  const res = await fetch(`${API}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error("Analyze request failed");
  return res.json();
}