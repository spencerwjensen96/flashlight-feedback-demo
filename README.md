# Student Feedback Generator Demo

A simple demo application for generating personalized feedback on student assignments using Claude AI.

## Features

- Display student transcription and writing samples
- Highlight specific segments to include in feedback
- Select praise and next steps focus areas from dropdowns
- Generate personalized feedback using Claude API

## Setup

1. Install dependencies:
```bash
npm install
```

2. Add your Anthropic API key to the `.env` file:
```
ANTHROPIC_API_KEY=your-api-key-here
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

## How to Use

1. **Highlight text**: Click and drag to select text from either the transcription or writing section. The selected text will be added to the "Highlighted Segments" list.

2. **Remove highlights**: Click the × button on any highlighted segment to remove it.

3. **Choose focus areas**: Select the desired praise focus and next steps focus from the dropdown menus.

4. **Generate feedback**: Click the "Generate Feedback" button to create personalized feedback using Claude.

## Customization

All customizable content is centralized in the `config.js` file. You can easily modify:

### Student Work Samples
Edit the `studentTranscription` and `studentWriting` properties to change the student's work displayed in the demo.

### Dropdown Options
- **Praise Options**: Modify the `praiseOptions` array to add, remove, or change praise focus areas
- **Next Steps Options**: Modify the `nextStepsOptions` array to add, remove, or change next steps focus areas

Each option has two properties:
- `value`: The value sent to the API
- `label`: The text displayed to the user

### Prompt Template
The `promptTemplate` property contains the prompt sent to Claude. You can customize the instructions and tone. Available variables:
- `{transcription}` - Student's transcription
- `{writing}` - Student's writing
- `{praise}` - Selected praise focus
- `{nextSteps}` - Selected next steps focus
- `{highlightedSegmentsSection}` - List of highlighted segments (auto-generated)
- `{highlightedSegmentsInstruction}` - Instruction to reference highlights (auto-generated)

After making changes to `config.js`, restart the server for the changes to take effect.
