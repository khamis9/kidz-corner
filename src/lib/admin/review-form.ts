import { ReviewSchema, type Review } from "../schema";

export const REVIEW_TEXT_MAX_LENGTH = 500;

export interface ReviewFormResult {
  ok: boolean;
  error?: string;
  data?: Omit<Review, "id">;
}

const str = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export function parseReviewForm(form: FormData): ReviewFormResult {
  const author = str(form, "author");
  if (!author) return { ok: false, error: "Please add the customer's name." };

  const ratingRaw = str(form, "rating");
  const rating = Number(ratingRaw);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Please choose a rating from 1 to 5." };
  }

  const text = str(form, "text");
  if (!text) return { ok: false, error: "Please add the review text." };
  if (text.length > REVIEW_TEXT_MAX_LENGTH) {
    return { ok: false, error: `That review is a bit long. Please keep it under ${REVIEW_TEXT_MAX_LENGTH} characters.` };
  }

  // See toy-form.ts's `checked` helper for why getAll (not get) is required here.
  const isPublished = form.getAll("is_published").includes("on");

  const parsed = ReviewSchema.omit({ id: true }).safeParse({ author, rating, text, is_published: isPublished });
  if (!parsed.success) {
    return { ok: false, error: "Please check the review's details. Something's not quite right." };
  }
  return { ok: true, data: parsed.data };
}
