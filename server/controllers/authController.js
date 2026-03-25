
const nodemailer  = require('nodemailer');
const User        = require('../models/User');

// =============================================
//  Helper: Send OTP Email
// =============================================
const sendOTPEmail = async (email, otp, name) => {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_PASS
        }
    });

    await transporter.sendMail({
        from:    `"MediBot AI" <${process.env.GMAIL_USER}>`,
        to:      email,
        subject: 'Your MediBot OTP Verification Code',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 30px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <h2 style="color: #1a6dcc;">MediBot AI</h2>
                <p>Hello <strong>${name}</strong>,</p>
                <p>Your OTP verification code is:</p>
                <div style="font-size: 36px; font-weight: bold; letter-spacing: 10px; color: #1a6dcc; text-align: center; padding: 20px; background: #f0f7ff; border-radius: 8px; margin: 20px 0;">
                    ${otp}
                </div>
                <p>This code expires in <strong>5 minutes</strong>.</p>
                <p style="color: #999; font-size: 12px;">If you did not request this, please ignore this email.</p>
            </div>
        `
    });
};

// =============================================
//  @route  POST /api/auth/register
// =============================================
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'All fields are required.' });
        }

        // Check if email already registered and verified
        const existingUser = await User.findOne({ email });
        if (existingUser && existingUser.isVerified) {
            return res.status(409).json({ success: false, message: 'Email already registered.' });
        }

        // If exists but not verified → delete and re-register
        if (existingUser && !existingUser.isVerified) {
            await User.deleteOne({ email });
        }

        // Create user — password hashed in model pre-save
        const user = await User.create({ name, email, password });

        // Generate OTP and save
        const otp = await user.generateOTP();
        await user.save();

        // Send OTP email
        try {
            await sendOTPEmail(email, otp, name);
        } catch (mailErr) {
            console.error('Email send error:', mailErr.message);
            // Still continue — log OTP to terminal as fallback
            console.log(`🔑 OTP for ${email}: ${otp}`);
        }

        return res.status(201).json({
            success: true,
            message: `OTP sent to ${email}. Please verify to complete registration.`,
            email
        });

    } catch (err) {
        console.error('Register error:', err.message);
        return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    }
};

// =============================================
//  @route  POST /api/auth/login
// =============================================
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required.' });
        }

        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid email or password.' });
        }

        if (!user.isVerified) {
            return res.status(401).json({ success: false, message: 'Account not verified. Please register and verify OTP first.' });
        }

        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password.' });
        }

        // No OTP needed for login — return JWT directly
        const token = user.generateToken();

        return res.json({
            success: true,
            message: 'Login successful!',
            token,
            user: {
                id:    user._id,
                name:  user.name,
                email: user.email
            }
        });

    } catch (err) {
        console.error('Login error:', err.message);
        return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    }
};

// =============================================
//  @route  POST /api/auth/verify-otp
// =============================================
const verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
        }

        const user = await User.findOne({ email }).select('+otp +otpExpire');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        if (Date.now() > user.otpExpire) {
            return res.status(400).json({ success: false, message: 'OTP has expired. Please try again.' });
        }

        const isMatch = await user.matchOTP(otp);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid OTP.' });
        }

        user.isVerified = true;
        user.otp        = undefined;
        user.otpExpire  = undefined;
        await user.save();

        const token = user.generateToken();

        return res.json({
            success: true,
            message: 'Verified successfully!',
            token,
            user: {
                id:    user._id,
                name:  user.name,
                email: user.email
            }
        });

    } catch (err) {
        console.error('Verify OTP error:', err.message);
        return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    }
};

// =============================================
//  @route  POST /api/auth/resend-otp
// =============================================
const resendOTP = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        const otp = await user.generateOTP();
        await user.save();

        try {
            await sendOTPEmail(email, otp, user.name);
        } catch (mailErr) {
            console.error('Email send error:', mailErr.message);
            console.log(`🔑 OTP for ${email}: ${otp}`);
        }

        return res.json({
            success: true,
            message: `New OTP sent to ${email}.`
        });

    } catch (err) {
        console.error('Resend OTP error:', err.message);
        return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
    }
};

module.exports = { register, login, verifyOTP, resendOTP };