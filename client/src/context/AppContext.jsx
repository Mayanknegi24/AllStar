import { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const baseURL = import.meta.env.VITE_BASE_URL?.trim();

axios.defaults.baseURL = baseURL || "";

export const AppContext = createContext()

export const AppProvider = ({ children })=>{

    const [isAdmin, setIsAdmin] = useState(false)
    const [shows, setShows] = useState([])
    const [favoriteMovies, setFavoriteMovies] = useState([])
    const [recommendations, setRecommendations] = useState([])
    const [recommendationSource, setRecommendationSource] = useState(null)
    const [hasPersonalSignals, setHasPersonalSignals] = useState(false)
    const [recommendationsLoading, setRecommendationsLoading] = useState(false)
    const [theme, setTheme] = useState(() => {
        const saved = localStorage.getItem('allstar-theme')
        return saved === 'light' ? 'light' : 'dark'
    })

    const toggleTheme = useCallback(() => {
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
    }, [])

    useEffect(() => {
        const root = document.documentElement
        root.classList.remove('light', 'dark')
        root.classList.add(theme)
        root.style.colorScheme = theme
        localStorage.setItem('allstar-theme', theme)
    }, [theme])

    const image_base_url = import.meta.env.VITE_TMDB_IMAGE_BASE_URL;

    const {user} = useUser()
    const {getToken} = useAuth()
    const location = useLocation()
    const navigate = useNavigate()

    const fetchIsAdmin = async ()=>{
        try {
            const token = await getToken()

            if(!token){
                setIsAdmin(false)
                return
            }

            const {data} = await axios.get('/api/admin/is-admin', {headers: {Authorization: `Bearer ${token}`}})
            setIsAdmin(data.isAdmin)

            if(!data.isAdmin && location.pathname.startsWith('/admin')){
                navigate('/')
                toast.error('You are not authorized to access admin dashboard')
            }
        } catch (error) {
            console.error(error)
        }
    }

    const fetchShows = async ()=>{
        try {
            const { data } = await axios.get('/api/show/all')
            if(data.success){
                setShows(data.shows)
            }else{
                toast.error(data.message)
            }
        } catch (error) {
            console.error(error)
        }
    }

    const fetchFavoriteMovies = async ()=>{
        try {
            const token = await getToken()

            if(!token){
                setFavoriteMovies([])
                return
            }

            const { data } = await axios.get('/api/user/favorites', {headers: {Authorization: `Bearer ${token}`}})

            if(data.success){
                setFavoriteMovies(data.movies)
            }else{
                toast.error(data.message)
            }
        } catch (error) {
            console.error(error)
        }
    }

    const fetchRecommendations = useCallback(async ()=>{
        setRecommendationsLoading(true)
        try {
            const token = await getToken()

            if(!token){
                setRecommendations([])
                setRecommendationSource(null)
                setHasPersonalSignals(false)
                return
            }

            const { data } = await axios.get('/api/user/recommendations', {headers: {Authorization: `Bearer ${token}`}})

            if(data.success){
                setRecommendations(data.recommendations || [])
                setRecommendationSource(data.source || null)
                setHasPersonalSignals(Boolean(data.hasPersonalSignals))
            }
        } catch (error) {
            console.error(error)
        } finally {
            setRecommendationsLoading(false)
        }
    }, [getToken])

    useEffect(()=>{
        fetchShows()
    },[])

    useEffect(()=>{
        if(!user){
            setIsAdmin(false)
            setFavoriteMovies([])
            setRecommendations([])
            setRecommendationSource(null)
            setHasPersonalSignals(false)
        }else{
            fetchRecommendations()
        }
    },[user, fetchRecommendations])

    const value = {
        axios,
        fetchIsAdmin,
        user, getToken, navigate, isAdmin, shows, fetchShows,
        favoriteMovies, fetchFavoriteMovies, image_base_url,
        recommendations, recommendationSource, hasPersonalSignals,
        recommendationsLoading, fetchRecommendations,
        theme, toggleTheme
    }

    return (
        <AppContext.Provider value={value}>
            { children }
        </AppContext.Provider>
    )
}

export const useAppContext = ()=> useContext(AppContext)
