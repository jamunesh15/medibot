
// function showAuth() {
//     document.getElementById('authSection').style.display = 'flex';
//     document.getElementById('chatSection').style.display = 'none';
// }

// function showChat(user) {
//     document.getElementById('authSection').style.display = 'none';
//     document.getElementById('chatSection').style.display = 'block';
//     document.getElementById('userNameDisplay').textContent = user.name;
// }

// // =============================================
// //  AUTH TAB SWITCHING
// // =============================================

// function switchTab(tab) {
//     document.getElementById('loginPanel').classList.remove('active');
//     document.getElementById('registerPanel').classList.remove('active');
//     document.getElementById('otpPanel').classList.remove('active');
//     document.getElementById('loginTabBtn').classList.remove('active');
//     document.getElementById('registerTabBtn').classList.remove('active');

//     document.getElementById(tab + 'Panel').classList.add('active');
//     document.getElementById(tab + 'TabBtn').classList.add('active');
//     hideAuthMessage();
// }

// function showOTPPanel(email) {
//     document.getElementById('loginPanel').classList.remove('active');
//     document.getElementById('registerPanel').classList.remove('active');
//     document.getElementById('loginTabBtn').classList.remove('active');
//     document.getElementById('registerTabBtn').classList.remove('active');

//     document.getElementById('otpPanel').classList.add('active');
//     document.getElementById('otpEmailDisplay').textContent = email;

//     // Clear OTP inputs and focus first box
//     document.querySelectorAll('.otp-digit').forEach(i => i.value = '');
//     document.getElementById('otp1').focus();

//     startResendTimer();
// }

// function goBackToAuth() {
//     switchTab('login');
// }

// // =============================================
// //  OTP INPUT HELPERS
// // =============================================

// function otpNext(current, nextId) {
//     if (current.value.length === 1 && nextId) {
//         document.getElementById(nextId).focus();
//     }
//     // Auto submit when all 6 digits filled
//     const allFilled = [...document.querySelectorAll('.otp-digit')].every(i => i.value !== '');
//     if (allFilled) handleVerifyOTP();
// }

// function otpBack(event, current, prevId) {
//     if (event.key === 'Backspace' && current.value === '' && prevId) {
//         document.getElementById(prevId).focus();
//     }
// }

// function startResendTimer() {
//     const resendBtn   = document.getElementById('resendBtn');
//     const resendTimer = document.getElementById('resendTimer');
//     let seconds = 60;

//     resendBtn.style.display   = 'none';
//     resendTimer.style.display = 'inline';
//     resendTimer.textContent   = `Resend in ${seconds}s`;

//     const interval = setInterval(() => {
//         seconds--;
//         resendTimer.textContent = `Resend in ${seconds}s`;
//         if (seconds <= 0) {
//             clearInterval(interval);
//             resendBtn.style.display   = 'inline';
//             resendTimer.style.display = 'none';
//         }
//     }, 1000);
// }

// // =============================================
// //  AUTH MESSAGE
// // =============================================

// function showAuthMessage(text, type) {
//     const el = document.getElementById('authMessage');
//     el.textContent = text;
//     el.className = `auth-message ${type}`;
//     el.style.display = 'block';
// }

// function hideAuthMessage() {
//     document.getElementById('authMessage').style.display = 'none';
// }

// // =============================================
// //  AUTH FUNCTIONS
// // =============================================

// let currentEmail = ''; // store email between steps

// async function handleLogin() {
//     const email    = document.getElementById('loginEmail').value.trim();
//     const password = document.getElementById('loginPassword').value;

//     if (!email || !password) return showAuthMessage('Please fill in all fields.', 'error');

//     const btn = document.getElementById('loginBtn');
//     btn.disabled = true;
//     btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';

//     try {
//         const res  = await fetch('/api/auth/login', {
//             method: 'POST',
//             headers: { 'Content-Type': 'application/json' },
//             body: JSON.stringify({ email, password })
//         });
//         const data = await res.json();

//         if (!res.ok) {
//             showAuthMessage(data.message, 'error');
//         } else {
//             // Login goes directly to chat — no OTP needed
//             localStorage.setItem('token', data.token);
//             localStorage.setItem('user', JSON.stringify(data.user));
//             showAuthMessage('Login successful!', 'success');
//             setTimeout(() => showChat(data.user), 800);
//         }
//     } catch (err) {
//         showAuthMessage('Cannot connect to server. Is it running?', 'error');
//     }

//     btn.disabled = false;
//     btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
// }

// async function handleRegister() {
//     const name     = document.getElementById('registerName').value.trim();
//     const email    = document.getElementById('registerEmail').value.trim();
//     const password = document.getElementById('registerPassword').value;

//     if (!name || !email || !password) return showAuthMessage('Please fill in all fields.', 'error');
//     if (password.length < 6) return showAuthMessage('Password must be at least 6 characters.', 'error');

