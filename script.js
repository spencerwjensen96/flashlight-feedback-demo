// Store highlighted segments and scores
let speakingHighlightedSegments = [];
let writingHighlightedSegments = [];
let speakingScores = {};
let writingScores = {};
let speakingProbabilities = {};
let writingProbabilities = {};
let currentSelectedAudio = 'audio2'; // Track which audio is currently selected

// Get DOM elements
const transcriptionDiv = document.getElementById('transcription');
const writingDiv = document.getElementById('writing');
const speakingHighlightedList = document.getElementById('speaking-highlighted-segments');
const writingHighlightedList = document.getElementById('writing-highlighted-segments');
const speakingPraiseSelect = document.getElementById('speaking-praise-select');
const speakingNextStepsSelect = document.getElementById('speaking-nextsteps-select');
const writingPraiseSelect = document.getElementById('writing-praise-select');
const writingNextStepsSelect = document.getElementById('writing-nextsteps-select');
const generateBtn = document.getElementById('generate-btn');
const feedbackOutput = document.getElementById('feedback-output');
const feedbackSection = document.getElementById('feedback-section');
const copyBtn = document.getElementById('copy-btn');
const speakingScoresContainer = document.getElementById('speaking-scores');
const writingScoresContainer = document.getElementById('writing-scores');
const confettiCanvas = document.getElementById('confetti-canvas');
let confettiBurst = null;

function triggerConfetti() {
  if (!window.confetti) {
    return;
  }

  const fire = confettiCanvas
    ? (confettiBurst ||= window.confetti.create(confettiCanvas, { resize: true, useWorker: true }))
    : window.confetti;

  fire({
    particleCount: 120,
    spread: 55,
    startVelocity: 55,
    angle: 60,
    origin: { x: 0.03, y: 0.9 }
  });

  fire({
    particleCount: 120,
    spread: 55,
    startVelocity: 55,
    angle: 120,
    origin: { x: 0.97, y: 0.9 }
  });

  fire({
    particleCount: 60,
    spread: 80,
    startVelocity: 40,
    angle: 60,
    origin: { x: 0.03, y: 0.9 }
  });

  fire({
    particleCount: 60,
    spread: 80,
    startVelocity: 40,
    angle: 120,
    origin: { x: 0.97, y: 0.9 }
  });
}

document.addEventListener('keydown', (event) => {
  if (event.metaKey && (event.key === '.' || event.code === 'Period')) {
    event.preventDefault();
    triggerConfetti();
  }
});

// Calculate average speaking score
function calculateAverageSpeakingScore() {
  const scores = Object.values(speakingScores);
  if (scores.length === 0) return 3; // Default to 3 if no scores
  const sum = scores.reduce((a, b) => a + b, 0);
  return sum / scores.length;
}

// Calculate average writing score
function calculateAverageWritingScore() {
  const scores = Object.values(writingScores);
  if (scores.length === 0) return 3; // Default to 3 if no scores
  const sum = scores.reduce((a, b) => a + b, 0);
  return sum / scores.length;
}

// Find the closest score key in the lookup table
function findClosestScoreKey(avgScore, lookup) {
  const keys = Object.keys(lookup).map(Number).sort((a, b) => a - b);

  // Find the closest key
  let closestKey = keys[0];
  let minDiff = Math.abs(avgScore - closestKey);

  for (const key of keys) {
    const diff = Math.abs(avgScore - key);
    if (diff < minDiff) {
      minDiff = diff;
      closestKey = key;
    }
  }

  return closestKey.toString();
}

// Generic function to update a dropdown based on score and lookup table
function updateDropdownByScore(selectElement, options, lookup, avgScore) {
  const scoreKey = findClosestScoreKey(avgScore, lookup);
  const lookupLabels = lookup[scoreKey] || [];
  // First 5 are core, rest are shuffled and we take 5 more
  const coreLabels = lookupLabels.slice(0, 5).concat(
    lookupLabels.slice(5).sort(() => Math.random() - 0.5).slice(0, 5)
  );

  // Save current selection
  const currentValue = selectElement.value;

  // Clear existing options
  selectElement.innerHTML = '';

  // Get only core options
  const coreOptions = options.filter(option =>
    coreLabels.includes(option.label)
  );

  // Sort core options by their order in the lookup table
  coreOptions.sort((a, b) => {
    return coreLabels.indexOf(a.label) - coreLabels.indexOf(b.label);
  });

  // Add core options directly (no optgroup needed since it's the only group)
  coreOptions.forEach(option => {
    const optionElement = document.createElement('option');
    optionElement.value = option.value;
    optionElement.textContent = option.label;
    selectElement.appendChild(optionElement);
  });

  // Select the first option
  if (selectElement.options.length > 0) {
    selectElement.selectedIndex = 0;
  }
}

