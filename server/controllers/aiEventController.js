import Event from "../models/Event.js";
import { callGeminiJson, hasGeminiKey } from "../configs/gemini.js";

const VALID_CATEGORIES = ["Concert", "College Fest", "Workshop", "Seminar", "Sports Event"];

const pad = (n) => String(n).padStart(2, "0");

const toLocalDateTimeInput = (date) => {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const addMinutesToLocal = (baseDateTimeStr, offsetMinutes) => {
    const base = baseDateTimeStr ? new Date(baseDateTimeStr) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    if (Number.isNaN(base.getTime())) {
        const fallback = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        fallback.setHours(10, 0, 0, 0);
        return toLocalDateTimeInput(new Date(fallback.getTime() + offsetMinutes * 60000));
    }
    return toLocalDateTimeInput(new Date(base.getTime() + offsetMinutes * 60000));
};

const getCategoryBenchmarks = async (category) => {
    const defaultsByCategory = {
        "Concert": { avgCapacity: 500, avgPrice: 799 },
        "College Fest": { avgCapacity: 400, avgPrice: 299 },
        "Workshop": { avgCapacity: 80, avgPrice: 499 },
        "Seminar": { avgCapacity: 150, avgPrice: 199 },
        "Sports Event": { avgCapacity: 600, avgPrice: 399 },
    };

    const fallback = defaultsByCategory[category] || { avgCapacity: 250, avgPrice: 399 };

    try {
        const existing = await Event.find({ category }).select("capacity ticketTypes").lean();
        if (!existing.length) return fallback;

        const avgCapacity = Math.round(
            existing.reduce((sum, ev) => sum + (Number(ev.capacity) || 0), 0) / existing.length
        ) || fallback.avgCapacity;

        const allPrices = existing.flatMap((ev) =>
            (ev.ticketTypes || []).map((t) => Number(t.price)).filter((p) => !Number.isNaN(p) && p >= 0)
        );
        const avgPrice = allPrices.length
            ? Math.round(allPrices.reduce((a, b) => a + b, 0) / allPrices.length)
            : fallback.avgPrice;

        return { avgCapacity, avgPrice };
    } catch {
        return fallback;
    }
};

const inferCategory = (text, currentCategory) => {
    const lower = (text || "").toLowerCase();
    if (/\b(concert|music|dj|band|singer|live show|gig)\b/.test(lower)) return "Concert";
    if (/\b(fest|college|campus|hackathon|cultural|techfest|freshers)\b/.test(lower)) return "College Fest";
    if (/\b(workshop|bootcamp|hands-on|training|masterclass|coding)\b/.test(lower)) return "Workshop";
    if (/\b(seminar|conference|talk|keynote|panel|summit|webinar)\b/.test(lower)) return "Seminar";
    if (/\b(sport|tournament|cricket|football|marathon|match|championship)\b/.test(lower)) return "Sports Event";
    return VALID_CATEGORIES.includes(currentCategory) ? currentCategory : "College Fest";
};

const normalizeSuggestion = (raw, input) => {
    const category = VALID_CATEGORIES.includes(raw.category)
        ? raw.category
        : inferCategory(`${input.prompt || ""} ${input.title || ""}`, input.category);

    const parsedCap = Number(raw.capacity) || Number(input.capacity) || 250;
    const capacity = Math.max(10, Math.round(parsedCap));

    const defaultBaseDate = input.eventDateTime || (() => {
        const d = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        d.setHours(10, 0, 0, 0);
        return toLocalDateTimeInput(d);
    })();

    let ticketTypes = Array.isArray(raw.ticketTypes)
        ? raw.ticketTypes
            .filter((t) => t && t.name)
            .slice(0, 4)
            .map((t) => ({
                name: String(t.name).trim(),
                price: Math.max(0, Math.round(Number(t.price) || 0)),
                capacity: Math.max(1, Math.round(Number(t.capacity) || 1)),
            }))
        : [];

    if (!ticketTypes.length) {
        const generalCap = Math.max(1, Math.round(capacity * 0.75));
        const vipCap = Math.max(1, capacity - generalCap);
        ticketTypes = [
            { name: "General", price: 299, capacity: generalCap },
            { name: "VIP", price: 699, capacity: vipCap },
        ];
    }

    const totalTierCap = ticketTypes.reduce((sum, t) => sum + t.capacity, 0);

    const schedule = Array.isArray(raw.schedule) && raw.schedule.length
        ? raw.schedule
            .filter((s) => s && s.title)
            .slice(0, 5)
            .map((s, idx) => ({
                title: String(s.title).trim(),
                description: s.description ? String(s.description).trim() : "",
                startTime: s.startTime && !Number.isNaN(new Date(s.startTime).getTime())
                    ? toLocalDateTimeInput(s.startTime)
                    : addMinutesToLocal(defaultBaseDate, idx * 90),
                endTime: s.endTime && !Number.isNaN(new Date(s.endTime).getTime())
                    ? toLocalDateTimeInput(s.endTime)
                    : addMinutesToLocal(defaultBaseDate, (idx + 1) * 90 - 15),
            }))
        : [];

    return {
        title: String(raw.title || input.title || "Upcoming Live Event").trim(),
        description: String(raw.description || "").trim(),
        category,
        venue: String(raw.venue || input.venue || "").trim(),
        city: String(raw.city || input.city || "").trim(),
        eventDateTime: raw.eventDateTime && !Number.isNaN(new Date(raw.eventDateTime).getTime())
            ? toLocalDateTimeInput(raw.eventDateTime)
            : defaultBaseDate,
        capacity: totalTierCap || capacity,
        ticketTypes,
        schedule,
    };
};

const buildFallbackSuggestion = (input, benchmarks) => {
    const combinedText = `${input.prompt || ""} ${input.title || ""}`.trim();
    const category = input.category && !input.prompt
        ? input.category
        : inferCategory(combinedText, input.category);

    const capMatch = combinedText.match(/\b(\d{2,5})\s*(?:people|students|seats|guests|attendees|participants|capacity)?\b/i);
    const extractedCap = capMatch ? Number(capMatch[1]) : null;
    const capacity = Number(input.capacity) || (extractedCap && extractedCap >= 20 && extractedCap <= 50000 ? extractedCap : benchmarks.avgCapacity);

    const cityMatch = combinedText.match(/\bin\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/);
    const city = input.city || (cityMatch ? cityMatch[1] : "Mumbai");
    const venue = input.venue || (
        category === "College Fest" ? "Main Campus Auditorium & Ground"
            : category === "Concert" ? `${city} Open Air Arena`
                : category === "Sports Event" ? `${city} Sports Complex`
                    : `${city} Convention Center`
    );

    const rawIdea = (input.prompt || "")
        .trim()
        .split(/[.!?]/)[0]
        .replace(/\bfor\s+\d+\s*\w*\b/gi, "")
        .replace(/\bin\s+[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?\b/g, "")
        .replace(/\s+/g, " ")
        .trim();

    const cleanIdeaTitle = rawIdea.length > 48
        ? rawIdea.slice(0, 48).replace(/\s+\S*$/, "")
        : rawIdea;

    const title = input.title?.trim() || (
        cleanIdeaTitle
            ? cleanIdeaTitle.replace(/^\w/, (c) => c.toUpperCase())
            : `${city} ${category} ${new Date().getFullYear()}`
    );

    const basePrice = Math.max(99, benchmarks.avgPrice);
    const generalCap = Math.max(1, Math.round(capacity * 0.7));
    const earlyCap = Math.max(1, Math.round(capacity * 0.2));
    const vipCap = Math.max(1, capacity - generalCap - earlyCap);

    const templates = {
        "Concert": {
            description: `Experience an unforgettable evening at ${title} in ${city}! Hosted at ${venue}, this live music showcase brings high-energy performances, immersive stage lighting, and great acoustics for fans across the city. Book early to lock in your preferred zone before passes sell out.`,
            ticketTypes: [
                { name: "Early Bird", price: Math.round(basePrice * 0.75), capacity: earlyCap },
                { name: "General Standing", price: basePrice, capacity: generalCap },
                { name: "VIP Lounge", price: Math.round(basePrice * 1.8), capacity: vipCap },
            ],
            scheduleTitles: ["Gates Open & Warm-up Set", "Opening Act Performance", "Headliner Live Set"],
        },
        "College Fest": {
            description: `Join students, creators, and innovators at ${title} at ${venue}, ${city}! Featuring flagship competitions, interactive showcases, food stalls, and live evening entertainment, this fest is designed for full-day campus energy and networking.`,
            ticketTypes: [
                { name: "Student Pass", price: Math.round(basePrice * 0.8), capacity: earlyCap },
                { name: "General Fest Pass", price: basePrice, capacity: generalCap },
                { name: "All-Access Pro Pass", price: Math.round(basePrice * 1.6), capacity: vipCap },
            ],
            scheduleTitles: ["Registration & Inauguration", "Main Competitions & Expo", "Cultural Showcase & Finale"],
        },
        "Workshop": {
            description: `Level up your practical skills at ${title} hosted at ${venue}, ${city}. This hands-on session guides participants step by step through real-world exercises, live Q&A, and actionable takeaways you can apply immediately.`,
            ticketTypes: [
                { name: "Standard Seat", price: basePrice, capacity: generalCap + earlyCap },
                { name: "Workshop + Kit Pass", price: Math.round(basePrice * 1.5), capacity: vipCap },
            ],
            scheduleTitles: ["Check-in & Introduction", "Guided Hands-on Lab", "Live Q&A & Wrap-up"],
        },
        "Seminar": {
            description: `Gain fresh perspectives from industry speakers and thought leaders at ${title} at ${venue}, ${city}. Expect focused keynote sessions, moderated panel discussions, and structured networking with fellow attendees.`,
            ticketTypes: [
                { name: "Standard Delegate", price: basePrice, capacity: generalCap + earlyCap },
                { name: "Priority Front Row", price: Math.round(basePrice * 1.75), capacity: vipCap },
            ],
            scheduleTitles: ["Welcome & Opening Keynote", "Expert Panel Discussion", "Audience Q&A & Networking"],
        },
        "Sports Event": {
            description: `Cheer live from the stands at ${title} at ${venue}, ${city}! Watch top competitors go head-to-head in an electrifying stadium atmosphere complete with fan zones, commentary, and matchday excitement.`,
            ticketTypes: [
                { name: "General Stand", price: basePrice, capacity: generalCap + earlyCap },
                { name: "Pavilion / Premium", price: Math.round(basePrice * 1.8), capacity: vipCap },
            ],
            scheduleTitles: ["Gate Entry & Team Warm-ups", "Main Match / Tournament Action", "Finals & Trophy Presentation"],
        },
    };

    const chosen = templates[category] || templates["College Fest"];
    const baseDate = input.eventDateTime || (() => {
        const d = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        d.setHours(10, 0, 0, 0);
        return toLocalDateTimeInput(d);
    })();

    return normalizeSuggestion({
        title,
        description: chosen.description,
        category,
        venue,
        city,
        eventDateTime: baseDate,
        capacity,
        ticketTypes: chosen.ticketTypes,
        schedule: chosen.scheduleTitles.map((itemTitle, idx) => ({
            title: itemTitle,
            startTime: addMinutesToLocal(baseDate, idx * 90),
            endTime: addMinutesToLocal(baseDate, (idx + 1) * 90 - 15),
        })),
    }, input);
};

const generateWithGemini = async (input, benchmarks) => {
    if (!hasGeminiKey()) return null;

    const existingFields = {
        title: input.title || "",
        category: input.category || "",
        venue: input.venue || "",
        city: input.city || "",
        eventDateTime: input.eventDateTime || "",
        capacity: input.capacity || "",
    };

    if (input.mode === "description") {
        const prompt = `You are an event copywriter for AllStar, an Indian ticketing platform.
Write an engaging 2-4 sentence event description in plain text (no markdown bullets).
Context: ${JSON.stringify({ idea: input.prompt || "", ...existingFields })}
Return ONLY JSON: { "description": "string" }`;

        const result = await callGeminiJson(prompt, { temperature: 0.7, timeout: 12000 });
        if (!result?.data?.description) return null;
        return { description: String(result.data.description).trim() };
    }

    if (input.mode === "tickets") {
        const targetCapacity = Math.max(10, Math.round(Number(input.capacity) || benchmarks.avgCapacity));
        const prompt = `You are a pricing strategist for AllStar, an Indian ticket booking platform (prices in INR).
Benchmark for ${input.category || "events"}: average price ₹${benchmarks.avgPrice}, target total capacity ${targetCapacity}.
Event context: ${JSON.stringify({ idea: input.prompt || "", ...existingFields })}
Create 2 or 3 realistic ticket tiers whose positive integer capacities sum to ${targetCapacity}.
Return ONLY JSON: { "capacity": ${targetCapacity}, "ticketTypes": [{ "name": "string", "price": number, "capacity": number }] }`;

        const result = await callGeminiJson(prompt, { temperature: 0.5, timeout: 12000 });
        if (!Array.isArray(result?.data?.ticketTypes)) return null;
        return normalizeSuggestion(result.data, input);
    }

    const systemPrompt = `You are an event planning assistant for AllStar, an Indian ticket booking platform (prices in INR).
Generate complete, realistic event details in valid JSON.
Allowed categories (exact match required): ${VALID_CATEGORIES.join(", ")}.
Historical benchmark for ${input.category || "similar events"}: average capacity ${benchmarks.avgCapacity}, average ticket price ₹${benchmarks.avgPrice}.
Rules:
- Preserve any non-empty fields provided by the organizer (venue, city, eventDateTime, title if already good).
- Write a clear, engaging 2-4 sentence description without markdown bullet clutter.
- Create 2 or 3 ticketTypes whose capacities are positive integers summing exactly to capacity.
- Create 3 schedule items with startTime and endTime in YYYY-MM-DDTHH:mm format starting on or after eventDateTime.
- Return ONLY JSON matching this schema:
{
  "title": "string",
  "description": "string",
  "category": "Concert | College Fest | Workshop | Seminar | Sports Event",
  "venue": "string",
  "city": "string",
  "eventDateTime": "YYYY-MM-DDTHH:mm",
  "capacity": number,
  "ticketTypes": [{ "name": "string", "price": number, "capacity": number }],
  "schedule": [{ "title": "string", "startTime": "YYYY-MM-DDTHH:mm", "endTime": "YYYY-MM-DDTHH:mm" }]
}`;

    const userContext = JSON.stringify({
        organizerIdeaPrompt: input.prompt || "",
        existingFields,
    });

    const result = await callGeminiJson(`${systemPrompt}\n\nInput:\n${userContext}`, {
        temperature: 0.7,
        timeout: 15000,
    });

    return result?.data ? normalizeSuggestion(result.data, input) : null;
};

// ---------------------------------------------------------------------------
// ORGANIZER: POST /api/organizer/ai-suggest
// ---------------------------------------------------------------------------
export const suggestEventDetails = async (req, res) => {
    try {
        const { prompt, title, category, venue, city, eventDateTime, capacity, mode } = req.body || {};

        if (!prompt?.trim() && !title?.trim() && !category?.trim()) {
            return res.json({
                success: false,
                message: "Enter a brief event idea or title first so AI can generate suggestions.",
            });
        }

        const effectiveCategory = inferCategory(`${prompt || ""} ${title || ""}`, category);
        const benchmarks = await getCategoryBenchmarks(effectiveCategory);
        const input = { prompt, title, category, venue, city, eventDateTime, capacity, mode };

        let suggestion = null;
        let source = "smart-template";

        if (hasGeminiKey()) {
            try {
                suggestion = await generateWithGemini(input, benchmarks);
                if (suggestion) source = "gemini";
            } catch (err) {
                console.warn("Gemini AI suggest fallback:", err.message);
            }
        }

        if (!suggestion) {
            suggestion = buildFallbackSuggestion(input, benchmarks);
        }

        res.json({
            success: true,
            source,
            suggestion,
        });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};
