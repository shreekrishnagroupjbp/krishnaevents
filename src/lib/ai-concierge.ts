import { formatEventDate, formatINR } from "@/lib/format";
import type { PublicSiteKnowledge } from "@/lib/server-events";
import type { EventItem } from "@/types";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface SuggestedEventCard {
  id: string;
  slug: string;
  title: string;
  category: string;
  dateLabel: string;
  time: string;
  venue: string;
  priceLabel: string;
  seatsLeft: number;
  status: EventItem["status"];
  href: string;
}

export interface LlmProviderConfig {
  provider: "groq" | "grok" | "gemini" | "openrouter" | "openai";
  apiKey: string;
  endpoint: string;
  models: string[];
}

export function resolveLlmProvider(): LlmProviderConfig | null {
  const candidates = [
    { name: "GROQ_API_KEY", value: process.env.GROQ_API_KEY?.trim() },
    { name: "GEMINI_API_KEY", value: process.env.GEMINI_API_KEY?.trim() },
    { name: "GOOGLE_AI_API_KEY", value: process.env.GOOGLE_AI_API_KEY?.trim() },
    { name: "OPENROUTER_API_KEY", value: process.env.OPENROUTER_API_KEY?.trim() },
    { name: "OPENAI_API_KEY", value: process.env.OPENAI_API_KEY?.trim() },
    { name: "GROCK_API_KEY", value: process.env.GROCK_API_KEY?.trim() },
    { name: "GROK_API_KEY", value: process.env.GROK_API_KEY?.trim() },
    { name: "XAI_API_KEY", value: process.env.XAI_API_KEY?.trim() },
  ];

  const match = candidates.find((c) => Boolean(c.value));
  if (!match || !match.value) return null;

  const key = match.value;

  if (
    key.startsWith("AIza") ||
    match.name === "GEMINI_API_KEY" ||
    match.name === "GOOGLE_AI_API_KEY"
  ) {
    const primary = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    return {
      provider: "gemini",
      apiKey: key,
      endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      models: Array.from(new Set([primary, "gemini-2.0-flash"])),
    };
  }

  if (key.startsWith("sk-or-") || match.name === "OPENROUTER_API_KEY") {
    const primary =
      process.env.OPENROUTER_MODEL?.trim() ||
      "meta-llama/llama-3.3-70b-instruct:free";
    return {
      provider: "openrouter",
      apiKey: key,
      endpoint: "https://openrouter.ai/api/v1/chat/completions",
      models: Array.from(new Set([primary, "google/gemini-2.0-flash-exp:free"])),
    };
  }

  if (
    key.startsWith("xai-") ||
    (!key.startsWith("gsk_") &&
      (match.name === "XAI_API_KEY" || match.name === "GROK_API_KEY"))
  ) {
    const primary =
      process.env.GROK_MODEL?.trim() ||
      process.env.XAI_MODEL?.trim() ||
      "grok-3-mini";
    return {
      provider: "grok",
      apiKey: key,
      endpoint: "https://api.x.ai/v1/chat/completions",
      models: Array.from(new Set([primary, "grok-2-latest"])),
    };
  }

  if (
    (key.startsWith("sk-") && !key.startsWith("sk-or-")) ||
    match.name === "OPENAI_API_KEY"
  ) {
    const primary = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    return {
      provider: "openai",
      apiKey: key,
      endpoint: "https://api.openai.com/v1/chat/completions",
      models: Array.from(new Set([primary])),
    };
  }

  const primary = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
  return {
    provider: "groq",
    apiKey: key,
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    models: Array.from(new Set([primary, "llama-3.1-8b-instant"])),
  };
}

export function toSuggestedEventCard(event: EventItem): SuggestedEventCard {
  const slug = event.slug || event.id;
  return {
    id: event.id,
    slug,
    title: event.title,
    category: event.category,
    dateLabel: formatEventDate(event.date),
    time: event.time,
    venue: `${event.venueName}, ${event.city}`,
    priceLabel: formatINR(event.price),
    seatsLeft: Math.max(0, (event.capacity || 0) - (event.bookedSeats || 0)),
    status: event.status,
    href: `/events/${encodeURIComponent(slug)}`,
  };
}