// Update speaking next steps dropdown based on average score
function updateSpeakingNextStepsDropdown() {
  const config = window.feedbackConfig;
  const avgScore = calculateAverageSpeakingScore();
  updateDropdownByScore(speakingNextStepsSelect, config.nextStepsOptions, config.speakingNextStepsLookup, avgScore);
}

// Update writing next steps dropdown based on average score
function updateWritingNextStepsDropdown() {
  const config = window.feedbackConfig;
  const avgScore = calculateAverageWritingScore();
  updateDropdownByScore(writingNextStepsSelect, config.nextStepsOptions, config.writingNextStepsLookup, avgScore);
}

// Update speaking praise dropdown based on last average score
function updateSpeakingPraiseDropdown() {
  const config = window.feedbackConfig;
  const avgScore = config.lastAvgScore?.speaking || 3;
  updateDropdownByScore(speakingPraiseSelect, config.praiseOptions, config.speakingNextStepsLookup, avgScore);
}

// Update writing praise dropdown based on last average score
function updateWritingPraiseDropdown() {
  const config = window.feedbackConfig;
  const avgScore = config.lastAvgScore?.writing || 3;
  updateDropdownByScore(writingPraiseSelect, config.praiseOptions, config.writingNextStepsLookup, avgScore);
}

// Initialize content from config
function initializeContent() {
  const config = window.feedbackConfig;

  // Populate student information
  document.getElementById('student-name').textContent = config.studentName;
  document.getElementById('student-grade').textContent = config.studentGrade;
  document.getElementById('submission-date').textContent = config.submissionDate;

  // Set default selected audio
  currentSelectedAudio = config.defaultAudio || 'audio2';

  // Populate student work - use transcription for selected audio
  const transcriptions = config.studentTranscriptions || { audio2: config.studentTranscription };
  transcriptionDiv.textContent = transcriptions[currentSelectedAudio] || '';
  writingDiv.textContent = config.studentWriting;

  // Populate last next steps
  if (config.lastNextSteps) {
    const speakingLastNextStep = document.getElementById('speaking-last-next-step');
    const writingLastNextStep = document.getElementById('writing-last-next-step');

    if (config.lastNextSteps.speaking) {
      speakingLastNextStep.innerHTML = `<strong>Last next step:</strong> ${config.lastNextSteps.speaking} <strong>Last avg. score:</strong> ${config.lastAvgScore.speaking}`;
    }
    if (config.lastNextSteps.writing) {
      writingLastNextStep.innerHTML = `<strong>Last next step:</strong> ${config.lastNextSteps.writing} <strong>Last avg. score:</strong> ${config.lastAvgScore.writing}`;
    }
  }

  // Populate all dropdowns dynamically based on scores
  updateSpeakingPraiseDropdown();
  updateWritingPraiseDropdown();
  updateSpeakingNextStepsDropdown();
  updateWritingNextStepsDropdown();

  // Initialize speaking scores
  config.speakingCategories.forEach(category => {
    const row = createScoreRow(category, 'speaking');
    speakingScoresContainer.appendChild(row);
    // Store probabilities
    if (category.probabilities) {
      speakingProbabilities[category.id] = category.probabilities;
    }
  });

  // Initialize writing scores
  config.writingCategories.forEach(category => {
    const row = createScoreRow(category, 'writing');
    writingScoresContainer.appendChild(row);
    // Store probabilities
    if (category.probabilities) {
      writingProbabilities[category.id] = category.probabilities;
    }
  });
}

