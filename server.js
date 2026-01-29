require('dotenv').config();
const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const cors = require('cors');
const config = require('./config');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Generate feedback endpoint
app.post('/generate-feedback', async (req, res) => {
  try {
    const {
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
    } = req.body;

    // Build speaking highlighted segments section
    const speakingHighlightedSection = speakingHighlightedSegments && speakingHighlightedSegments.length > 0
      ? `\nThe teacher has highlighted these specific segments from the speaking to incorporate:\n${speakingHighlightedSegments.map((seg, idx) => `${idx + 1}. "${seg.text}"`).join('\n')}\n`
      : '';

    const speakingHighlightedInstruction = speakingHighlightedSegments && speakingHighlightedSegments.length > 0
      ? 'References the highlighted speaking segments where relevant'
      : '';

    // Build writing highlighted segments section
    const writingHighlightedSection = writingHighlightedSegments && writingHighlightedSegments.length > 0
      ? `\nThe teacher has highlighted these specific segments from the writing to incorporate:\n${writingHighlightedSegments.map((seg, idx) => `${idx + 1}. "${seg.text}"`).join('\n')}\n`
      : '';

    const writingHighlightedInstruction = writingHighlightedSegments && writingHighlightedSegments.length > 0
      ? 'References the highlighted writing segments where relevant'
      : '';

    // Build scores section
    let speakingScoresSection = '';
    if (speakingScores && Object.keys(speakingScores).length > 0) {
      speakingScoresSection = '\nSpeaking Scores (1-5 scale):\n';
      config.speakingCategories.forEach(cat => {
        if (speakingScores[cat.id]) {
          speakingScoresSection += `- ${cat.label}: ${speakingScores[cat.id]}/5\n`;
        }
      });
    }

    let writingScoresSection = '';
    if (writingScores && Object.keys(writingScores).length > 0) {
      writingScoresSection = '\nWriting Scores (1-5 scale):\n';
      config.writingCategories.forEach(cat => {
        if (writingScores[cat.id]) {
          writingScoresSection += `- ${cat.label}: ${writingScores[cat.id]}/5\n`;
        }
      });
    }

    // Build the prompt from config template
    const prompt = config.promptTemplate
      .replace('{studentName}', studentName || 'Student')
      .replace('{transcription}', transcription)
      .replace('{writing}', writing)
      .replace('{speakingPraise}', speakingPraise)
      .replace('{speakingNextSteps}', speakingNextSteps)
      .replace('{writingPraise}', writingPraise)
      .replace('{writingNextSteps}', writingNextSteps)
      .replace('{speakingHighlightedSection}', speakingHighlightedSection)
      .replace('{speakingHighlightedInstruction}', speakingHighlightedInstruction)
      .replace('{writingHighlightedSection}', writingHighlightedSection)
      .replace('{writingHighlightedInstruction}', writingHighlightedInstruction)
      .replace('{speakingScoresSection}', speakingScoresSection)
      .replace('{writingScoresSection}', writingScoresSection);

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const feedback = message.content[0].text;
    res.json({ feedback });
  } catch (error) {
    console.error('Error generating feedback:', error);
    res.status(500).json({ error: 'Failed to generate feedback' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Make sure to set ANTHROPIC_API_KEY in your .env file');
});
