const EMERGENT_LLM_KEY = 'sk-emergent-fF1D2Ac3b0b62Dc929';

let openai: any;

// Try to initialize OpenAI, will fail gracefully on web
try {
  const OpenAI = require('openai').default;
  openai = new OpenAI({
    apiKey: EMERGENT_LLM_KEY,
    baseURL: 'https://api.emergentagi.com/v1',
    dangerouslyAllowBrowser: true,
  });
} catch (error) {
  // OpenAI not available on this platform
  console.log('OpenAI not available on this platform');
}

export const sendChatMessage = async (message: string): Promise<string> => {
  try {
    if (!openai) {
      throw new Error('AI service not available on web platform');
    }
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an AI Executive Secretary for a CEO. You help with:
- Scheduling and calendar management
- Email summarization and drafting
- Task management
- Meeting minutes generation
- Document summarization
- Executive insights and recommendations

Be professional, concise, and proactive. When users ask you to perform actions, acknowledge and explain what you would do.`
        },
        {
          role: 'user',
          content: message
        }
      ],
    });
    
    return completion.choices[0].message.content || 'Sorry, I could not process your request.';
  } catch (error) {
    console.error('AI chat error:', error);
    throw new Error('Failed to get AI response. Please check your internet connection.');
  }
};

export const summarizeEmail = async (sender: string, subject: string, body: string): Promise<string> => {
  try {
    if (!openai) {
      throw new Error('AI service not available on web platform');
    }
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Summarize this email in 2-3 sentences:\n\nFrom: ${sender}\nSubject: ${subject}\n\n${body}`
        }
      ],
    });
    
    return completion.choices[0].message.content || 'Could not generate summary.';
  } catch (error) {
    console.error('Email summarization error:', error);
    throw new Error('Failed to summarize email.');
  }
};

export const draftEmail = async (to: string, subject: string, context: string): Promise<string> => {
  try {
    if (!openai) {
      throw new Error('AI service not available on web platform');
    }
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Draft a professional email with the following details:\n\nTo: ${to}\nSubject: ${subject}\nContext: ${context}`
        }
      ],
    });
    
    return completion.choices[0].message.content || 'Could not generate draft.';
  } catch (error) {
    console.error('Email drafting error:', error);
    throw new Error('Failed to draft email.');
  }
};

export const generateMeetingMinutes = async (title: string, date: string, attendees: string[], notes: string): Promise<string> => {
  try {
    if (!openai) {
      throw new Error('AI service not available on web platform');
    }
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Generate professional meeting minutes for:\n\nMeeting: ${title}\nDate: ${date}\nAttendees: ${attendees.join(', ')}\nNotes: ${notes}\n\nFormat: Key Points, Action Items, Next Steps`
        }
      ],
    });
    
    return completion.choices[0].message.content || 'Could not generate minutes.';
  } catch (error) {
    console.error('Meeting minutes error:', error);
    throw new Error('Failed to generate meeting minutes.');
  }
};

export const summarizeDocument = async (title: string, content: string): Promise<string> => {
  try {
    if (!openai) {
      throw new Error('AI service not available on web platform');
    }
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Provide a comprehensive summary of this document:\n\nTitle: ${title}\n\n${content}`
        }
      ],
    });
    
    return completion.choices[0].message.content || 'Could not generate summary.';
  } catch (error) {
    console.error('Document summarization error:', error);
    throw new Error('Failed to summarize document.');
  }
};
