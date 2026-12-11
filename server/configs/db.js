import mongoose from 'mongoose';

const getMongoUri = () => {
    const uri = process.env.MONGODB_URI?.trim();

    if (!uri) {
        throw new Error('MONGODB_URI is not set');
    }

    const parsedUri = new URL(uri);

    if (!parsedUri.pathname || parsedUri.pathname === '/') {
        parsedUri.pathname = '/moviebook';
    }

    return parsedUri.toString();
};

let listenersAttached = false;
let retryTimer = null;

const attachListeners = () => {
    if (listenersAttached) return;
    listenersAttached = true;

    mongoose.connection.on('connected', () => {
        if (retryTimer) {
            clearTimeout(retryTimer);
            retryTimer = null;
        }
        console.log('Database connected');
    });

    mongoose.connection.on('error', (err) => {
        console.error('MongoDB connection error:', err.message);
    });
};

const connectDB = async () => {
    attachListeners();

    if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
        return;
    }

    try {
        await mongoose.connect(getMongoUri(), {
            serverSelectionTimeoutMS: 8000,
        });
    } catch (error) {
        console.error('MongoDB connection failed:', error.message);
        if (!process.env.VERCEL && !retryTimer) {
            retryTimer = setTimeout(() => {
                retryTimer = null;
                connectDB();
            }, 5000);
        }
    }
};

export default connectDB;
