import type {
  Event,
  GalleryImage,
  PartyPackage,
  PlayPricing,
  Review,
  SiteSettings,
  Toy,
  ToyCategory,
} from "../schema";

export const seedSettings: SiteSettings = {
  business_name: "Kidz Corner",
  tagline: "Making Memories",
  logo_url: "/brand/logo.webp",
  whatsapp_number: "2348077831860",
  phone: "+234 807 783 1860",
  email: null,
  address: "Plot 15 Chief Yesufu Abiodun, Oniru Road, Lagos",
  maps_embed_url: null,
  directions_url: "https://maps.app.goo.gl/XZcq713yvTqS2FRV6",
  landmarks: null,
  parking_info: null,
  opening_hours: [
    { day: "Monday", open: null, close: null, closed: true },
    { day: "Tuesday", open: "09:00", close: "19:00", closed: false },
    { day: "Wednesday", open: "09:00", close: "19:00", closed: false },
    { day: "Thursday", open: "09:00", close: "19:00", closed: false },
    { day: "Friday", open: "09:00", close: "19:00", closed: false },
    { day: "Saturday", open: "09:00", close: "19:00", closed: false },
    { day: "Sunday", open: "09:00", close: "19:00", closed: false },
  ],
  instagram_url: "https://www.instagram.com/kidzcorner_ng",
  facebook_url: null,
  tiktok_url: null,
  hero_headline: "Play, Learn, Create & Celebrate!",
  hero_subtext:
    "[Placeholder for owner: write a short, friendly line about what makes Kidz Corner special for families in Lagos.]",
  hero_image_url: null,
  about_text:
    "[Placeholder for owner: tell parents the Kidz Corner story here: who you are, what you offer (toy store, indoor playground, activity room, birthdays and events), and why families love visiting.]",
  about_image_url: null,
  about_highlights: [
    {
      title: "Supervised Play",
      text: "[Placeholder for owner: add a sentence about how children are supervised while they play.]",
    },
    {
      title: "Creative Activities",
      text: "[Placeholder for owner: add a sentence about the activity room experience.]",
    },
    {
      title: "Toys Under One Roof",
      text: "[Placeholder for owner: add a sentence about the toy shop.]",
    },
    {
      title: "Easy WhatsApp Booking",
      text: "[Placeholder for owner: add a sentence about how easy booking is via WhatsApp.]",
    },
  ],
  featured_activities: [
    {
      title: "Indoor Playground",
      description:
        "A fully supervised play area where children can climb, slide and explore in a safe, fun environment.",
      image_url: null,
    },
    {
      title: "Soft Play for Toddlers",
      description: "A safe, supervised play space just for our youngest visitors.",
      image_url: null,
    },
    {
      title: "Activity Room",
      description:
        "Guided creative sessions including painting, slime making, bracelet making, crafts and sensory play.",
      image_url: null,
    },
    {
      title: "Toy Store",
      description: "Browse and buy toys for kids of all ages, right on site.",
      image_url: null,
    },
    {
      title: "Birthdays & Events",
      description: "We host birthday parties and events. Ask us about dates and packages.",
      image_url: null,
    },
  ],
  seo_title_home: null,
  seo_description_home: null,
};

export const seedToyCategories: ToyCategory[] = [
  { id: "cat-lego", name: "LEGO", slug: "lego", sort_order: 0 },
  { id: "cat-dolls", name: "Dolls", slug: "dolls", sort_order: 1 },
  { id: "cat-cars", name: "Cars", slug: "cars", sort_order: 2 },
  { id: "cat-action-figures", name: "Action Figures", slug: "action-figures", sort_order: 3 },
  { id: "cat-educational-toys", name: "Educational Toys", slug: "educational-toys", sort_order: 4 },
  { id: "cat-baby-toys", name: "Baby Toys", slug: "baby-toys", sort_order: 5 },
  { id: "cat-outdoor-toys", name: "Outdoor Toys", slug: "outdoor-toys", sort_order: 6 },
  { id: "cat-board-games", name: "Board Games", slug: "board-games", sort_order: 7 },
  { id: "cat-building-sets", name: "Building Sets", slug: "building-sets", sort_order: 8 },
  { id: "cat-pretend-play", name: "Pretend Play", slug: "pretend-play", sort_order: 9 },
  { id: "cat-arts-crafts", name: "Arts & Crafts", slug: "arts-crafts", sort_order: 10 },
];

