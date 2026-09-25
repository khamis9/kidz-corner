/** Formats an integer amount of naira as "₦7,000". */
export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}

/** Builds a wa.me deep link that opens a chat with a pre-filled message. */
export function buildWhatsAppLink(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const messages = {
  bookNow(): string {
    return "Hello Kidz Corner, I would like to book a visit. Please let me know availability.";
  },

  bookBirthdayParty(): string {
    return "Hello Kidz Corner, I would like to book a birthday party. Please send me your available packages and dates.";
  },

  orderToy(name: string, price: number): string {
    if (price === 0) {
      return `Hello Kidz Corner, I would like to order this toy: ${name}. Please let me know the price, availability and delivery.`;
    }
    return `Hello Kidz Corner, I would like to order this toy: ${name} (${formatNaira(
      price,
    )}). Please confirm availability and delivery.`;
  },

  askQuestion(question: string): string {
    return `Hello Kidz Corner, I have a question: ${question}`;
  },

  /** Generic availability check, or naming a specific item when `item` is given. */
  checkAvailability(item?: string): string {
    if (item) {
      return `Hello Kidz Corner, could you please let me know if this is available: ${item}?`;
    }
    return "Hello Kidz Corner, could you please let me know your availability?";
  },

  bookEvent(title: string): string {
    return `Hello Kidz Corner, I would like to book a spot for the event: ${title}. Please send me more details.`;
  },

  bookActivity(group: string): string {
    return `Hello Kidz Corner, I would like to book ${group}. Please confirm availability.`;
  },

  bookPartyPackage(name: string): string {
    return `Hello Kidz Corner, I would like to book the ${name} party package. Please confirm availability and next steps.`;
  },

  askAboutEvents(): string {
    return "Hello Kidz Corner, I would like to know what events you have coming up. Please send me the dates.";
  },

  askForPhotos(): string {
    return "Hello Kidz Corner, I would like to see some photos of Kidz Corner before I visit.";
  },
};
