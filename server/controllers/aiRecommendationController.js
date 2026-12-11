import { clerkClient } from "@clerk/express";
import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import Review from "../models/Review.js";
import Show from "../models/Show.js";
import { callGeminiJson, hasGeminiKey } from "../configs/gemini.js";

const GENRE_NAMES_BY_ID = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Science Fiction",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western",
};

const CACHE_TTL_MS = 5 * 60 * 1000;
const MOOD_CACHE_TTL_MS = 3 * 60 * 1000;
const recommendationCache = new Map();
const moodCache = new Map();

const extractGenreNames = (genres) => {
    if (!Array.isArray(genres)) return [];
    return genres
        .map((g) => {
            if (!g) return "";
            if (typeof g === "string") return g;
            if (typeof g === "number") return GENRE_NAMES_BY_ID[g] || "";
            return g.name || GENRE_NAMES_BY_ID[g.id] || "";
        })
        .filter(Boolean);
};

const extractCastNames = (casts) => {
    if (!Array.isArray(casts)) return [];
    return casts
        .slice(0, 5)
        .map((c) => (typeof c === "string" ? c : c?.name || ""))
        .filter(Boolean);
};

const addWeight = (map, key, delta) => {
    if (!key) return;
    map.set(key, (map.get(key) || 0) + delta);
};

const buildUserPreferenceProfile = ({ favoriteMovies, paidMovieBookings, userReviews }) => {
    const genreWeights = new Map();
    const castWeights = new Map();
    const languageWeights = new Map();
    const bookedMovieIds = new Set();
    const likedMovieTitles = [];

    const addMovieSignals = (movie, weight, label) => {
        if (!movie) return;
        extractGenreNames(movie.genres).forEach((g) => addWeight(genreWeights, g, weight));
        extractCastNames(movie.casts).forEach((c) => addWeight(castWeights, c, weight * 0.4));
        if (movie.original_language) {
            addWeight(languageWeights, movie.original_language, weight * 0.5);
        }
        if (weight > 0 && movie.title) {
            likedMovieTitles.push(`${movie.title} (${label})`);
        }
    };

    favoriteMovies.forEach((movie) => addMovieSignals(movie, 3, "favorited"));

    paidMovieBookings.forEach((booking) => {
        const movie = booking.show?.movie;
        if (movie?._id) {
            bookedMovieIds.add(String(movie._id));
            addMovieSignals(movie, 2.5, "booked");
        }
    });

    userReviews.forEach((review) => {
        const movie = review.movie;
        if (!movie) return;
        if (review.rating >= 4) {
            addMovieSignals(movie, 3, `rated ${review.rating}/5`);
        } else if (review.rating <= 2) {
            addMovieSignals(movie, -2, `rated ${review.rating}/5`);
        }
    });

    const topGenres = [...genreWeights.entries()]
        .filter(([, score]) => score > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name]) => name);

    const hasPersonalSignals =
        favoriteMovies.length > 0 || paidMovieBookings.length > 0 || userReviews.length > 0;

    return {
        genreWeights,
        castWeights,
        languageWeights,
        bookedMovieIds,
        likedMovieTitles: [...new Set(likedMovieTitles)].slice(0, 8),
        topGenres,
        hasPersonalSignals,
    };
};

const scoreCandidates = (candidates, profile) => {
    return candidates
        .map((movie) => {
            const genres = extractGenreNames(movie.genres);
            const casts = extractCastNames(movie.casts);
            const matchedGenres = [];
            let score = (Number(movie.vote_average) || 0) * 0.3;

            genres.forEach((g) => {
                const w = profile.genreWeights.get(g) || 0;
                score += w;
                if (w > 0) matchedGenres.push(g);
            });

            casts.forEach((c) => {
                score += profile.castWeights.get(c) || 0;
            });

            if (movie.original_language) {
                score += profile.languageWeights.get(movie.original_language) || 0;
            }

            const alreadyBooked = profile.bookedMovieIds.has(String(movie._id));
            if (!alreadyBooked && profile.hasPersonalSignals) {
                score += 1.2;
            }

            let reason = "Popular upcoming release on AllStar";
            if (matchedGenres.length > 0) {
                reason = `Matches your interest in ${matchedGenres.slice(0, 2).join(" & ")}`;
            } else if (alreadyBooked) {
                reason = "Based on your recent bookings";
            } else if ((Number(movie.vote_average) || 0) >= 7) {
                reason = `Highly rated (${Number(movie.vote_average).toFixed(1)}★) now showing`;
            }

            return { movie, score, reason };
        })
        .sort((a, b) => b.score - a.score);
};

