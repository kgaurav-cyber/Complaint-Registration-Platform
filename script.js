/**
 * script.js
 * Handles local storage logic for the Complaint Registration Platform
 */

// Format date nicely
const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString(undefined, options);
};

const GEMINI_API_KEY = "AIzaSyCJb9NijFRiU4LxV20ZR5XFiTX0Q5mHyes"; // Replace with your actual Gemini API Key
let tempComplaintData = null;
let generatedQuestion = "";

// Initiate complaint saving and fetch a follow-up question
async function saveComplaint(event) {
    event.preventDefault(); // Prevent traditional form submission

    // Get form values
    const nameInput = document.getElementById('name').value.trim();
    const cityInput = document.getElementById('city').value.trim();
    const mobileInput = document.getElementById('mobile').value.trim();
    const complaintInput = document.getElementById('complaint').value.trim();

    // Basic validation
    if (!nameInput || !cityInput || !mobileInput || !complaintInput) {
        alert("Please fill in all fields.");
        return;
    }

    // Store data temporarily
    tempComplaintData = {
        id: Date.now().toString(),
        name: nameInput,
        city: cityInput,
        mobile: mobileInput,
        complaint: complaintInput,
        timestamp: new Date().toISOString()
    };

    // UI Updates: Disable button, show Gemini section
    const generateBtn = document.getElementById('generate-btn');
    generateBtn.disabled = true;
    generateBtn.textContent = "Processing...";

    const geminiSection = document.getElementById('gemini-section');
    const questionText = document.getElementById('gemini-question-text');
    geminiSection.classList.remove('hidden');

    // Construct prompt
    const promptText = `A user named ${nameInput} from ${cityInput} has registered the following complaint: "${complaintInput}". Please generate ONE specific, relevant follow-up question to ask the user to gather more useful details about this complaint. Provide only the question, nothing else.`;

    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent`;
        const payload = {
            contents: [
                { parts: [{ text: promptText }] }
            ]
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': GEMINI_API_KEY
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        generatedQuestion = data.candidates[0].content.parts[0].text.trim();

        // Show question and input
        questionText.textContent = generatedQuestion;

        const answerInput = document.getElementById('gemini-answer');
        answerInput.classList.remove('hidden');
        answerInput.required = true;

        const finalSubmitBtn = document.getElementById('final-submit-btn');
        finalSubmitBtn.classList.remove('hidden');

        // Hide the original continue button
        generateBtn.classList.add('hidden');

    } catch (error) {
        console.error("Error generating question:", error);
        questionText.textContent = "Could not generate a follow-up question. You can proceed to submit your complaint.";
        questionText.style.color = "red";

        const finalSubmitBtn = document.getElementById('final-submit-btn');
        finalSubmitBtn.classList.remove('hidden');
        generateBtn.classList.add('hidden');
    }
}

// Final submission including the answer
function submitFinalComplaint() {
    const answerInput = document.getElementById('gemini-answer');

    if (answerInput && !answerInput.classList.contains('hidden') && answerInput.required && !answerInput.value.trim() && generatedQuestion) {
        alert("Please answer the follow-up question.");
        return;
    }

    if (tempComplaintData) {
        // Add Q&A if they exist
        if (generatedQuestion) {
            tempComplaintData.followUpQuestion = generatedQuestion;
            tempComplaintData.followUpAnswer = answerInput ? answerInput.value.trim() : "";
        }

        // Get existing complaints from localStorage
        let complaints = [];
        const existingData = localStorage.getItem('complaints');
        if (existingData) {
            try {
                complaints = JSON.parse(existingData);
            } catch (e) {
                console.error("Error parsing existing complaints", e);
            }
        }

        // Add new and save back to localStorage
        complaints.unshift(tempComplaintData);
        localStorage.setItem('complaints', JSON.stringify(complaints));

        // Show success message and redirect
        const form = document.getElementById('complaint-form');
        const geminiSection = document.getElementById('gemini-section');
        const successMsg = document.getElementById('success-message');

        form.classList.add('hidden');
        geminiSection.classList.add('hidden');
        successMsg.classList.remove('hidden');

        // Redirect after 2 seconds
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
    }
}

// Load and display complaints on the homepage
function loadComplaints() {
    const container = document.getElementById('complaints-container');
    const emptyState = document.getElementById('empty-state');

    // Safety check - ensure we're on the right page
    if (!container) return;

    // Get complaints from localStorage
    let complaints = [];
    const existingData = localStorage.getItem('complaints');
    if (existingData) {
        try {
            complaints = JSON.parse(existingData);
        } catch (e) {
            console.error("Error parsing complaints", e);
        }
    }

    // Toggle empty state
    if (complaints.length === 0) {
        container.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    // Clear container (in case it's called multiple times)
    container.innerHTML = '';
    container.classList.remove('hidden');
    emptyState.classList.add('hidden');

    // Render complaints
    complaints.forEach(item => {
        const card = document.createElement('div');
        card.className = 'complaint-card';

        // Use textContent for safety against XSS, or create elements safely
        card.innerHTML = `
            <div class="card-header">
                <h3 class="card-title"></h3>
                <span class="card-date">${formatDate(item.timestamp)}</span>
            </div>
            <div class="card-body">
                <p class="card-text"></p>
                ${item.followUpQuestion ? `
                <div class="qa-section" style="margin-top: 15px; padding-top: 15px; border-top: 1px solid var(--border-color);">
                    <div style="margin-bottom: 8px;">
                        <strong>Q: </strong><span class="q-text"></span>
                    </div>
                    <div>
                        <strong>A: </strong><span class="a-text"></span>
                    </div>
                </div>
                ` : ''}
            </div>
            <div class="card-footer">
                <div class="card-icon">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                    <span class="city-val"></span>
                </div>
                <div class="card-icon">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                    <span class="mobile-val"></span>
                </div>
            </div>
        `;


        // Safely set text content
        card.querySelector('.card-title').textContent = item.name;
        card.querySelector('.card-text').textContent = item.complaint;
        card.querySelector('.city-val').textContent = item.city;
        card.querySelector('.mobile-val').textContent = item.mobile;

        if (item.followUpQuestion) {
            card.querySelector('.q-text').textContent = item.followUpQuestion;
            card.querySelector('.a-text').textContent = item.followUpAnswer;
        }

        container.appendChild(card);
    });
}
