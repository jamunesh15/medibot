// const express      = require('express');
// const cors         = require('cors');
// const cookieParser = require('cookie-parser');
// const morgan       = require('morgan');
// const helmet       = require('helmet');
// const rateLimit    = require('express-rate-limit');
// const mongoSanitize = require('express-mongo-sanitize');
// const hpp          = require('hpp');
// const dotenv       = require('dotenv');
// const mongoose     = require('mongoose');
// const connectDB    = require('./config/db');

// // Load env variables
// dotenv.config();

// // Connect to MongoDB
// connectDB();

// const app = express();

// // =============================================
// //  Security Middleware
// // =============================================
// app.use(helmet({
//     contentSecurityPolicy: false
// }));
// app.use(mongoSanitize());   // prevent MongoDB injection
// app.use(hpp());             // prevent HTTP param pollution

// // =============================================
// //  Rate Limiting
// // =============================================
// const limiter = rateLimit({
//     windowMs: 15 * 60 * 1000, // 15 minutes
//     max: 100,
//     message: { success: false, message: 'Too many requests, please try again later.' },
//     standardHeaders: true,
//     legacyHeaders: false,
// });
// app.use('/api/', limiter);

// // Stricter limiter for auth routes
// const authLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 20, // only 20 login/register attempts per 15 min
//     message: { success: false, message: 'Too many auth attempts, please try again later.' }
// });
// app.use('/api/auth/', authLimiter);

// // =============================================
// //  Body Parser
// // =============================================
// app.use(express.json({ limit: '10mb' }));
// app.use(express.urlencoded({ extended: true, limit: '10mb' }));
// app.use(cookieParser());

// // =============================================
// //  CORS
// // =============================================
// app.use(cors({
//     origin: ['http://localhost:3000', 'http://localhost:5173'],
//     credentials: true,
//     methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
//     allowedHeaders: ['Content-Type', 'Authorization'],
// }));
// app.options('/(.*)', cors());
// // =============================================
// //  Logging (dev only)
// // =============================================
// if (process.env.NODE_ENV === 'development') {
//     app.use(morgan('dev'));
// }

// // =============================================
// //  Serve Frontend Static Files
// // =============================================
// app.use(express.static(__dirname)); // serves index.html, script.js from root

// // =============================================
// //  Routes
// // =============================================
// app.get('/api', (req, res) => {
//     res.json({
//         success: true,
//         message: 'MediBot AI API',
//         version: '1.0.0',
//         endpoints: {
//             auth: '/api/auth',
//         }
//     });
// });

// app.use('/api/auth', require('./routes/authRoutes'));

// // =============================================
// //  Handle Unhandled Routes
// // =============================================
// app.use((req, res) => {
//     res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
// });

// // =============================================
// //  Global Error Handler
// // =============================================
// app.use((err, req, res, next) => {
//     console.error(`❌ Error: ${err.message}`);
//     res.status(err.statusCode || 500).json({
//         success: false,
//         message: err.message || 'Server Error'
//     });
// });

// // =============================================
// //  Graceful Shutdown
// // =============================================
// process.on('unhandledRejection', (err) => {
//     console.error(`❌ Unhandled Rejection: ${err.message}`);
// });

// process.on('uncaughtException', (err) => {
//     console.error(`❌ Uncaught Exception: ${err.message}`);
//     if (process.env.NODE_ENV === 'production') process.exit(1);
// });

// process.on('SIGTERM', () => {
//     console.log('👋 SIGTERM received: closing server');
//     mongoose.connection.close();
//     process.exit(0);
// });

// process.on('SIGINT', () => {
//     console.log('\n👋 SIGINT received: closing server');
//     mongoose.connection.close();
//     process.exit(0);
// });

// module.exports = app;


const express       = require('express');
const cors          = require('cors');
const cookieParser  = require('cookie-parser');
const morgan        = require('morgan');
const helmet        = require('helmet');
const rateLimit     = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp           = require('hpp');
const dotenv        = require('dotenv');
const mongoose      = require('mongoose');
const connectDB     = require('./config/db');

// Load env variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// =============================================
//  Security Middleware
// =============================================
app.use(helmet({ contentSecurityPolicy: false }));
app.use(mongoSanitize());   // prevent MongoDB injection
app.use(hpp());             // prevent HTTP param pollution

// =============================================
//  Rate Limiting
// =============================================
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { success: false, message: 'Too many requests, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/', limiter);

// Stricter limiter for auth routes
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { success: false, message: 'Too many auth attempts, please try again later.' }
});
app.use('/api/auth/', authLimiter);

// Chat-specific limiter (prevent Gemini API abuse)
const chatLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,   // 1 minute
    max: 15,                    // 15 messages per minute per IP
    message: { success: false, message: 'Too many messages. Please slow down.' }
});
app.use('/api/chat/', chatLimiter);

// =============================================
//  Body Parser
// =============================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// =============================================
//  CORS
// =============================================
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.options('/(.*)', cors());

// =============================================
//  Logging (dev only)
// =============================================
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// =============================================
//  Serve Frontend Static Files
// =============================================
app.use(express.static(__dirname));

// =============================================
//  Routes
// =============================================
app.get('/api', (req, res) => {
    res.json({
        success: true,
        message: 'MediBot AI API',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            chat: '/api/chat',
        }
    });
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));

// =============================================
//  Handle Unhandled Routes
// =============================================
app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// =============================================
//  Global Error Handler
// =============================================
app.use((err, req, res, next) => {
    console.error(`❌ Error: ${err.message}`);
    res.status(err.statusCode || 500).json({
        success: false,
        message: err.message || 'Server Error'
    });
});

// =============================================
//  Graceful Shutdown
// =============================================
process.on('unhandledRejection', (err) => {
    console.error(`❌ Unhandled Rejection: ${err.message}`);
});

process.on('uncaughtException', (err) => {
    console.error(`❌ Uncaught Exception: ${err.message}`);
    if (process.env.NODE_ENV === 'production') process.exit(1);
});

process.on('SIGTERM', () => {
    console.log('👋 SIGTERM received: closing server');
    mongoose.connection.close();
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('\n👋 SIGINT received: closing server');
    mongoose.connection.close();
    process.exit(0);
});

module.exports = app;