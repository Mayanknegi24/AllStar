export const protectAdmin = async (req, res, next)=>{
    try {
        const auth = req.auth();
        const userId = auth?.userId;

        if(!userId){
            return res.status(401).json({ success: false, message: "Please login to continue" });
        }

        next();
    } catch (error) {
        console.error(error);
        return res.status(401).json({ success: false, message: "not authorized" });
    }
}
