import { repo } from "../src/lib/repo";
import { writeCleanSeed } from "./seed";

function daysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

async function main() {
  // Start from the clean, real seed so demo runs are idempotent — never
  // stacking duplicate demo entries on top of a previous demo run.
  await writeCleanSeed();

  await repo.createReview({
    author: "DEMO Parent",
    text: "[DEMO] This is placeholder review text for previewing the design. Not a real customer review.",
    rating: 5,
    is_published: true,
  });
  await repo.createReview({
    author: "DEMO Parent Two",
    text: "[DEMO] A second placeholder review, so the reviews section can be previewed with more than one card.",
    rating: 4,
    is_published: true,
  });

  await repo.createEvent({
    title: "[DEMO] Sample Upcoming Event",
    event_date: daysFromNow(14),
    start_time: "11:00",
    description: "[DEMO] Placeholder event for previewing the upcoming events layout. Not a real event.",
    price: 5000,
    image_url: null,
    is_published: true,
  });
  await repo.createEvent({
    title: "[DEMO] Sample Past Event",
    event_date: daysFromNow(-30),
    start_time: "10:00",
    description: "[DEMO] Placeholder past event for previewing the past events layout. Not a real event.",
    price: null,
    image_url: null,
    is_published: true,
  });

  await repo.createGalleryImage({
    image_url: null,
    caption: "[DEMO] Placeholder indoor playground photo",
    category: "Indoor Playground",
    sort_order: 100,
  });
  await repo.createGalleryImage({
    image_url: null,
    caption: "[DEMO] Placeholder birthday party photo",
    category: "Birthday Parties",
    sort_order: 101,
  });

  console.log("Demo data added. Run `npm run seed` to restore the clean, real seed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