// Create a score row with buttons
function createScoreRow(category, type) {
  const row = document.createElement('div');
  row.className = 'score-row';

  const label = document.createElement('div');
  label.className = 'score-label';
  label.textContent = category.label;

  const buttonsContainer = document.createElement('div');
  buttonsContainer.className = 'score-buttons';

  let maxProbability = 0;
  let maxProbabilityIndex = 0;

  // Find the most probable score
  if (category.probabilities) {
    category.probabilities.forEach((prob, idx) => {
      if (prob > maxProbability) {
        maxProbability = prob;
        maxProbabilityIndex = idx;
      }
    });
  }

  for (let i = 1; i <= 5; i++) {
    const buttonWrapper = document.createElement('div');
    buttonWrapper.className = 'score-btn-wrapper';

    const button = document.createElement('button');
    button.className = 'score-btn';
    button.textContent = i;

    // Add probability bar underneath
    const probabilityBar = document.createElement('div');
    probabilityBar.className = 'probability-bar';

    if (category.probabilities && category.probabilities[i-1]) {
      const probability = category.probabilities[i-1];
      // Scale opacity from 0.1 to 0.8
      const opacity = Math.min(Math.max(probability * 2, 0.1), 0.8);
      probabilityBar.style.opacity = opacity;

      // Add probability as title tooltip
      button.title = `${Math.round(probability * 100)}% probability`;
    }

    button.onclick = () => selectScore(type, category.id, i, button);

    buttonWrapper.appendChild(button);
    buttonWrapper.appendChild(probabilityBar);
    buttonsContainer.appendChild(buttonWrapper);

    // Auto-select the most probable score
    if (i - 1 === maxProbabilityIndex && category.probabilities) {
      // Use setTimeout to ensure DOM is ready
      setTimeout(() => {
        button.click();
      }, 0);
    }
  }

  row.appendChild(label);
  row.appendChild(buttonsContainer);

  return row;
}

// Handle score selection
function selectScore(type, categoryId, score, clickedButton) {
  // Store the score
  if (type === 'speaking') {
    speakingScores[categoryId] = score;
  } else {
    writingScores[categoryId] = score;
  }

  // Update button styles
  const row = clickedButton.parentElement.parentElement;
  const buttons = row.querySelectorAll('.score-btn');
  buttons.forEach(btn => {
    btn.classList.remove('selected');
  });
  clickedButton.classList.add('selected');

  // Update next steps dropdown when scores change
  if (type === 'speaking') {
    updateSpeakingNextStepsDropdown();
  } else {
    updateWritingNextStepsDropdown();
  }
}

// Initialize on page load
initializeContent();

// Add text selection handlers
transcriptionDiv.addEventListener('mouseup', () => handleTextSelection('speaking'));
writingDiv.addEventListener('mouseup', () => handleTextSelection('writing'));

// Handle text selection
function handleTextSelection(source) {
  const selection = window.getSelection();
  const selectedText = selection.toString().trim();

  if (selectedText.length > 0) {
    // Add to appropriate highlighted segments array
    if (source === 'speaking') {
      speakingHighlightedSegments.push({
        text: selectedText,
        source: 'Speaking'
      });
    } else {
      writingHighlightedSegments.push({
        text: selectedText,
        source: 'Writing'
      });
    }

    // Clear selection
    selection.removeAllRanges();

    // Update UI
    updateHighlightedLists();
  }
}

// Update the highlighted segments lists
function updateHighlightedLists() {
  // Update speaking highlighted list
  if (speakingHighlightedSegments.length === 0) {
    speakingHighlightedList.innerHTML = '<em>No success highlighted yet. Select text from the transcription above.</em>';
  } else {
    speakingHighlightedList.innerHTML = speakingHighlightedSegments.map((segment, index) => `
      <div class="highlight-item">
        <div class="text">"${segment.text}"</div>
        <button class="remove-btn" onclick="removeSpeakingHighlight(${index})">×</button>
      </div>
    `).join('');
  }

  // Update writing highlighted list
  if (writingHighlightedSegments.length === 0) {
    writingHighlightedList.innerHTML = '<em>No success highlighted yet. Select text from the writing above.</em>';
  } else {
    writingHighlightedList.innerHTML = writingHighlightedSegments.map((segment, index) => `
      <div class="highlight-item">
        <div class="text">"${segment.text}"</div>
        <button class="remove-btn" onclick="removeWritingHighlight(${index})">×</button>
      </div>
    `).join('');
  }
}

// Remove a speaking highlighted segment
function removeSpeakingHighlight(index) {
  speakingHighlightedSegments.splice(index, 1);
  updateHighlightedLists();
}

// Remove a writing highlighted segment
function removeWritingHighlight(index) {
  writingHighlightedSegments.splice(index, 1);
  updateHighlightedLists();
}