export const seedToys: Toy[] = [
  {
    id: "toy-sample-1",
    name: "Sample Toy 1",
    slug: "sample-toy-1",
    category_id: "cat-lego",
    image_url: null,
    toy_images: [],
    price: 5000,
    age_range: "3-6",
    description: "This is a sample toy for testing the shop. The owner should delete this.",
    in_stock: true,
    featured: true,
    is_sample: true,
    sort_order: 0,
  },
  {
    id: "toy-sample-2",
    name: "Sample Toy 2",
    slug: "sample-toy-2",
    category_id: "cat-dolls",
    image_url: null,
    toy_images: [],
    price: 8000,
    age_range: "4-8",
    description: "This is a sample toy for testing the shop. The owner should delete this.",
    in_stock: false,
    featured: false,
    is_sample: true,
    sort_order: 1,
  },
  {
    id: "toy-sample-3",
    name: "Sample Toy 3",
    slug: "sample-toy-3",
    category_id: "cat-cars",
    image_url: null,
    toy_images: [],
    price: 6500,
    age_range: "3-10",
    description: "This is a sample toy for testing the shop. The owner should delete this.",
    in_stock: true,
    featured: false,
    is_sample: true,
    sort_order: 2,
  },
  {
    id: "toy-sample-4",
    name: "Sample Toy 4",
    slug: "sample-toy-4",
    category_id: "cat-educational-toys",
    image_url: null,
    toy_images: [],
    price: 0,
    age_range: "5-12",
    description: "This is a sample toy for testing the shop. The owner should delete this.",
    in_stock: true,
    featured: false,
    is_sample: true,
    sort_order: 3,
  },
];

export const seedPlayPricing: PlayPricing[] = [
  {
    id: "pricing-indoor-1h",
    group: "Indoor Playground",
    group_description:
      "A safe, fully supervised play area where children can climb, slide, explore, play with toys and burn off energy in a fun, stimulating environment.",
    label: "1 hour",
    price: 7000,
    sort_order: 0,
  },
  {
    id: "pricing-indoor-2h",
    group: "Indoor Playground",
    group_description:
      "A safe, fully supervised play area where children can climb, slide, explore, play with toys and burn off energy in a fun, stimulating environment.",
    label: "2 hours",
    price: 12000,
    sort_order: 1,
  },
  {
    id: "pricing-indoor-3h",
    group: "Indoor Playground",
    group_description:
      "A safe, fully supervised play area where children can climb, slide, explore, play with toys and burn off energy in a fun, stimulating environment.",
    label: "3 hours",
    price: 15000,
    sort_order: 2,
  },
  {
    id: "pricing-indoor-fullday",
    group: "Indoor Playground",
    group_description:
      "A safe, fully supervised play area where children can climb, slide, explore, play with toys and burn off energy in a fun, stimulating environment.",
    label: "Full day",
    price: 30000,
    sort_order: 3,
  },
  {
    id: "pricing-activity-1h",
    group: "Activity Room",
    group_description:
      "A guided creative session where children participate in hands-on activities such as painting, slime making, bracelet making, crafts, sensory play and other fun educational experiences.",
    label: "1 hour",
    price: 10000,
    sort_order: 4,
  },
  {
    id: "pricing-activity-2h",
    group: "Activity Room",
    group_description:
      "A guided creative session where children participate in hands-on activities such as painting, slime making, bracelet making, crafts, sensory play and other fun educational experiences.",
    label: "2+ hours",
    price: 19000,
    sort_order: 5,
  },
  {
    id: "pricing-package-1",
    group: "Packages",
    group_description: "Combined activity room and indoor playground packages.",
    label: "1 hour activity + 1 hour indoor playground",
    price: 17000,
    sort_order: 6,
  },
  {
    id: "pricing-package-2",
    group: "Packages",
    group_description: "Combined activity room and indoor playground packages.",
    label: "1 hour mixed",
    price: 10000,
    sort_order: 7,
  },
  {
    id: "pricing-package-3",
    group: "Packages",
    group_description: "Combined activity room and indoor playground packages.",
    label: "3 hours (activity + playground)",
    price: 25000,
    sort_order: 8,
  },
];

export const seedPartyPackages: PartyPackage[] = [];

export const seedEvents: Event[] = [];

export const seedGalleryImages: GalleryImage[] = [];

export const seedReviews: Review[] = [];
