import { PartyPackageSchema, type PartyPackage } from "../schema";
import { cleanLines, parseTextareaLines } from "./lines";
import { parseOptionalPriceInput } from "./price";

export interface PartyPackageFormResult {
  ok: boolean;
  error?: string;
  data?: Omit<PartyPackage, "id" | "sort_order">;
}

const str = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

function collectInclusions(form: FormData): string[] {
  const indices = new Set<number>();
  for (const key of form.keys()) {
    const match = key.match(/^inclusion_(\d+)$/);
    if (match) indices.add(Number(match[1]));
  }
  const lines = [...indices].sort((a, b) => a - b).map((i) => String(form.get(`inclusion_${i}`) ?? ""));
  return cleanLines(lines);
}

export function parsePartyPackageForm(form: FormData): PartyPackageFormResult {
  const name = str(form, "name");
  if (!name) return { ok: false, error: "Please give the package a name." };

  const priceResult = parseOptionalPriceInput(str(form, "price"));
  if (!priceResult.ok) {
    return { ok: false, error: "That price doesn't look right. Use a whole Naira amount, or leave it blank for 'On request'." };
  }

  const maxChildrenRaw = str(form, "max_children");
  let maxChildren: number | null = null;
  if (maxChildrenRaw) {
    const n = Number(maxChildrenRaw);
    if (!Number.isInteger(n) || n <= 0) {
      return { ok: false, error: "Max children should be a whole number greater than 0, or left blank." };
    }
    maxChildren = n;
  }

  const parsed = PartyPackageSchema.omit({ id: true, sort_order: true }).safeParse({
    name,
    price: priceResult.value,
    max_children: maxChildren,
    inclusions: collectInclusions(form),
    themes: parseTextareaLines(str(form, "themes")),
    decorations: parseTextareaLines(str(form, "decorations")),
    food_options: parseTextareaLines(str(form, "food_options")),
    entertainment: parseTextareaLines(str(form, "entertainment")),
    addons: parseTextareaLines(str(form, "addons")),
  });

  if (!parsed.success) {
    return { ok: false, error: "Please check the package's details. Something's not quite right." };
  }
  return { ok: true, data: parsed.data };
}