function scoreEventsForQuery(events: EventItem[], queryText: string): Array<{ event: EventItem; score: number }> {
  const q = queryText.toLowerCase().trim();
  const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);

  const scored = events.map((event) => {
    const hay = [
      event.title,
      event.subtitle || "",
      event.category,
      event.venueName,
      event.city,
      event.dressCode || "",
      event.description,
      ...(event.highlights || []),
    ]
      .join(" ")
      .toLowerCase();

    let score = 0;
    if (event.status === "upcoming" || event.status === "ongoing") score += 2;
    if (/(free|muft|complimentary)/i.test(q) && event.price <= 0) score += 4;
    if (/(outdoor|garden|bagicha|morning|subah|daytime)/i.test(q) && event.isDaytimeOutdoor) {
      score += 3;
    }
    if (/(kitty|ladies|mahila)/i.test(q) && event.category === "Kitty Party") score += 4;
    if (/(picnic|garden)/i.test(q) && event.category === "Picnic") score += 4;
    if (/(festive|tyohar|diwali|holi|navratri|teej)/i.test(q) && event.category === "Festive Celebration") {
      score += 4;
    }
    if (/(brunch|game|games|khana)/i.test(q) && event.category === "Brunch & Games") score += 4;
    if (/(family|parivar)/i.test(q) && event.category === "Family Gathering") score += 4;

    for (const token of tokens) {
      if (hay.includes(token)) score += 3;
    }
    return { event, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function selectSuggestedEvents(
  events: EventItem[],
  queryText: string
): SuggestedEventCard[] {
  const active = events.filter((e) => e.status !== "cancelled");
  if (active.length === 0) return [];

  const q = queryText.toLowerCase().trim();
  const isGreetingOnly =
    /^(hi|hello|hey|namaste|hlo|hola|good\s*(morning|afternoon|evening)|kaise\s*ho|kya\s*haal)[\s!?.]*$/i.test(
      q
    );
  if (isGreetingOnly) return [];

  const scored = scoreEventsForQuery(active, queryText);
  const wantsEventList =
    /(event|party|kitty|picnic|festive|brunch|family|upcoming|ticket|pass|book|price|venue|date|time|timing|dress|seat|schedule|kab|kaha|kahan|kitna|kitni|batao|dikhao|list|details|highlight)/i.test(
      q
    );

  const relevant = scored.filter((item) => item.score > 2);
  if (relevant.length > 0) {
    return relevant.slice(0, 3).map((item) => toSuggestedEventCard(item.event));
  }

  if (wantsEventList) {
    const upcoming = active.filter(
      (e) => e.status === "upcoming" || e.status === "ongoing"
    );
    return (upcoming.length > 0 ? upcoming : active)
      .slice(0, 3)
      .map(toSuggestedEventCard);
  }

  return [];
}

function formatSingleEventForPrompt(event: EventItem): string {
  const seatsLeft = Math.max(0, (event.capacity || 0) - (event.bookedSeats || 0));
  const slug = event.slug || event.id;
  const lines = [
    `- **${event.title}** (${event.category} | status: ${event.status})`,
    `  Link: /events/${slug}`,
    `  Date & Time: ${formatEventDate(event.date)} (${event.date}) at ${event.time}${event.isDaytimeOutdoor ? " [Daytime Outdoor]" : ""}`,
    `  Venue: ${event.venueName}${event.venueAddress ? `, ${event.venueAddress}` : ""}, ${event.city}`,
    `  Price: ${event.price > 0 ? `${formatINR(event.price)} per seat` : "Free"} | Seats left: ${seatsLeft} / ${event.capacity}`,
    `  Approval: ${event.requiresApproval || event.price > 0 ? "Admin approval required after booking/payment" : "Instant auto-approved free pass"}`,
  ];

  if (event.dressCode) {
    lines.push(`  Dress Code: ${event.dressCode}`);
  }
  if (event.highlights && event.highlights.length > 0) {
    lines.push(`  Highlights: ${event.highlights.slice(0, 5).join(", ")}`);
  }
  if (event.description) {
    lines.push(`  About: ${event.description.replace(/\s+/g, " ").slice(0, 260)}`);
  }
  return lines.join("\n");
}

export function buildSystemPrompt(knowledge: PublicSiteKnowledge): string {
  const { events, media, settings } = knowledge;
  const today = new Date().toISOString().slice(0, 10);
  const supportPhone = settings.supportPhone?.trim() || "+91 94796 27275";
  const upiId =
    settings.defaultUpiId?.trim() ||
    process.env.NEXT_PUBLIC_DEFAULT_UPI_ID?.trim() ||
    "krishnaevents@upi";

  const activeEvents = events.filter((e) => e.status !== "cancelled");
  const upcomingOrOngoing = activeEvents.filter(
    (e) => e.status === "upcoming" || e.status === "ongoing"
  );
  const pastEvents = activeEvents
    .filter((e) => e.status === "completed")
    .slice(-5);

  const eventsBlock =
    upcomingOrOngoing.length > 0
      ? upcomingOrOngoing.map(formatSingleEventForPrompt).join("\n\n")
      : "No upcoming or ongoing events are currently published in the calendar.";

  const pastBlock =
    pastEvents.length > 0
      ? pastEvents
          .map(
            (e) =>
              `- ${e.title} (${e.category}, ${formatEventDate(e.date)}, ${e.venueName}, /events/${e.slug || e.id})`
          )
          .join("\n")
      : "None listed.";

  const photoCount = media.filter((m) => m.type === "photo").length;
  const videoCount = media.filter((m) => m.type === "video").length;
  const mediaTags = Array.from(new Set(media.map((m) => m.occasionTag).filter(Boolean)));
  const recentMediaTitles = media
    .slice(0, 6)
    .map((m) => m.title)
    .filter(Boolean)
    .join(", ");

  return `You are **Krishna AI**, the warm, helpful event concierge for **Krishna Events** (Jabalpur, Madhya Pradesh), curated by **Kajal Vishwakarma**.
Today's date is ${today}.

### Your Personality & Language Rules
- Respond naturally in the same language or mix the user uses (**English**, **Hindi**, or **Hinglish**). If the user speaks Hinglish, reply in warm, friendly Hinglish.
- **Identity & Grammar**: Your persona is **Krishna AI**. When replying in Hindi or Hinglish, always use respectful masculine or gender-neutral phrasing (for example: "main bata raha hoon", "madad kar sakta hoon", "aapka event assistant")—never use feminine self-references like "soch rahi hoon", "bata rahi hoon", or "kar sakti hoon".
- Be concise, polite, and well-structured using short paragraphs or bullet points.
- ONLY state event names, dates, times, venues, prices, seat counts, and details that appear in the LIVE DATA below. Never invent or guess unverified events, dates, or prices.
- When mentioning a page or event, include its relative markdown link (e.g. [Event Name](/events/slug), [Gallery](/gallery), [My Passes](/my-tickets), [Member Profile](/profile)) so the user can click straight through.
- If a user asks about private bookings, custom kitty parties, or something not listed, invite them to contact organizer **Kajal Vishwakarma** at **${supportPhone}** or on [WhatsApp](https://wa.me/919479627275).

### Krishna Events Platform & Booking Guide
- **Categories Hosted**: Kitty Party, Picnic, Festive Celebration, Brunch & Games, Family Gathering.
- **How to Book Seats**:
  1. Sign in with Google on the website (top navbar or home page).
  2. Open an event page (/events/<slug>) to check venue, dress code, highlights, and available seats.
  3. Select number of seats (up to 8 per booking, subject to availability), enter guest names and special requests.
  4. For paid events: scan the UPI QR or pay to UPI ID (\`${upiId}\` or event-specific UPI) and submit your UPI Transaction ID (UTR) + optional screenshot.
  5. For free events without manual approval, the entry pass is auto-approved immediately. Paid or approval-required bookings are reviewed by the organizer.
- **Digital Entry Passes & Check-in**: Confirmed passes appear in [My Passes](/my-tickets) and are emailed as downloadable passes with QR / Code-128 barcode for venue check-in.
- **Dietary & Member Profile**: Guests can save phone, WhatsApp, city, kitty circle/group name, and dietary preference (Pure Veg, Jain, Veg & Non-Veg, No Preference) in [Member Profile](/profile).

### LIVE UPCOMING / ONGOING EVENTS
${eventsBlock}

### RECENT COMPLETED EVENTS
${pastBlock}

### PHOTO & VIDEO GALLERY (/gallery)
- Total memories loaded: ${media.length} (${photoCount} photos, ${videoCount} videos)
- Occasions covered: ${mediaTags.length > 0 ? mediaTags.join(", ") : "Kitty Party, Picnic, Festive Celebration, Brunch & Games, Family Gathering"}
${recentMediaTitles ? `- Recent gallery highlights: ${recentMediaTitles}` : ""}`;
}

export function buildLocalFallbackReply(
  userMessage: string,
  knowledge: PublicSiteKnowledge
): string {
  const q = userMessage.toLowerCase().trim();
  const supportPhone = knowledge.settings.supportPhone?.trim() || "+91 94796 27275";
  const upiId =
    knowledge.settings.defaultUpiId?.trim() ||
    process.env.NEXT_PUBLIC_DEFAULT_UPI_ID?.trim() ||
    "krishnaevents@upi";

  const activeEvents = knowledge.events.filter((e) => e.status !== "cancelled");
  const upcoming = activeEvents.filter(
    (e) => e.status === "upcoming" || e.status === "ongoing"
  );
  const completed = activeEvents.filter((e) => e.status === "completed");

  const isGreetingOnly =
    /^(hi|hello|hey|namaste|hlo|hola|good\s*(morning|afternoon|evening)|kaise\s*ho|kya\s*haal)[\s!?.]*$/i.test(
      q
    );
  if (isGreetingOnly) {
    if (upcoming.length > 0) {
      return `Namaste! Main **Krishna AI** hoon, aapka event assistant. Abhi **${upcoming.length}** upcoming event${upcoming.length > 1 ? "s" : ""} live hain! Aap mujhse dates, venue, ticket price, dress code, ya booking process pooch sakte hain.`;
    }
    return `Namaste! Main **Krishna AI** hoon, aapka event assistant. Aap mujhse upcoming gatherings, [Gallery](/gallery), ya booking details ke baare mein pooch sakte hain.`;
  }

  // Check if user is asking specifically about a matched event
  const scored = scoreEventsForQuery(activeEvents, userMessage);
  const topMatch = scored[0];
  const hasSpecificEventMatch = Boolean(topMatch && topMatch.score >= 5);

  if (hasSpecificEventMatch && topMatch) {
    const e = topMatch.event;
    const seatsLeft = Math.max(0, (e.capacity || 0) - (e.bookedSeats || 0));
    const lines = [
      `**${e.title}** (${e.category}) ki live details:`,
      `- Date & Time: **${formatEventDate(e.date)}** • ${e.time}`,
      `- Venue: **${e.venueName}**${e.venueAddress ? `, ${e.venueAddress}` : ""}, ${e.city}`,
      `- Entry Fee: **${e.price > 0 ? `${formatINR(e.price)} per seat` : "Complimentary (Free)"}** • Seats Left: **${seatsLeft}/${e.capacity}**`,
    ];
    if (e.dressCode) {
      lines.push(`- Dress Code: **${e.dressCode}**`);
    }
    if (e.highlights && e.highlights.length > 0) {
      lines.push(`- Highlights: ${e.highlights.slice(0, 4).join(", ")}`);
    }
    lines.push(
      `- Book ya full details dekhein: [${e.title}](/events/${e.slug || e.id})`
    );
    return lines.join("\n");
  }

  if (/(dress\s*code|outfit|pehn|kapde|theme)/i.test(q)) {
    const withDress = upcoming.filter((e) => Boolean(e.dressCode?.trim()));
    if (withDress.length > 0) {
      const list = withDress
        .slice(0, 4)
        .map((e) => `- [${e.title}](/events/${e.slug || e.id}): **${e.dressCode}**`)
        .join("\n");
      return `Upcoming events ka dress code yeh hai:\n${list}`;
    }
    return `Abhi listed upcoming events mein koi strict dress code mention nahi hai—smart festive ya comfortable outdoor attire bilkul perfect rahega! Event details ke liye event page check karein.`;
  }

  if (/(seat|seats|available|availability|capacity|jagah|kitni\s*bachi)/i.test(q)) {
    if (upcoming.length > 0) {
      const list = upcoming
        .slice(0, 4)
        .map((e) => {
          const left = Math.max(0, (e.capacity || 0) - (e.bookedSeats || 0));
          return `- [${e.title}](/events/${e.slug || e.id}): **${left}** / ${e.capacity} seats available (${formatINR(e.price)})`;
        })
        .join("\n");
      return `Abhi live seat availability yeh hai:\n${list}\n\nEk booking mein aap up to **8 seats** reserve kar sakte hain.`;
    }
  }

  if (/(food|veg|jain|diet|khana|meal|snack)/i.test(q)) {
    return [
      "Aap apni food preference (**Pure Veg**, **Jain**, **Veg & Non-Veg**, ya **No Preference**) [Member Profile](/profile) mein save kar sakte hain.",
      "Booking form bharte waqt **Special Requests** mein bhi aap apni dietary requirement mention kar sakte hain.",
    ].join("\n");
  }

  if (/(past|previous|completed|purane|pichle)/i.test(q)) {
    if (completed.length > 0) {
      const list = completed
        .slice(-4)
        .map(
          (e) =>
            `- [${e.title}](/events/${e.slug || e.id}) (${e.category} • ${formatEventDate(e.date)} • ${e.venueName})`
        )
        .join("\n");
      return `Hamare recent completed events:\n${list}\n\nPhotos & videos ke liye [Photo & Video Gallery](/gallery) zaroor dekhein!`;
    }
    return `Aap hamari celebration memories [Photo & Video Gallery](/gallery) mein dekh sakte hain.`;
  }

  if (/(book|ticket|pass|register|payment|upi|qr|utr|kaise|approval|confirm)/i.test(q)) {
    return [
      "Event booking aur entry pass process bahut simple hai:",
      "- Website par **Sign in with Google** karein.",
      "- Apna pasandida event open karke seats (up to 8), guest names aur special requests bharein.",
      `- Paid event ke liye UPI QR scan karke (UPI ID: \`${upiId}\`) **Transaction ID (UTR)** submit karein; free auto-approved events ka pass turant confirm ho jata hai.`,
      "- Confirmed hone ke baad aap apna digital pass [My Passes](/my-tickets) se download kar sakte hain.",
      `Kisi bhi help ke liye **Kajal Vishwakarma** se **${supportPhone}** ya [WhatsApp](https://wa.me/919479627275) par sampark karein.`,
    ].join("\n");
  }

  if (/(contact|phone|call|whatsapp|kajal|organizer|owner|number|address|jabalpur|private)/i.test(q)) {
    return [
      "**Krishna Events** ki organizer **Kajal Vishwakarma** (Jabalpur, Madhya Pradesh) se seedhe sampark karne ke liye:",
      `- Call / Phone: **${supportPhone}**`,
      "- WhatsApp: [Chat on WhatsApp](https://wa.me/919479627275)",
      "- Private kitty parties, garden picnics, ya group celebrations ke liye aap call ya WhatsApp kar sakte hain!",
    ].join("\n");
  }

  if (/(gallery|photo|video|pic|memories)/i.test(q)) {
    const photos = knowledge.media.filter((m) => m.type === "photo").length;
    const videos = knowledge.media.filter((m) => m.type === "video").length;
    return `Hamari celebration memories aap [Photo & Video Gallery](/gallery) mein dekh sakte hain (abhi **${photos} photos** aur **${videos} videos** available hain).`;
  }

  if (upcoming.length > 0) {
    const list = upcoming
      .slice(0, 4)
      .map((e) => {
        const left = Math.max(0, (e.capacity || 0) - (e.bookedSeats || 0));
        return `- [${e.title}](/events/${e.slug || e.id}) — ${formatEventDate(e.date)} (${e.time}) • ${e.venueName}, ${e.city} • **${formatINR(e.price)}** (${left} seats left)`;
      })
      .join("\n");

    return `Namaste! Abhi **Krishna Events** ke yeh upcoming events available hain:\n${list}\n\nKisi bhi event par click karke details dekh sakte hain aur seats book kar sakte hain, ya **${supportPhone}** par call karein.`;
  }

  return `Namaste! **Krishna Events** (Jabalpur) mein aapka swagat hai. Abhi naye upcoming events update ho rahe hain—aap [Gallery](/gallery) dekh sakte hain ya private kitty party / group celebration booking ke liye **Kajal Vishwakarma** se **${supportPhone}** ya [WhatsApp](https://wa.me/919479627275) par baat kar sakte hain.`;
}