// Generate feedback
generateBtn.addEventListener('click', async () => {
  const config = window.feedbackConfig;
  const studentName = config.studentName;
  const transcription = transcriptionDiv.textContent.trim();
  const writing = writingDiv.textContent.trim();
  const speakingPraise = speakingPraiseSelect.value;
  const speakingNextSteps = speakingNextStepsSelect.value;
  const writingPraise = writingPraiseSelect.value;
  const writingNextSteps = writingNextStepsSelect.value;

  // Disable button and show loading
  generateBtn.disabled = true;
  feedbackSection.classList.remove('hidden');
  feedbackOutput.innerHTML = '<div>Generating personalized feedback...</div>';

  try {
    const response = await fetch('http://localhost:3000/generate-feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        studentName,
        transcription,
        writing,
        speakingPraise,
        speakingNextSteps,
        writingPraise,
        writingNextSteps,
        speakingHighlightedSegments,
        writingHighlightedSegments,
        speakingScores,
        writingScores,
        speakingProbabilities,
        writingProbabilities
      })
    });

    if (!response.ok) {
      throw new Error('Failed to generate feedback');
    }

    const data = await response.json();
    // Render markdown to HTML
    feedbackOutput.innerHTML = marked.parse(data.feedback);
    // Store raw text for copy functionality
    feedbackOutput.dataset.rawText = data.feedback;
    triggerConfetti();
  } catch (error) {
    console.error('Error:', error);
    feedbackOutput.innerHTML = '<em style="color: #d32f2f;">Error generating feedback. Make sure the server is running and your API key is set.</em>';
  } finally {
    generateBtn.disabled = false;
  }
});

// Copy feedback to clipboard
copyBtn.addEventListener('click', async () => {
  // Use stored raw markdown text if available, otherwise fall back to textContent
  const feedbackText = feedbackOutput.dataset.rawText || feedbackOutput.textContent;

  try {
    await navigator.clipboard.writeText(feedbackText);

    // Visual feedback
    copyBtn.classList.add('copied');
    const originalHTML = copyBtn.innerHTML;
    copyBtn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    `;

    // Reset after 2 seconds
    setTimeout(() => {
      copyBtn.classList.remove('copied');
      copyBtn.innerHTML = originalHTML;
    }, 2000);
  } catch (error) {
    console.error('Failed to copy:', error);
    alert('Failed to copy to clipboard');
  }
});

// Play audio buttons
const playAudioBtn1 = document.getElementById('play-audio-btn-1');
const playAudioBtn2 = document.getElementById('play-audio-btn-2');
const playAudioBtn3 = document.getElementById('play-audio-btn-3');

// Update visual selection state of audio buttons
function updateAudioButtonSelection() {
  const buttons = {
    'audio1': playAudioBtn1,
    'audio2': playAudioBtn2,
    'audio3': playAudioBtn3
  };

  // Remove 'active' class from all wrappers
  Object.values(buttons).forEach(btn => {
    btn.parentElement.classList.remove('active');
  });

  // Add 'active' class to selected button's wrapper
  if (buttons[currentSelectedAudio]) {
    buttons[currentSelectedAudio].parentElement.classList.add('active');
  }
}

// Switch transcription to the selected audio
function selectAudio(audioKey) {
  const config = window.feedbackConfig;
  const transcriptions = config.studentTranscriptions || { audio2: config.studentTranscription };

  currentSelectedAudio = audioKey;
  transcriptionDiv.textContent = transcriptions[audioKey] || '';

  // Clear highlighted segments when switching audio
  speakingHighlightedSegments = [];
  updateHighlightedLists();

  // Update button visual state
  updateAudioButtonSelection();
}

function setupAudioButton(button, audioNumber, audioKey, audioPath) {
  button.addEventListener('click', () => {
    // Switch transcription
    selectAudio(audioKey);

    // If audio path is provided, play the audio
    if (audioPath && audioPath.trim() !== '') {
      const audio = new Audio(audioPath);
      audio.play().catch(err => {
        console.error(`Error playing audio ${audioNumber}:`, err);
      });
    }
  });
}

setupAudioButton(playAudioBtn1, 1, 'audio1', window.feedbackConfig.audioFiles.audio1);
setupAudioButton(playAudioBtn2, 2, 'audio2', window.feedbackConfig.audioFiles.audio2); // This is the "Best" audio
setupAudioButton(playAudioBtn3, 3, 'audio3', window.feedbackConfig.audioFiles.audio3);

// Set initial visual state for audio buttons
updateAudioButtonSelection();

// All 1's button functionality
const allOnesBtn = document.getElementById('all-ones-btn');
let allOnesActive = false;

// Function to reset scores to their default (most probable) values
function resetScoresToDefault() {
  const config = window.feedbackConfig;

  // Reset speaking scores
  config.speakingCategories.forEach(category => {
    if (category.probabilities) {
      let maxProbIndex = 0;
      let maxProb = 0;
      category.probabilities.forEach((prob, idx) => {
        if (prob > maxProb) {
          maxProb = prob;
          maxProbIndex = idx;
        }
      });
      const score = maxProbIndex + 1;
      speakingScores[category.id] = score;

      // Update UI
      const container = document.getElementById('speaking-scores');
      const rows = container.querySelectorAll('.score-row');
      rows.forEach(row => {
        if (row.querySelector('.score-label').textContent === category.label) {
          const buttons = row.querySelectorAll('.score-btn');
          buttons.forEach(btn => btn.classList.remove('selected'));
          buttons[maxProbIndex].classList.add('selected');
        }
      });
    }
  });

  // Reset writing scores
  config.writingCategories.forEach(category => {
    if (category.probabilities) {
      let maxProbIndex = 0;
      let maxProb = 0;
      category.probabilities.forEach((prob, idx) => {
        if (prob > maxProb) {
          maxProb = prob;
          maxProbIndex = idx;
        }
      });
      const score = maxProbIndex + 1;
      writingScores[category.id] = score;

      // Update UI
      const container = document.getElementById('writing-scores');
      const rows = container.querySelectorAll('.score-row');
      rows.forEach(row => {
        if (row.querySelector('.score-label').textContent === category.label) {
          const buttons = row.querySelectorAll('.score-btn');
          buttons.forEach(btn => btn.classList.remove('selected'));
          buttons[maxProbIndex].classList.add('selected');
        }
      });
    }
  });

  // Update next steps dropdowns after resetting scores
  updateSpeakingNextStepsDropdown();
  updateWritingNextStepsDropdown();
}

const allOnesModal = document.getElementById('all-ones-modal');
const allOnesCodeBtns = document.querySelectorAll('.all-ones-type-btn');

let selectedAllOnesCode = null;

// Handle All 1's button click
allOnesBtn.addEventListener('click', () => {
  if (allOnesActive) {
    // Deselect - revert to default scores
    allOnesActive = false;
    allOnesBtn.classList.remove('all-ones-selected');
    resetScoresToDefault();
  } else {
    // Select - set all scores to 1
    allOnesActive = true;
    allOnesBtn.classList.add('all-ones-selected');

    const allScoreRows = document.querySelectorAll('.score-row');
    allScoreRows.forEach(row => {
      const buttons = row.querySelectorAll('.score-btn');
      // Click the first button (which is "1")
      if (buttons.length > 0) {
        buttons[0].click();
      }
    });
  }
  if (selectedAllOnesCode !== null) {
    // Deselect - revert to default state
    selectedAllOnesCode = null;
    allOnesBtn.textContent = "All 1's";
    allOnesBtn.classList.remove('all-ones-selected');
  } else {
    // Open modal to select type
    allOnesModal.classList.remove('hidden');
  }
});

// Close modal when clicking outside
allOnesModal.addEventListener('click', (e) => {
  if (e.target === allOnesModal) {
    allOnesModal.classList.add('hidden');
  }
});

// Handle exemplar type selection
allOnesCodeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    selectedAllOnesCode = btn.dataset.type;
    console.log(`Marked as All 1's Type ${selectedAllOnesCode}`);

    // Visual feedback - update button to show selected type
    allOnesBtn.textContent = `All 1's (${selectedAllOnesCode})`;
    allOnesBtn.classList.add('all-ones-selected');

    // Close modal
    allOnesModal.classList.add('hidden');
  });
});