//     const btn = document.getElementById('registerBtn');
//     btn.disabled = true;
//     btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending OTP...';

//     try {
//         const res  = await fetch('/api/auth/register', {
//             method: 'POST',
//             headers: { 'Content-Type': 'application/json' },
//             body: JSON.stringify({ name, email, password })
//         });
//         const data = await res.json();

//         if (!res.ok) {
//             showAuthMessage(data.message, 'error');
//         } else {
//             currentEmail = email;
//             showOTPPanel(email);
//         }
//     } catch (err) {
//         showAuthMessage('Cannot connect to server. Is it running?', 'error');
//     }

//     btn.disabled = false;
//     btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
// }

// async function handleVerifyOTP() {
//     const otp = [...document.querySelectorAll('.otp-digit')].map(i => i.value).join('');

//     if (otp.length < 6) return showAuthMessage('Please enter the full 6-digit OTP.', 'error');

//     const btn = document.getElementById('verifyOtpBtn');
//     btn.disabled = true;
//     btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';

//     try {
//         const res  = await fetch('/api/auth/verify-otp', {
//             method: 'POST',
//             headers: { 'Content-Type': 'application/json' },
//             body: JSON.stringify({ email: currentEmail, otp })
//         });
//         const data = await res.json();

//         if (!res.ok) {
//             showAuthMessage(data.message, 'error');
//             document.querySelectorAll('.otp-digit').forEach(i => i.value = '');
//             document.getElementById('otp1').focus();
//         } else {
//             localStorage.setItem('token', data.token);
//             localStorage.setItem('user', JSON.stringify(data.user));
//             showAuthMessage('Verified! Logging you in...', 'success');
//             setTimeout(() => showChat(data.user), 800);
//         }
//     } catch (err) {
//         showAuthMessage('Cannot connect to server.', 'error');
//     }

//     btn.disabled = false;
//     btn.innerHTML = '<i class="fas fa-check-circle"></i> Verify OTP';
// }

// async function handleResendOTP() {
//     try {
//         const res  = await fetch('/api/auth/resend-otp', {
//             method: 'POST',
//             headers: { 'Content-Type': 'application/json' },
//             body: JSON.stringify({ email: currentEmail })
//         });
//         const data = await res.json();

//         if (res.ok) {
//             showAuthMessage('New OTP sent to your email!', 'success');
//             startResendTimer();
//         } else {
//             showAuthMessage(data.message, 'error');
//         }
//     } catch (err) {
//         showAuthMessage('Cannot connect to server.', 'error');
//     }
// }

// function handleLogout() {
//     localStorage.removeItem('token');
//     localStorage.removeItem('user');
//     currentEmail = '';
//     showAuth();
// }

