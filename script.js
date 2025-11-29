let allQuestions = []; // Stores the full question bank
let quizQuestions = []; // Stores the 15 questions for the current quiz
let currentQuestionIndex = 0; // Tracks the current question index
let userResponses = [];
const introScreen = document.getElementById('intro-screen');
const quizPortal = document.getElementById('quiz-portal');
const startTestBtn = document.getElementById('start-test-btn');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const questionNumberSpan = document.getElementById('question-number');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const submitBtn = document.getElementById('submit-btn');

/**
 @returns {Promise<Array>}
**/
 async function fetchQuestions() {
    try {
        const response = await fetch('questions.json'); 
        allQuestions = await response.json();
        allQuestions = normalizeQuestions(allQuestions);

        const shuffled = allQuestions.sort(() => 0.5 - Math.random());
        quizQuestions = shuffled.slice(0, 15);

        userResponses = quizQuestions.map((q, index) => ({
            ques_no: index + 1,
            ques: q.ques,
            correct_ans: q.correct_ans,
            ans: null,
            isCorrect: false
        }));

        return quizQuestions;
    } catch (error) {
        console.error("Error fetching or parsing questions:", error);
        alert("Failed to load quiz questions. Please check the 'questions.json' file.");
        return [];
    }
}

/**
 * @param {Array} rawList
 * @returns {Array}
 */
function normalizeQuestions(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList.map(raw => {
        // question text
        const qtext = raw.ques || raw.question || raw.ques1 || raw.ques2 || raw.ques3 || raw.ques4 || raw.ques5 || '';
        // collect options
        const opts = [];
        ['option1','option2','option3','option4','optionA','optionB','optionC','optionD'].forEach(k => {
            if (raw[k]) opts.push(raw[k]);
        });
        if (opts.length === 0) {
            Object.keys(raw).forEach(k => { if (/^option/i.test(k)) opts.push(raw[k]); });
        }
        while (opts.length < 4) opts.push('');
        const correct = raw.correct_ans || raw.crt_ans || raw.correct || raw.answer || '';

        return {
            ques: qtext,
            option1: opts[0] || '',
            option2: opts[1] || '',
            option3: opts[2] || '',
            option4: opts[3] || '',
            correct_ans: correct
        };
    }).filter(q => q.ques && (q.option1 || q.option2 || q.option3 || q.option4));
}

function renderQuestion() {
    if (quizQuestions.length === 0) return;

    const currentQ = quizQuestions[currentQuestionIndex];
    const userRes = userResponses[currentQuestionIndex];

    questionNumberSpan.textContent = `Question ${userRes.ques_no} of ${quizQuestions.length}`;
    questionText.textContent = currentQ.ques;
    optionsContainer.innerHTML = ''; // Clear previous options
    
    // Create radio buttons for options
    for (let i = 1; i <= 4; i++) {
        const optionKey = `option${i}`;
        const optionValue = currentQ[optionKey];
        
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'answer';
        input.id = optionKey;
        input.value = optionValue;
        
        if (userRes.ans === optionValue) {
            input.checked = true;
        }

        input.addEventListener('change', (event) => {
            saveUserResponse(event.target.value, userRes.ques_no);
        });

        const label = document.createElement('label');
        label.htmlFor = optionKey;
        label.textContent = optionValue;
        label.prepend(input); // Add the radio button inside the label

        optionsContainer.appendChild(label);
    }
    updateNavigationButtons();
}

/**
 * @param {string} selectedAns The option value selected by the user.
 * @param {number} quesNo The 1-based index of the question.
 */
function saveUserResponse(selectedAns, quesNo) {
    const index = quesNo - 1;
    const currentQ = quizQuestions[index];
    const isCorrect = selectedAns === currentQ.correct_ans;

    userResponses[index].ans = selectedAns;
    userResponses[index].isCorrect = isCorrect;
    // console.log(`Question ${quesNo} saved. Answer: ${selectedAns}, Correct: ${isCorrect}`);
}

function updateNavigationButtons() {
    prevBtn.disabled = currentQuestionIndex === 0;
    nextBtn.disabled = currentQuestionIndex === quizQuestions.length - 1;
    
    if (currentQuestionIndex === quizQuestions.length - 1) {
        submitBtn.classList.remove('hidden');
        nextBtn.classList.add('hidden');
    } else {
        submitBtn.classList.add('hidden');
        nextBtn.classList.remove('hidden');
    }
}

function handleNext() {
    if (currentQuestionIndex < quizQuestions.length - 1) {
        currentQuestionIndex++;
        renderQuestion();
    }
}

function handlePrevious() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        renderQuestion();
    }
}

function handleSubmit() {
    renderResults(userResponses);
    // Show result screen
    introScreen.style.display = 'none';
    quizPortal.style.display = 'none';
    document.getElementById('result-screen').classList.remove('hidden');
}

/** Render results in the combined page */
function renderResults(results) {
    const detailedResultsDiv = document.getElementById('detailed-results');
    const scoreSummaryDiv = document.getElementById('score-summary');
    detailedResultsDiv.innerHTML = '';
    const totalQuestions = results.length;
    let correctCount = 0;

    results.forEach(response => {
        if (response.isCorrect) correctCount++;

        const resultItem = document.createElement('div');
        resultItem.classList.add('result-item');
        resultItem.style.marginBottom = '15px';
        resultItem.style.padding = '12px';
        resultItem.style.borderBottom = '1px solid #eee';

        const status = response.isCorrect ? 'Correct ✅' : 'Incorrect ❌';
        resultItem.innerHTML = `
            <div class="question-text"><strong>Q${response.ques_no}.</strong> ${response.ques}</div>
            <div>${status} &bull; Your Answer: <em>${response.ans || 'NOT ANSWERED'}</em></div>
            <div>Correct Answer: <strong>${response.correct_ans}</strong></div>
        `;

        detailedResultsDiv.appendChild(resultItem);
    });

    const percentage = ((correctCount / totalQuestions) * 100).toFixed(1);
    scoreSummaryDiv.innerHTML = `You scored <strong>${correctCount}</strong> out of <strong>${totalQuestions}</strong>. Accuracy: <strong>${percentage}%</strong>`;
}

function setupResultControls() {
    const restartBtn = document.getElementById('restart-btn');
    const backBtn = document.getElementById('back-to-portal-btn');
    restartBtn.addEventListener('click', () => {
        // reset quiz
        currentQuestionIndex = 0;
        fetchQuestions().then(() => {
            document.getElementById('result-screen').classList.add('hidden');
            introScreen.style.display = 'none';
            quizPortal.style.display = 'block';
            renderQuestion();
        });
    });
    backBtn.addEventListener('click', () => {
        document.getElementById('result-screen').classList.add('hidden');
        introScreen.style.display = 'block';
        quizPortal.style.display = 'none';
    });
}

async function init() {
    startTestBtn.addEventListener('click', async () => {
        await fetchQuestions();
        if (quizQuestions.length > 0) {
            // Toggle view
            introScreen.style.display = 'none';
            quizPortal.style.display = 'block';
            
            // Start the quiz
            currentQuestionIndex = 0;
            renderQuestion();
        }
    });

    nextBtn.addEventListener('click', handleNext);
    prevBtn.addEventListener('click', handlePrevious);
    submitBtn.addEventListener('click', handleSubmit);
    setupResultControls();
}

init(); // start the quiz