// Exemplar modal functionality
const exemplarBtn = document.getElementById('exemplar-btn');
const exemplarModal = document.getElementById('exemplar-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const exemplarTypeBtns = document.querySelectorAll('.exemplar-type-btn');
let selectedExemplarType = null;

// Open modal or deselect if already selected
exemplarBtn.addEventListener('click', () => {
  if (selectedExemplarType !== null) {
    // Deselect - revert to default state
    selectedExemplarType = null;
    exemplarBtn.textContent = 'Mark as Exemplary';
    exemplarBtn.classList.remove('exemplar-selected');
  } else {
    // Open modal to select type
    exemplarModal.classList.remove('hidden');
  }
});

// Close modal
modalCloseBtn.addEventListener('click', () => {
  exemplarModal.classList.add('hidden');
  allOnesModal.classList.add('hidden');
});

// Close modal when clicking outside
exemplarModal.addEventListener('click', (e) => {
  if (e.target === exemplarModal) {
    exemplarModal.classList.add('hidden');
  }
});

// Handle exemplar type selection
exemplarTypeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    selectedExemplarType = btn.dataset.type;
    console.log(`Marked as Exemplary Type ${selectedExemplarType}`);

    // Visual feedback - update button to show selected type
    exemplarBtn.textContent = `Exemplar (Type ${selectedExemplarType})`;
    exemplarBtn.classList.add('exemplar-selected');

    // Close modal
    exemplarModal.classList.add('hidden');
  });
});