// // =============================================
// //  Medical knowledge database
// // =============================================
// const medicalDatabase = {
//     symptoms: {
//         "headache": {
//             homeRemedies: [
//                 "Rest in a quiet, dark room",
//                 "Apply a cold or warm compress to your forehead or neck",
//                 "Stay hydrated - drink plenty of water",
//                 "Try relaxation techniques like deep breathing or meditation",
//                 "Gently massage your temples and neck muscles"
//             ],
//             medications: [
//                 "Over-the-counter pain relievers like acetaminophen (Tylenol) or ibuprofen (Advil, Motrin)",
//                 "Aspirin (for adults only, not recommended for children)",
//                 "Combination medications with caffeine may help for tension headaches"
//             ],
//             doctorRecommendation: "Consider seeing a doctor if headaches are severe, frequent, or accompanied by other symptoms like vision changes, fever, or confusion.",
//             specialist: "For chronic or severe headaches, a neurologist may be appropriate.",
//             severity: "moderate"
//         },
//         "fever": {
//             homeRemedies: [
//                 "Stay well-hydrated with water, clear broths, or electrolyte solutions",
//                 "Rest as much as possible",
//                 "Use light bedding and clothing to avoid overheating",
//                 "Take a lukewarm bath or sponge bath",
//                 "Use a cool compress on your forehead"
//             ],
//             medications: [
//                 "Acetaminophen (Tylenol) - follow dosage instructions carefully",
//                 "Ibuprofen (Advil, Motrin) - can help reduce fever and relieve aches",
//                 "Aspirin (for adults only, not for children or teenagers)"
//             ],
//             doctorRecommendation: "See a doctor if fever is above 103°F (39.4°C), lasts more than 3 days, or is accompanied by severe symptoms like stiff neck, confusion, or difficulty breathing.",
//             specialist: "An infectious disease specialist may be needed for persistent fevers of unknown origin.",
//             severity: "moderate"
//         },
//         "cough": {
//             homeRemedies: [
//                 "Drink warm liquids like tea with honey (for adults and children over 1 year)",
//                 "Use a humidifier or take a steamy shower to moisten airways",
//                 "Try gargling with warm salt water",
//                 "Suck on cough drops or hard candy to soothe throat",
//                 "Elevate your head with extra pillows when sleeping"
//             ],
//             medications: [
//                 "For dry cough: Dextromethorphan (found in many OTC cough medicines)",
//                 "For chest congestion: Guaifenesin to loosen mucus",
//                 "For allergy-related cough: Antihistamines like cetirizine or loratadine"
//             ],
//             doctorRecommendation: "Consult a doctor if cough lasts more than 3 weeks, produces bloody or discolored mucus, or is accompanied by fever, shortness of breath, or wheezing.",
//             specialist: "A pulmonologist specializes in respiratory conditions.",
//             severity: "mild"
//         },
//         "sore throat": {
//             homeRemedies: [
//                 "Gargle with warm salt water several times a day",
//                 "Drink warm liquids like tea with honey and lemon",
//                 "Suck on throat lozenges or hard candy",
//                 "Use a humidifier to add moisture to the air",
//                 "Rest your voice as much as possible"
//             ],
//             medications: [
//                 "Pain relievers like acetaminophen or ibuprofen",
//                 "Throat sprays containing phenol or benzocaine",
//                 "Lozenges with menthol or numbing agents"
//             ],
//             doctorRecommendation: "See a doctor if sore throat is severe, lasts more than a week, or is accompanied by fever, rash, or difficulty swallowing.",
//             specialist: "An ENT (Ear, Nose, Throat) specialist for chronic or severe throat issues.",
//             severity: "mild"
//         },
//         "nausea": {
//             homeRemedies: [
//                 "Sip clear, cold beverages like water or ginger ale",
//                 "Eat bland foods like crackers, toast, or bananas",
//                 "Try ginger in tea, capsules, or candied form",
//                 "Avoid strong odors and fatty or spicy foods",
//                 "Get fresh air and sit upright after eating"
//             ],
//             medications: [
//                 "Bismuth subsalicylate (Pepto-Bismol, Kaopectate)",
//                 "Antihistamines like dimenhydrinate (Dramamine) for motion sickness",
//                 "Phosphorated carbohydrate solution (Emetrol)"
//             ],
//             doctorRecommendation: "Consult a doctor if nausea persists for more than a few days, is accompanied by severe abdominal pain, or if you're unable to keep liquids down.",
//             specialist: "A gastroenterologist for chronic digestive issues.",
//             severity: "moderate"
//         }
//     },

//     emergencySymptoms: [
//         "chest pain", "difficulty breathing", "severe bleeding", "sudden weakness",
//         "sudden vision changes", "severe head injury", "thoughts of self-harm",
//         "severe allergic reaction", "stroke symptoms", "uncontrolled bleeding"
//     ],

//     specialties: {
//         "neurologist": "For headaches, migraines, dizziness, numbness, or seizure disorders.",
//         "cardiologist": "For chest pain, palpitations, high blood pressure, or heart conditions.",
//         "pulmonologist": "For cough, shortness of breath, asthma, or chronic lung conditions.",
//         "gastroenterologist": "For stomach pain, nausea, vomiting, diarrhea, or digestive issues.",
//         "dermatologist": "For rashes, skin lesions, acne, or other skin conditions.",
//         "ent": "For ear pain, sore throat, sinus issues, or hearing problems.",
//         "orthopedist": "For joint pain, back pain, sports injuries, or fractures.",
//         "allergist": "For allergies, hives, allergic reactions, or asthma.",
//         "psychiatrist": "For anxiety, depression, mood disorders, or sleep problems."
//     }
// };

// // =============================================
// //  DOM Elements
// // =============================================
// const chatMessages          = document.getElementById('chatMessages');
// const userInput             = document.getElementById('userInput');
// const responseSection       = document.getElementById('responseSection');
// const recommendationContent = document.getElementById('recommendationContent');

// // =============================================
// //  Event Handlers
// // =============================================

// function handleKeyPress(event) {
//     if (event.key === 'Enter') processUserInput();
// }

// function quickSuggestion(symptomText) {
//     userInput.value = symptomText;
//     processUserInput();
// }

// function processUserInput() {
//     const inputText = userInput.value.trim();
//     if (!inputText) return;

//     addMessageToChat(inputText, 'user');
//     userInput.value = '';

//     setTimeout(() => {
//         const response = generateMedicalResponse(inputText.toLowerCase());
//         addMessageToChat(response.botResponse, 'bot');
//         displayDetailedRecommendations(response);
//     }, 800);
// }

// // =============================================
// //  Chat UI Functions
// // =============================================

// function addMessageToChat(text, sender) {
//     const messageDiv = document.createElement('div');
//     messageDiv.className = `message ${sender}-message`;

