const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
    name: {
        type:      String,
        required:  [true, 'Name is required'],
        trim:      true
    },
    email: {
        type:      String,
        required:  [true, 'Email is required'],
        unique:    true,
        lowercase: true,
        trim:      true
    },
    password: {
        type:      String,
        required:  [true, 'Password is required'],
        minlength: [6, 'Password must be at least 6 characters'],
        select:    false
    },
    isVerified: {
        type:    Boolean,
        default: false
    },
    otp: {
        type:   String,
        select: false
    },
    otpExpire: {
        type:   Date,
        select: false
    }
}, { timestamps: true });

// =============================================
//  Hash password before saving
//  Using 'done' instead of 'next' to avoid
//  conflict with Express next() function
// =============================================
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    const salt    = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// =============================================
//  Methods
// =============================================

userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.generateToken = function () {
    return jwt.sign(
        { id: this._id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

userSchema.methods.generateOTP = async function () {
    const plainOTP     = Math.floor(100000 + Math.random() * 900000).toString();
    const salt         = await bcrypt.genSalt(10);
    this.otp           = await bcrypt.hash(plainOTP, salt);
    this.otpExpire     = Date.now() + 5 * 60 * 1000;
    return plainOTP;
};

userSchema.methods.matchOTP = async function (enteredOTP) {
    return await bcrypt.compare(enteredOTP, this.otp);
};

module.exports = mongoose.model('User', userSchema);