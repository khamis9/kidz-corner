import { describe, expect, it } from "vitest";
import { buildWhatsAppLink, formatNaira, messages } from "./whatsapp";

describe("formatNaira", () => {
  it("formats whole numbers with the naira sign and thousands separators", () => {
    expect(formatNaira(7000)).toBe("₦7,000");
    expect(formatNaira(30000)).toBe("₦30,000");
    expect(formatNaira(0)).toBe("₦0");
  });

  it("rounds fractional amounts", () => {
    expect(formatNaira(7000.6)).toBe("₦7,001");
  });
});

describe("buildWhatsAppLink", () => {
  it("strips non-digit characters from the number", () => {
    const link = buildWhatsAppLink("+234 807 783 1860", "hello");
    expect(link).toBe("https://wa.me/2348077831860?text=hello");
  });

  it("url-encodes the message", () => {
    const link = buildWhatsAppLink("2348077831860", "Hello Kidz Corner, how are you?");
    expect(link).toBe(
      "https://wa.me/2348077831860?text=Hello%20Kidz%20Corner%2C%20how%20are%20you%3F",
    );
  });
});

describe("messages", () => {
  it("bookNow produces a booking message", () => {
    expect(messages.bookNow()).toMatch(/book a visit/i);
  });

  it("bookBirthdayParty matches the exact required copy", () => {
    expect(messages.bookBirthdayParty()).toBe(
      "Hello Kidz Corner, I would like to book a birthday party. Please send me your available packages and dates.",
    );
  });

  it("orderToy includes the toy name and formatted price", () => {
    expect(messages.orderToy("Sample Toy 1", 5000)).toBe(
      "Hello Kidz Corner, I would like to order this toy: Sample Toy 1 (₦5,000). Please confirm availability and delivery.",
    );
  });

  it("orderToy asks for the price instead of showing ₦0 when price is 0", () => {
    expect(messages.orderToy("Mystery Toy", 0)).toBe(
      "Hello Kidz Corner, I would like to order this toy: Mystery Toy. Please let me know the price, availability and delivery.",
    );
  });

  it("askQuestion includes the question text", () => {
    expect(messages.askQuestion("Are you open on Monday?")).toBe(
      "Hello Kidz Corner, I have a question: Are you open on Monday?",
    );
  });

  it("checkAvailability produces a generic availability message with no item", () => {
    expect(messages.checkAvailability()).toMatch(/availability/i);
  });

  it("checkAvailability names the item when given one", () => {
    expect(messages.checkAvailability("Sample Toy 1")).toBe(
      "Hello Kidz Corner, could you please let me know if this is available: Sample Toy 1?",
    );
  });

  it("bookEvent includes the event title", () => {
    expect(messages.bookEvent("Christmas Party")).toBe(
      "Hello Kidz Corner, I would like to book a spot for the event: Christmas Party. Please send me more details.",
    );
  });

  it("bookActivity includes the group name", () => {
    expect(messages.bookActivity("Indoor Playground")).toBe(
      "Hello Kidz Corner, I would like to book Indoor Playground. Please confirm availability.",
    );
  });

  it("bookActivity reflects a different group name, not just the default", () => {
    expect(messages.bookActivity("Activity Room")).toBe(
      "Hello Kidz Corner, I would like to book Activity Room. Please confirm availability.",
    );
  });

  it("bookPartyPackage includes the package name", () => {
    expect(messages.bookPartyPackage("Superhero Bash")).toBe(
      "Hello Kidz Corner, I would like to book the Superhero Bash party package. Please confirm availability and next steps.",
    );
  });

  it("askAboutEvents asks about events, not availability or opening hours", () => {
    expect(messages.askAboutEvents()).toBe(
      "Hello Kidz Corner, I would like to know what events you have coming up. Please send me the dates.",
    );
  });

  it("askForPhotos asks about photos", () => {
    expect(messages.askForPhotos()).toBe(
      "Hello Kidz Corner, I would like to see some photos of Kidz Corner before I visit.",
    );
  });
});