//     const messageHeader = document.createElement('div');
//     messageHeader.className = 'message-header';

//     const icon = document.createElement('i');
//     icon.className = sender === 'user' ? 'fas fa-user' : 'fas fa-robot';

//     const senderName = document.createElement('span');
//     senderName.textContent = sender === 'user' ? 'You' : 'MediBot AI';

//     messageHeader.appendChild(icon);
//     messageHeader.appendChild(senderName);

//     const messageText = document.createElement('p');
//     messageText.textContent = text;

//     messageDiv.appendChild(messageHeader);
//     messageDiv.appendChild(messageText);

//     chatMessages.appendChild(messageDiv);
//     chatMessages.scrollTop = chatMessages.scrollHeight;
// }

// // =============================================
// //  Medical Logic Functions
// // =============================================

// function generateMedicalResponse(inputText) {
//     for (const emergencySymptom of medicalDatabase.emergencySymptoms) {
//         if (inputText.includes(emergencySymptom)) {
//             return {
//                 botResponse: `I've detected symptoms that may require immediate medical attention. Please call emergency services or go to the nearest emergency room if you're experiencing: ${emergencySymptom}. This information is not a substitute for emergency medical care.`,
//                 recommendations: null,
//                 isEmergency: true
//             };
//         }
//     }

//     const matchedSymptoms = [];
//     for (const symptom of Object.keys(medicalDatabase.symptoms)) {
//         if (inputText.includes(symptom)) matchedSymptoms.push(symptom);
//     }

//     if (matchedSymptoms.length === 0) {
//         return {
//             botResponse: "I understand you're not feeling well. For more specific advice, please describe your symptoms in more detail. You can mention things like headache, fever, cough, sore throat, stomach pain, etc. If you're experiencing severe symptoms like chest pain or difficulty breathing, please seek emergency medical care immediately.",
//             recommendations: null,
//             isEmergency: false
//         };
//     }

//     const allHomeRemedies = [];
//     const allMedications  = [];
//     const allDoctorRecs   = [];
//     const allSpecialists  = [];
//     let overallSeverity   = "mild";

//     for (const symptom of matchedSymptoms) {
//         const symptomData = medicalDatabase.symptoms[symptom];

//         symptomData.homeRemedies.forEach(remedy => {
//             if (!allHomeRemedies.includes(remedy)) allHomeRemedies.push(remedy);
//         });

//         symptomData.medications.forEach(med => {
//             if (!allMedications.includes(med)) allMedications.push(med);
//         });

//         allDoctorRecs.push(symptomData.doctorRecommendation);

//         if (symptomData.specialist && !allSpecialists.includes(symptomData.specialist)) {
//             allSpecialists.push(symptomData.specialist);
//         }

//         if (symptomData.severity === "moderate" && overallSeverity === "mild") {
//             overallSeverity = "moderate";
//         }
//     }

//     let response = `Based on your symptoms (${matchedSymptoms.join(", ")}), here are some recommendations:\n\n`;
//     response += `• Home Remedies: ${allHomeRemedies.slice(0, 3).join(", ")}\n\n`;
//     response += `• Medication Suggestions: ${allMedications.slice(0, 2).join(", ")}\n\n`;
//     response += `• Doctor Advice: ${allDoctorRecs[0]}\n\n`;

//     if (allSpecialists.length > 0) {
//         response += `• Specialist Consideration: ${allSpecialists.join(" ")}\n\n`;
//     }

//     response += "Remember to consult a healthcare professional for proper diagnosis and treatment.";

//     return {
//         botResponse: response,
//         recommendations: {
//             homeRemedies: allHomeRemedies,
//             medications:  allMedications,
//             doctorRecs:   allDoctorRecs,
//             specialists:  allSpecialists,
//             severity:     overallSeverity
//         },
//         isEmergency: false
//     };
// }

// // =============================================
// //  Recommendations Display
// // =============================================

// function displayDetailedRecommendations(response) {
//     if (!response.recommendations) {
//         responseSection.style.display = 'none';
//         return;
//     }

//     const rec = response.recommendations;
//     let html = '';

//     html += `
//         <div class="section-content">
//             <h3><i class="fas fa-home"></i> Recommended Home Remedies</h3>
//             <ul>${rec.homeRemedies.map(remedy => `<li>${remedy}</li>`).join('')}</ul>
//         </div>
//     `;

//     html += `
//         <div class="section-content" style="margin-top: 20px;">
//             <h3><i class="fas fa-pills"></i> Over-the-Counter Medication Suggestions</h3>
//             <p><strong>Important:</strong> Always read and follow label instructions. Consult a pharmacist if you have questions.</p>
//             <ul>${rec.medications.map(med => `<li>${med}</li>`).join('')}</ul>
//         </div>
//     `;