const rerankWithGemini = async (scoredCandidates, profile) => {
    if (!hasGeminiKey() || scoredCandidates.length === 0) return null;

    const candidateSummary = scoredCandidates.slice(0, 12).map(({ movie }) => ({
        id: String(movie._id),
        title: movie.title,
        genres: extractGenreNames(movie.genres),
        cast: extractCastNames(movie.casts).slice(0, 3),
        language: movie.original_language || "",
        rating: Number(movie.vote_average || 0).toFixed(1),
        overview: (movie.overview || "").slice(0, 150),
    }));

    const prompt = `You are a movie recommendation engine for AllStar.
Given the user's preferences and the currently showing movies, select up to 4 best movies for this user in ranked order.

User signals:
- Top liked genres: ${profile.topGenres.join(", ") || "None yet"}
- History: ${profile.likedMovieTitles.join(", ") || "New user (no bookings/favorites yet)"}

Currently showing movies (ONLY choose IDs from this list):
${JSON.stringify(candidateSummary)}

Rules:
- Return ONLY valid JSON: { "picks": [{ "movieId": "string", "reason": "short 5-10 word personalized reason" }] }
- Every movieId MUST match an id from the Currently showing movies list.
- Keep reasons concise, natural, and accurate to the user's signals or movie genres.`;

    const response = await callGeminiJson(prompt, { temperature: 0.4, timeout: 12000 });
    const picks = Array.isArray(response?.data?.picks) ? response.data.picks : [];
    if (!picks.length) return null;

    const byId = new Map(scoredCandidates.map((item) => [String(item.movie._id), item]));
    const result = [];
    const seen = new Set();

    for (const pick of picks) {
        const id = String(pick?.movieId || "");
        const match = byId.get(id);
        if (match && !seen.has(id)) {
            seen.add(id);
            result.push({
                movie: match.movie,
                reason: String(pick.reason || match.reason).trim(),
            });
        }
        if (result.length >= 4) break;
    }

    for (const item of scoredCandidates) {
        if (result.length >= 4) break;
        const id = String(item.movie._id);
        if (!seen.has(id)) {
            seen.add(id);
            result.push({ movie: item.movie, reason: item.reason });
        }
    }

    return result.length > 0 ? result : null;
};

// ---------------------------------------------------------------------------
// GET /api/user/recommendations
// ---------------------------------------------------------------------------
export const getMovieRecommendations = async (req, res) => {
    try {
        const userId = req.auth().userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const upcomingShows = await Show.find({ showDateTime: { $gte: new Date() } })
            .populate("movie")
            .sort({ showDateTime: 1 });

        const uniqueMoviesMap = new Map();
        upcomingShows.forEach((show) => {
            if (show.movie?._id) {
                uniqueMoviesMap.set(String(show.movie._id), show.movie);
            }
        });

        const candidates = Array.from(uniqueMoviesMap.values());
        if (candidates.length === 0) {
            return res.json({
                success: true,
                source: "empty",
                hasPersonalSignals: false,
                recommendations: [],
            });
        }

        const [clerkUser, paidMovieBookings, userReviews] = await Promise.all([
            clerkClient.users.getUser(userId),
            Booking.find({
                user: userId,
                isPaid: true,
                bookingType: { $ne: "event" },
            }).populate({ path: "show", populate: { path: "movie" } }),
            Review.find({ user: userId }).populate("movie"),
        ]);

        const favoriteIds = Array.isArray(clerkUser.privateMetadata?.favorites)
            ? clerkUser.privateMetadata.favorites
            : [];
        const favoriteMovies = favoriteIds.length
            ? await Movie.find({ _id: { $in: favoriteIds } })
            : [];

        const profile = buildUserPreferenceProfile({
            favoriteMovies,
            paidMovieBookings,
            userReviews,
        });

        const cacheKey = JSON.stringify({
            userId,
            favs: favoriteIds.slice().sort(),
            bookings: paidMovieBookings.length,
            reviews: userReviews.length,
            candidates: candidates.map((m) => String(m._id)).sort(),
            hasKey: hasGeminiKey(),
        });

        const cached = recommendationCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
            return res.json(cached.payload);
        }

        const scoredCandidates = scoreCandidates(candidates, profile);

        let recommendations = null;
        let source = "content-match";

        if (hasGeminiKey() && profile.hasPersonalSignals) {
            try {
                recommendations = await rerankWithGemini(scoredCandidates, profile);
                if (recommendations) source = "gemini";
            } catch (err) {
                console.warn("Gemini recommendation fallback:", err.message);
            }
        }

        if (!recommendations) {
            recommendations = scoredCandidates.slice(0, 4).map(({ movie, reason }) => ({
                movie,
                reason,
            }));
        }

        const payload = {
            success: true,
            source,
            hasPersonalSignals: profile.hasPersonalSignals,
            topGenres: profile.topGenres,
            recommendations,
        };

        recommendationCache.set(cacheKey, {
            expiresAt: Date.now() + CACHE_TTL_MS,
            payload,
        });

        res.json(payload);
    } catch (error) {
        console.error("Recommendation error:", error.message);
        res.json({ success: false, message: error.message });
    }
};

