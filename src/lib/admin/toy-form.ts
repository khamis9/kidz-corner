import { ToySchema, type Toy } from "../schema";
import { parsePriceInput } from "./price";
import { slugify, uniqueSlug } from "./slug";

export interface ToyFormResult {
  ok: boolean;
  error?: string;
  data?: Omit<Toy, "id" | "is_sample" | "sort_order">;
}

const str = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
// A checked checkbox submits alongside its own "off" hidden fallback (same
// `name`), so FormData holds BOTH values — form.get() returns the first
// one (the hidden fallback), which would always read as unchecked. Reading
// the full list instead correctly detects "on" regardless of DOM order.
const checked = (form: FormData, name: string) => form.getAll(name).includes("on");

/**
 * Parses and validates the shared add/edit toy form. `otherSlugs` must
 * exclude the toy being edited (if any), so keeping its own slug on save
 * isn't flagged as a collision with itself.
 */
export function parseToyForm(form: FormData, otherSlugs: Iterable<string>): ToyFormResult {
  const name = str(form, "name");
  if (!name) return { ok: false, error: "Please give the toy a name." };

  const categoryId = str(form, "category_id");
  if (!categoryId) return { ok: false, error: "Please choose a category." };

  const price = parsePriceInput(str(form, "price") || "0");
  if (price === null) {
    return { ok: false, error: "That price doesn't look right. Please use a whole Naira amount, or 0 for 'Ask for price'." };
  }

  const ageRange = str(form, "age_range");
  if (!ageRange) return { ok: false, error: "Please add an age range." };

  const description = str(form, "description");
  if (!description) return { ok: false, error: "Please add a description." };

  const requestedSlug = str(form, "slug") || slugify(name);
  const slug = uniqueSlug(slugify(requestedSlug) || slugify(name), otherSlugs);

  const imageValue = String(form.get("image_url") ?? "").trim();
  // Every "Additional photos" slot shares the same field name (see
  // ToyForm.astro), so getAll() collects them in DOM order — which is
  // also the order the repeater's up/down buttons leave them in. Blank
  // slots (a photo added but never uploaded before saving) are dropped.
  const toyImages = form
    .getAll("toy_images")
    .map((value) => String(value).trim())
    .filter(Boolean);

  const parsed = ToySchema.omit({ id: true, is_sample: true, sort_order: true }).safeParse({
    name,
    slug,
    category_id: categoryId,
    image_url: imageValue || null,
    toy_images: toyImages,
    price,
    age_range: ageRange,
    description,
    in_stock: checked(form, "in_stock"),
    featured: checked(form, "featured"),
  });

  if (!parsed.success) {
    return { ok: false, error: "Please check the toy's details. Something's missing or not quite right." };
  }
  return { ok: true, data: parsed.data };
}