//     html += `
//         <div class="section-content" style="margin-top: 20px;">
//             <h3><i class="fas fa-user-md"></i> When to See a Doctor</h3>
//             ${rec.doctorRecs.map(r => `<p>${r}</p>`).join('')}
//         </div>
//     `;

//     if (rec.specialists.length > 0) {
//         html += `
//             <div class="section-content" style="margin-top: 20px;">
//                 <h3><i class="fas fa-stethoscope"></i> Specialist Recommendations</h3>
//                 <p>Based on your symptoms, you might consider consulting:</p>
//                 <ul>${rec.specialists.map(spec => `<li>${spec}</li>`).join('')}</ul>
//             </div>
//         `;
//     }

//     const severityConfig = {
//         mild:     { text: "Your symptoms appear to be mild to moderate.", icon: "fa-info-circle", color: "#4CAF50" },
//         moderate: { text: "Your symptoms appear to be moderate. Consider consulting a healthcare provider if they persist or worsen.", icon: "fa-exclamation-circle", color: "#FF9800" }
//     };

//     const severity = severityConfig[rec.severity] || severityConfig.mild;

//     html += `
//         <div class="section-content" style="margin-top: 20px; padding: 15px; background-color: ${severity.color}10; border-left: 4px solid ${severity.color}; border-radius: 0 5px 5px 0;">
//             <h3><i class="fas ${severity.icon}" style="color: ${severity.color}"></i> Symptom Severity Assessment</h3>
//             <p>${severity.text}</p>
//         </div>
//     `;

//     recommendationContent.innerHTML = html;
//     responseSection.style.display = 'block';

//     setTimeout(() => responseSection.scrollIntoView({ behavior: 'smooth' }), 300);
// }

// // =============================================
// //  ON PAGE LOAD
// // =============================================
// window.onload = function () {
//     const token = localStorage.getItem('token');
//     const user  = JSON.parse(localStorage.getItem('user'));

//     if (token && user) {
//         showChat(user);
//         setTimeout(() => {
//             addMessageToChat(`Welcome back, ${user.name}! Describe your symptoms and I'll help you.`, 'bot');
//         }, 500);
//     } else {
//         showAuth();
//     }
// };


// =============================================
//  MediBot AI — script.js
//  Handles: Auth (Login / Register / OTP)
//           Chat with Gemini via backend API
// =============================================

const API = ''; // same origin — backend serves frontend statically

// ── State ─────────────────────────────────────
let currentUser  = null;   // { id, name, email }
let authToken    = null;   // JWT
let pendingEmail = null;   // email waiting for OTP (register flow)
let pendingMode  = null;   // 'register' | 'login' (unused for now)
let currentChatId = null;  // active chat session id
let chatSessions = [];     // session list for sidebar

// ── On page load ──────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
    const stored = localStorage.getItem('medibot_token');
    const user   = localStorage.getItem('medibot_user');

    if (stored && user) {
        authToken   = stored;
        currentUser = JSON.parse(user);
        showChat();
    } else {
        showAuth();
    }
});

// =============================================
//  SECTION TOGGLES
// =============================================
function showAuth() {
    document.getElementById('authSection').style.display = 'flex';
    document.getElementById('chatSection').style.display = 'none';
}

function showChat() {
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('chatSection').style.display = 'block';
    document.getElementById('userNameDisplay').textContent = currentUser.name;
    initializeChatUI();
}

async function initializeChatUI() {
    await loadSessions();
    if (!currentChatId && chatSessions.length > 0) {
        currentChatId = chatSessions[0].id;
    }
    if (currentChatId) {
        await openSession(currentChatId);
    } else {
        renderWelcomeMessage();
        updateActiveChatTag();
    }
}

// =============================================
//  TAB SWITCH (Login ↔ Register)
// =============================================
function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.form-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(tab + 'TabBtn').classList.add('active');
    document.getElementById(tab + 'Panel').classList.add('active');
    clearAuthMessage();
}

// =============================================
//  AUTH MESSAGES
// =============================================
function showAuthMsg(msg, type = 'error') {
    const el = document.getElementById('authMessage');
    el.textContent = msg;
    el.className   = 'auth-message ' + type;
    el.style.display = 'block';
}
function clearAuthMessage() {
    const el = document.getElementById('authMessage');
    el.style.display = 'none';
    el.textContent   = '';
}

