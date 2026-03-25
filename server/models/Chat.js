const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ['user', 'model'],
        required: true
    },
    text: {
        type: String,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

const chatSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    title: {
        type: String,
        default: 'New Conversation'
    },
    messages: [messageSchema],
    lastMessageAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    // Summarised symptoms extracted over the session (optional meta)
    symptomsSummary: {
        type: String,
        default: ''
    }
}, { timestamps: true });

module.exports = mongoose.model('Chat', chatSchema);