const MOOD_GENRE_HINTS = [
    {
        pattern: /\b(scary|horror|spooky|ghost|dark|creepy|fear|haunted|nightmare)\b/i,
        genres: ["Horror", "Thriller", "Mystery"],
        label: "thrilling & dark",
    },
    {
        pattern: /\b(thrill|suspense|intense|edge|mystery|crime|adrenaline|action|fight|zombie)\b/i,
        genres: ["Thriller", "Action", "Mystery", "Crime"],
        label: "high-energy & intense",
    },
    {
        pattern: /\b(happy|fun|laugh|funny|comedy|light|chill|relax|cheer|bored|stress|feel[\s-]?good)\b/i,
        genres: ["Comedy", "Animation", "Family", "Adventure"],
        label: "fun & lighthearted",
    },
    {
        pattern: /\b(family|kids|child|children|cartoon|cute|animated)\b/i,
        genres: ["Animation", "Family", "Comedy"],
        label: "family-friendly",
    },
    {
        pattern: /\b(epic|grand|myth|legend|fantasy|adventure|magic|hero|quest|sci-fi|space)\b/i,
        genres: ["Adventure", "Fantasy", "Action", "Science Fiction"],
        label: "epic & adventurous",
    },
    {
        pattern: /\b(sad|cry|emotional|deep|heartfelt|touching|inspire|inspiring|hope|drama)\b/i,
        genres: ["Drama", "History", "Romance"],
        label: "emotional & meaningful",
    },
    {
        pattern: /\b(love|romantic|romance|date|couple)\b/i,
        genres: ["Romance", "Drama", "Comedy"],
        label: "romantic",
    },
];

const scoreByMoodFallback = (candidatesWithMeta, moodText) => {
    const cleanMood = moodText.trim().toLowerCase();
    const matchedHints = MOOD_GENRE_HINTS.filter((h) => h.pattern.test(cleanMood));
    const targetGenres = new Set(matchedHints.flatMap((h) => h.genres));
    const moodLabels = matchedHints.map((h) => h.label);

    const budgetMatch = cleanMood.match(/(?:under|below|less than|max|<=)\s*₹?\s*(\d+)/i);
    const maxBudget = budgetMatch ? Number(budgetMatch[1]) : (/\bcheap|budget\b/i.test(cleanMood) ? 200 : null);

    const pool = maxBudget !== null
        ? candidatesWithMeta.filter((item) => item.minPrice <= maxBudget)
        : candidatesWithMeta;

    if (maxBudget !== null && pool.length === 0) {
        return [];
    }

    const moodTokens = cleanMood
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3 && !["want", "watch", "movie", "movies", "feeling", "mood", "something", "with", "under"].includes(w));

    return pool
        .map(({ movie, minPrice }) => {
            const genres = extractGenreNames(movie.genres);
            const textBlob = `${movie.title || ""} ${movie.overview || ""} ${genres.join(" ")}`.toLowerCase();

            const matchingGenres = genres.filter((g) => targetGenres.has(g));
            const matchingTokens = moodTokens.filter((tok) => textBlob.includes(tok));

            let score = (Number(movie.vote_average) || 0) * 0.25;
            score += matchingGenres.length * 3.5;
            score += matchingTokens.length * 2.0;

            let reason = `Top-rated pick (${Number(movie.vote_average || 0).toFixed(1)}★) matching your vibe`;
            if (matchingGenres.length > 0 && moodLabels.length > 0) {
                reason = `Fits your ${moodLabels[0]} mood (${matchingGenres.slice(0, 2).join(", ")})`;
            } else if (matchingTokens.length > 0) {
                reason = `Matches "${matchingTokens[0]}" in ${genres[0] || "this story"}`;
            } else if (maxBudget !== null) {
                reason = `Ticket starts at ₹${minPrice} (within ₹${maxBudget})`;
            }

            return { movie, score, reason };
        })
        .sort((a, b) => b.score - a.score);
};