// =============================================
//  REGISTER
// =============================================
async function handleRegister() {
    clearAuthMessage();
    const name     = document.getElementById('registerName').value.trim();
    const email    = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;

    if (!name || !email || !password) {
        return showAuthMsg('All fields are required.');
    }
    if (password.length < 6) {
        return showAuthMsg('Password must be at least 6 characters.');
    }

    const btn = document.getElementById('registerBtn');
    btn.disabled = true;
    btn.textContent = 'Creating account…';

    try {
        const res  = await fetch(`${API}/api/auth/register`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ name, email, password })
        });
        const data = await res.json();

        if (data.success) {
            pendingEmail = email;
            pendingMode  = 'register';
            document.getElementById('otpEmailDisplay').textContent = email;
            showOTPPanel();
            showAuthMsg(`OTP sent to ${email}`, 'success');
        } else {
            showAuthMsg(data.message);
        }
    } catch (e) {
        showAuthMsg('Network error. Please try again.');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
    }
}

// =============================================
//  LOGIN
// =============================================
async function handleLogin() {
    clearAuthMessage();
    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        return showAuthMsg('Email and password are required.');
    }

    const btn = document.getElementById('loginBtn');
    btn.disabled    = true;
    btn.textContent = 'Logging in…';

    try {
        const res  = await fetch(`${API}/api/auth/login`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (data.success) {
            saveSession(data.token, data.user);
            showChat();
        } else {
            showAuthMsg(data.message);
        }
    } catch (e) {
        showAuthMsg('Network error. Please try again.');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
    }
}

// =============================================
//  OTP PANEL
// =============================================
function showOTPPanel() {
    document.querySelectorAll('.form-panel').forEach(p => p.classList.remove('active'));
    document.getElementById('otpPanel').classList.add('active');
    // hide tabs while on OTP screen
    document.querySelector('.tabs').style.display = 'none';
    clearOTPInputs();
    startResendTimer();
}

function goBackToAuth() {
    document.getElementById('otpPanel').classList.remove('active');
    document.querySelector('.tabs').style.display = 'flex';
    switchTab('login');
    clearAuthMessage();
    stopResendTimer();
}

function clearOTPInputs() {
    ['otp1','otp2','otp3','otp4','otp5','otp6'].forEach(id => {
        document.getElementById(id).value = '';
    });
    document.getElementById('otp1').focus();
}

function otpNext(current, nextId) {
    if (current.value && nextId) {
        document.getElementById(nextId).focus();
    }
    // Auto-submit when last digit filled
    const full = getOTPValue();
    if (full.length === 6) handleVerifyOTP();
}

function otpBack(event, current, prevId) {
    if (event.key === 'Backspace' && !current.value && prevId) {
        document.getElementById(prevId).focus();
    }
}

function getOTPValue() {
    return ['otp1','otp2','otp3','otp4','otp5','otp6']
        .map(id => document.getElementById(id).value)
        .join('');
}

async function handleVerifyOTP() {
    clearAuthMessage();
    const otp = getOTPValue();
    if (otp.length !== 6) return showAuthMsg('Enter all 6 digits.');

    const btn = document.getElementById('verifyOtpBtn');
    btn.disabled    = true;
    btn.textContent = 'Verifying…';

    try {
        const res  = await fetch(`${API}/api/auth/verify-otp`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ email: pendingEmail, otp })
        });
        const data = await res.json();

        if (data.success) {
            showAuthMsg('Verified! Logging you in…', 'success');
            stopResendTimer();
            saveSession(data.token, data.user);
            setTimeout(showChat, 800);
        } else {
            showAuthMsg(data.message);
            clearOTPInputs();
        }
    } catch (e) {
        showAuthMsg('Network error. Please try again.');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-check-circle"></i> Verify OTP';
    }
}

// ── Resend OTP ────────────────────────────────
let resendInterval = null;

function startResendTimer() {
    const btn   = document.getElementById('resendBtn');
    const timer = document.getElementById('resendTimer');
    btn.style.display   = 'none';
    timer.style.display = 'inline';
    let seconds = 30;
    timer.textContent = `Resend in ${seconds}s`;
    resendInterval = setInterval(() => {
        seconds--;
        if (seconds <= 0) {
            stopResendTimer();
            btn.style.display   = 'inline';
            timer.style.display = 'none';
        } else {
            timer.textContent = `Resend in ${seconds}s`;
        }
    }, 1000);
}

function stopResendTimer() {
    if (resendInterval) {
        clearInterval(resendInterval);
        resendInterval = null;
    }
}

async function handleResendOTP() {
    clearAuthMessage();
    try {
        const res  = await fetch(`${API}/api/auth/resend-otp`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ email: pendingEmail })
        });
        const data = await res.json();
        if (data.success) {
            showAuthMsg('New OTP sent!', 'success');
            clearOTPInputs();
            startResendTimer();
        } else {
            showAuthMsg(data.message);
        }
    } catch (e) {
        showAuthMsg('Network error. Please try again.');
    }
}

// =============================================
//  SESSION HELPERS
// =============================================
function saveSession(token, user) {
    authToken   = token;
    currentUser = user;
    localStorage.setItem('medibot_token', token);
    localStorage.setItem('medibot_user',  JSON.stringify(user));
}

