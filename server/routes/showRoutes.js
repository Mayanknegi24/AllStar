import express from "express";
import { addShow, getMovieTrailer, getNowPlayingMovies, getShow, getShows } from "../controllers/showController.js";
import { recommendMoviesByMood } from "../controllers/aiRecommendationController.js";
import { protectAdmin } from "../middleware/auth.js";

const showRouter = express.Router();

showRouter.get('/now-playing',protectAdmin, getNowPlayingMovies)
showRouter.post('/add', protectAdmin, addShow)
showRouter.post('/mood-recommend', recommendMoviesByMood)
showRouter.get("/all", getShows)
showRouter.get("/:movieId/trailer", getMovieTrailer)
showRouter.get("/:movieId", getShow)

export default showRouter;