// ---------------------------------------------------------------------------
// POST /api/show/mood-recommend
// ---------------------------------------------------------------------------
export const recommendMoviesByMood = async (req, res) => {
    try {
        const mood = String(req.body?.mood || "").trim();
        if (!mood) {
            return res.json({ success: false, message: "Please describe your mood first." });
        }

        const upcomingShows = await Show.find({ showDateTime: { $gte: new Date() } })
            .populate("movie")
            .sort({ showDateTime: 1 });

        const candidateMap = new Map();
        upcomingShows.forEach((show) => {
            if (!show.movie?._id) return;
            const id = String(show.movie._id);
            const existing = candidateMap.get(id);
            const price = Number(show.showPrice) || 0;
            if (!existing) {
                candidateMap.set(id, {
                    movie: show.movie,
                    minPrice: price,
                    nextShowTime: show.showDateTime,
                });
            } else if (price < existing.minPrice) {
                existing.minPrice = price;
            }
        });

        const candidatesWithMeta = Array.from(candidateMap.values());
        if (candidatesWithMeta.length === 0) {
            return res.json({ success: true, source: "empty", recommendations: [] });
        }

        const cacheKey = JSON.stringify({
            mood: mood.toLowerCase(),
            ids: candidatesWithMeta.map((c) => `${c.movie._id}:${c.minPrice}`).sort(),
            hasKey: hasGeminiKey(),
        });

        const cached = moodCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
            return res.json(cached.payload);
        }

        const fallbackScored = scoreByMoodFallback(candidatesWithMeta, mood);
        let recommendations = null;
        let source = "mood-match";

        if (hasGeminiKey()) {
            try {
                const catalog = candidatesWithMeta.map(({ movie, minPrice, nextShowTime }) => ({
                    id: String(movie._id),
                    title: movie.title,
                    genres: extractGenreNames(movie.genres),
                    rating: Number(movie.vote_average || 0).toFixed(1),
                    minPriceINR: minPrice,
                    nextShowTime,
                    overview: (movie.overview || "").slice(0, 180),
                }));

                const prompt = `You are AllStar's AI movie mood concierge.
A user wrote their current mood / request: "${mood}"

Currently showing movies in the theater (ONLY choose IDs from this list):
${JSON.stringify(catalog)}

Rules:
- Select up to 4 movies that best fit the user's mood and any price/time constraints (e.g., if they asked for "under ₹200", ONLY pick movies where minPriceINR <= 200).
- If NO movie satisfies a strict budget/filter constraint, return { "picks": [] }.
- Return ONLY valid JSON:
{
  "picks": [
    { "movieId": "string", "reason": "short 6-12 word explanation of why it matches their mood" }
  ]
}`;

                const response = await callGeminiJson(prompt, { temperature: 0.5, timeout: 12000 });
                const picks = Array.isArray(response?.data?.picks) ? response.data.picks : null;

                if (picks !== null) {
                    const result = [];
                    const seen = new Set();

                    for (const pick of picks) {
                        const id = String(pick?.movieId || "");
                        const match = candidateMap.get(id);
                        if (match && !seen.has(id)) {
                            seen.add(id);
                            result.push({
                                movie: match.movie,
                                reason: String(pick.reason || "Recommended for your mood").trim(),
                            });
                        }
                        if (result.length >= 4) break;
                    }

                    recommendations = result;
                    source = "gemini";
                }
            } catch (err) {
                console.warn("Gemini mood recommendation fallback:", err.message);
            }
        }

        if (recommendations === null) {
            recommendations = fallbackScored.slice(0, 4).map(({ movie, reason }) => ({
                movie,
                reason,
            }));
        }

        const payload = {
            success: true,
            source,
            mood,
            recommendations,
        };

        moodCache.set(cacheKey, {
            expiresAt: Date.now() + MOOD_CACHE_TTL_MS,
            payload,
        });

        res.json(payload);
    } catch (error) {
        console.error("Mood recommendation error:", error.message);
        res.json({ success: false, message: error.message });
    }
};
