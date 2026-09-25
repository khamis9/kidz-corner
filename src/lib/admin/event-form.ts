import { EventSchema, type Event } from "../schema";
import { isValidDateString } from "./events";
import { parseOptionalPriceInput } from "./price";

export interface EventFormResult {
  ok: boolean;
  error?: string;
  data?: Omit<Event, "id">;
}

const str = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseEventForm(form: FormData): EventFormResult {
  const title = str(form, "title");
  if (!title) return { ok: false, error: "Please give the event a title." };

  const eventDate = str(form, "event_date");
  if (!isValidDateString(eventDate)) {
    return { ok: false, error: "Please choose a valid date for the event." };
  }

  const startTime = str(form, "start_time");
  if (!TIME_PATTERN.test(startTime)) {
    return { ok: false, error: "Please choose a valid start time." };
  }

  const description = str(form, "description");
  if (!description) return { ok: false, error: "Please add a description." };

  const priceResult = parseOptionalPriceInput(str(form, "price"));
  if (!priceResult.ok) {
    return { ok: false, error: "That price doesn't look right. Use a whole Naira amount, or leave it blank for 'Free / ask us'." };
  }

  const imageValue = String(form.get("image_url") ?? "").trim();
  // See toy-form.ts's `checked` helper for why getAll (not get) is required here.
  const isPublished = form.getAll("is_published").includes("on");

  const parsed = EventSchema.omit({ id: true }).safeParse({
    title,
    event_date: eventDate,
    start_time: startTime,
    description,
    price: priceResult.value,
    image_url: imageValue || null,
    is_published: isPublished,
  });

  if (!parsed.success) {
    return { ok: false, error: "Please check the event's details. Something's not quite right." };
  }
  return { ok: true, data: parsed.data };
}
