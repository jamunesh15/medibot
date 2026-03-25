// =============================================
//  server.js
//  Entry point - only starts the server
// =============================================

const app  = require('./app');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});