function handleLogout() {
    authToken   = null;
    currentUser = null;
    currentChatId = null;
    chatSessions = [];
    localStorage.removeItem('medibot_token');
    localStorage.removeItem('medibot_user');
    // Clear chat UI
    const msgs = document.getElementById('chatMessages');
    msgs.innerHTML = '';
    showAuth();
    switchTab('login');
}

// =============================================
//  CHAT — Sessions and history
// =============================================
async function loadSessions() {
    try {
        const res  = await fetch(`${API}/api/chat/sessions`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await res.json();
        if (!data.success) return;
        chatSessions = data.sessions || [];
        renderSessionList();
    } catch (e) {
        // keep silent and let chat continue
    }
}

function renderSessionList() {
    const list = document.getElementById('sessionList');
    if (!list) return;

    if (!chatSessions.length) {
        list.innerHTML = '<div class="session-meta" style="padding:8px;">No previous chats yet.</div>';
        return;
    }

    list.innerHTML = chatSessions.map(s => `
        <div class="session-item ${String(s.id) === String(currentChatId) ? 'active' : ''}" onclick="openSession('${s.id}')">
            <div class="session-title">${escapeHTML(s.title || 'New Conversation')}</div>
            <div class="session-meta">${formatSessionTime(s.updatedAt)} • ${Math.floor((s.messageCount || 0) / 2)} replies</div>
        </div>
    `).join('');
}

function formatSessionTime(value) {
    if (!value) return 'recent';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return 'recent';
    return d.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function updateActiveChatTag() {
    const tag = document.getElementById('activeChatTag');
    if (!tag) return;
    const active = chatSessions.find(s => String(s.id) === String(currentChatId));
    tag.textContent = active ? active.title : 'Current Chat';
}

async function openSession(chatId) {
    currentChatId = chatId;
    const msgs = document.getElementById('chatMessages');
    msgs.innerHTML = '';

    try {
        const res  = await fetch(`${API}/api/chat/history/${chatId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await res.json();
        if (!data.success) {
            renderWelcomeMessage();
            return;
        }

        const messages = data.messages || [];
        if (!messages.length) {
            renderWelcomeMessage();
        } else {
            for (const m of messages) {
                if (m.role === 'user') appendUserMessage(m.text);
                else await appendBotMessage(m.text);
            }
        }
    } catch (e) {
        renderWelcomeMessage();
    }

    renderSessionList();
    updateActiveChatTag();
}

async function createNewSession() {
    try {
        const res  = await fetch(`${API}/api/chat/session`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ title: 'New Conversation' })
        });
        const data = await res.json();
        if (!data.success) return;

        currentChatId = data.session.id;
        await loadSessions();
        renderWelcomeMessage();
        renderSessionList();
        updateActiveChatTag();
    } catch (e) {
        // no-op
    }
}

function renderWelcomeMessage() {
    const msgs = document.getElementById('chatMessages');
    msgs.innerHTML = `
        <div class="message bot-message message-visible">
            <div class="message-header">
                <i class="fas fa-robot"></i>
                <span>MediBot AI</span>
            </div>
            <p>Hello <strong>${currentUser.name}</strong>! I'm MediBot AI, your medical information assistant. I can help you with:</p>
            <ul style="margin: 10px 0 10px 20px;">
                <li>Home remedies for common symptoms</li>
                <li>Over-the-counter medication suggestions</li>
                <li>Doctor recommendations based on symptoms</li>
                <li>Specialist referrals when needed</li>
            </ul>
            <p>Please describe your symptoms in detail. For example: <em>"I have a headache and fever for two days."</em></p>
            <div class="suggestions">
                <div class="suggestion-btn" onclick="quickSuggestion('headache and fever')">Headache &amp; Fever</div>
                <div class="suggestion-btn" onclick="quickSuggestion('cough and sore throat')">Cough &amp; Sore Throat</div>
                <div class="suggestion-btn" onclick="quickSuggestion('stomach pain and nausea')">Stomach Pain &amp; Nausea</div>
                <div class="suggestion-btn" onclick="quickSuggestion('allergy rash and itching')">Allergy &amp; Rash</div>
            </div>
        </div>`;
}

// =============================================
//  CHAT — Send message
// =============================================
function handleKeyPress(event) {
    if (event.key === 'Enter') processUserInput();
}

function quickSuggestion(text) {
    document.getElementById('userInput').value = text;
    processUserInput();
}

async function processUserInput() {
    const input = document.getElementById('userInput');
    const message = input.value.trim();
    if (!message) return;

    input.value = '';

    appendUserMessage(message);
    const typingId = appendTypingIndicator();

    try {
        const res  = await fetch(`${API}/api/chat/send`, {
            method:  'POST',
            headers: {
                'Content-Type':  'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ message, chatId: currentChatId })
        });
        const data = await res.json();

        removeTypingIndicator(typingId);

        if (data.success) {
            if (data.chatId) currentChatId = data.chatId;
            await appendBotMessage(data.reply, { stream: true });
            await loadSessions();
            updateActiveChatTag();
        } else {
            if (data.code === 'GEMINI_QUOTA_EXCEEDED') {
                const retryHint = data.retryAfterSeconds
                    ? ` Try again in about ${data.retryAfterSeconds} seconds.`
                    : '';
                await appendBotMessage(`⚠️ ${data.message || 'Gemini API quota exceeded.'}${retryHint}`, { stream: true });
            } else {
                await appendBotMessage(`⚠️ ${data.message || 'Sorry, I could not process your request. Please try again.'}`, { stream: true });
            }
        }
    } catch (e) {
        removeTypingIndicator(typingId);
        await appendBotMessage('⚠️ Network error. Please check your connection and try again.', { stream: true });
    }
}

// =============================================
//  CHAT — DOM helpers
// =============================================
function appendUserMessage(text) {
    const msgs = document.getElementById('chatMessages');
    const div  = document.createElement('div');
    div.className = 'message user-message';
    div.innerHTML = `
        <div class="message-header">
            <i class="fas fa-user"></i>
            <span>You</span>
        </div>
        <p>${escapeHTML(text)}</p>`;
    msgs.appendChild(div);
    requestAnimationFrame(() => div.classList.add('message-visible'));
    scrollBottom();
}

async function appendBotMessage(text, options = {}) {
    const { stream = false } = options;
    const msgs = document.getElementById('chatMessages');
    const div  = document.createElement('div');
    div.className = 'message bot-message';
    div.innerHTML = `
        <div class="message-header">
            <i class="fas fa-robot"></i>
            <span>MediBot AI</span>
        </div>
        <div class="bot-content"></div>`;
    msgs.appendChild(div);
    requestAnimationFrame(() => div.classList.add('message-visible'));

    const contentEl = div.querySelector('.bot-content');
    if (stream) {
        await streamBotMessage(contentEl, text);
    } else {
        contentEl.innerHTML = formatBotText(text);
        contentEl.classList.add('content-reveal');
    }

    scrollBottom();
}

async function streamBotMessage(contentEl, fullText) {
    const text = String(fullText || '');
    const para = document.createElement('p');
    para.className = 'typewriter-text';
    contentEl.innerHTML = '';
    contentEl.appendChild(para);

    if (!text.length) {
        contentEl.innerHTML = formatBotText('');
        contentEl.classList.add('content-reveal');
        return;
    }

    let i = 0;
    const baseStep = text.length > 500 ? 4 : (text.length > 220 ? 3 : 2);

    while (i < text.length) {
        i += baseStep;
        para.textContent = text.slice(0, i);
        scrollBottom();
        await delay(14);
    }

    contentEl.innerHTML = formatBotText(text);
    contentEl.classList.add('content-reveal');
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function appendTypingIndicator() {
    const msgs = document.getElementById('chatMessages');
    const id   = 'typing-' + Date.now();
    const div  = document.createElement('div');
    div.id        = id;
    div.className = 'message bot-message';
    div.innerHTML = `
        <div class="message-header">
            <i class="fas fa-robot"></i>
            <span>MediBot AI</span>
        </div>
        <div class="typing-row">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
        </div>`;
    msgs.appendChild(div);
    requestAnimationFrame(() => div.classList.add('message-visible'));
    scrollBottom();
    return id;
}

function removeTypingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

function scrollBottom() {
    const msgs = document.getElementById('chatMessages');
    msgs.scrollTop = msgs.scrollHeight;
}

// =============================================
//  Text Formatters
// =============================================
function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function formatBotText(text) {
    // Bold: **text**
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Italic: *text*
    text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
    // Bullet lists: lines starting with - or •
    text = text.replace(/^[-•] (.+)$/gm, '<li>$1</li>');
    text = text.replace(/(<li>.*<\/li>)/gs, '<ul style="margin:8px 0 8px 20px;">$1</ul>');
    // Line breaks
    text = text.replace(/\n\n/g, '</p><p style="margin-top:10px;">');
    text = text.replace(/\n/g, '<br>');
    return `<p>${text}</p>`;
}

// =============================================
//  Clear Chat (optional UI button)
// =============================================
async function clearChat() {
    if (!confirm('Clear messages from this conversation?')) return;
    try {
        await fetch(`${API}/api/chat/clear`, {
            method:  'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ chatId: currentChatId })
        });
        document.getElementById('chatMessages').innerHTML = '';
        renderWelcomeMessage();
        await loadSessions();
        updateActiveChatTag();
    } catch (e) {
        alert('Failed to clear history.');
    }
}