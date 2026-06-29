import { GoogleGenAI } from '@google/genai';
import { normalizePhonetically } from './db.js';

let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is missing. Please configure it in your Secrets.');
    }
    aiInstance = new GoogleGenAI({ apiKey: key });
  }
  return aiInstance;
}

// Interface for extracted elector data
export interface ExtractedElector {
  serial_number: number;
  house_number: string;
  elector_name_kn: string;
  elector_name_en: string;
  father_husband_name_kn: string;
  father_husband_name_en: string;
  gender: string;
  age: number;
  epic_number: string;
  village: string;
  booth_number: number;
  polling_station: string;
  part_number: number;
}

/**
 * Perform high-quality OCR and Transliteration of a scanned voter list page/image
 */
export async function processRollOCR(fileBuffer: Buffer, mimeType: string): Promise<ExtractedElector[]> {
  const client = getGeminiClient();
  const base64Data = fileBuffer.toString('base64');

  const prompt = `
    You are an expert OCR and electoral data entry operator specializing in Indian Electoral Rolls, specifically Karnataka State (Kannada language).
    Analyze this scanned electoral roll file and extract ALL voter records.
    The document is in Kannada.
    
    Tasks:
    1. Extract all rows/blocks of electors on this page.
    2. For each elector, extract:
       - Serial Number (ಕ್ರಮ ಸಂಖ್ಯೆ)
       - Elector Name in Kannada (ಮತದಾರರ ಹೆಸರು)
       - Transliterate the name to English beautifully (e.g. ರಮೇಶ್ -> Ramesh, ಪುಟ್ಟಗೌಡ -> Puttagowda)
       - Father's/Husband's Name in Kannada (ತಂದೆ/ಗಂಡನ ಹೆಸರು)
       - Transliterate Father's/Husband's name to English
       - House Number (ಮನೆ ಸಂಖ್ಯೆ)
       - Age (ವಯಸ್ಸು)
       - Gender (ಲಿಂಗ - Male/Female/Other)
       - EPIC Number (ಎಪಿಕ್ ಸಂಖ್ಯೆ, typically alphanumeric)
       - Part Number (ಭಾಗದ ಸಂಖ್ಯೆ)
       - Booth Number / Polling Station Name
       - Village Name (ಹಳ್ಳಿ)
    3. Clean any OCR scanning errors, resolve typos, and ensure realistic names.
    4. Format the output strictly as a JSON array of objects.
  `;

  const responseSchema = {
    type: 'ARRAY',
    items: {
      type: 'OBJECT',
      properties: {
        serial_number: { type: 'INTEGER' },
        house_number: { type: 'STRING' },
        elector_name_kn: { type: 'STRING' },
        elector_name_en: { type: 'STRING' },
        father_husband_name_kn: { type: 'STRING' },
        father_husband_name_en: { type: 'STRING' },
        gender: { type: 'STRING' },
        age: { type: 'INTEGER' },
        epic_number: { type: 'STRING' },
        village: { type: 'STRING' },
        booth_number: { type: 'INTEGER' },
        polling_station: { type: 'STRING' },
        part_number: { type: 'INTEGER' }
      },
      required: [
        'serial_number',
        'house_number',
        'elector_name_kn',
        'elector_name_en',
        'father_husband_name_kn',
        'father_husband_name_en',
        'gender',
        'age',
        'epic_number',
        'village',
        'booth_number',
        'polling_station',
        'part_number'
      ]
    }
  };

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema as any,
        temperature: 0.1 // lower temperature for deterministic extraction
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error('Received empty response from Gemini OCR engine.');
    }
    return JSON.parse(text) as ExtractedElector[];
  } catch (error) {
    console.error('Error during Gemini OCR processing:', error);
    throw error;
  }
}

/**
 * Transliterates a single Kannada name to English using AI
 */
export async function transliterateKannadaToEnglish(kannadaName: string): Promise<string> {
  const client = getGeminiClient();
  const prompt = `
    You are an expert in Kannada transliteration.
    Translate and transliterate this Kannada elector name into standard English phonetic spelling used in official documents.
    Return ONLY the transliterated English name. Do not explain or include punctuation.
    
    Example: ಪುಟ್ಟಗೌಡ -> Puttagowda
    Example: ರಮೇಶ್ -> Ramesh
    Example: ಲಕ್ಷ್ಮೀ -> Lakshmi
    
    Name to translate: "${kannadaName}"
  `;

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature: 0.0
      }
    });

    const result = response.text?.trim() || '';
    return result.replace(/[^a-zA-Z\s]/g, ''); // return clean alphabetic string
  } catch (error) {
    console.error('Error in transliteration:', error);
    // Fallback translation approximation if API fails
    return 'TransliterationPending';
  }
}

/**
 * Detects duplicate electors in the current set of database records using AI
 */
export async function detectDuplicatesAI(electors: any[]): Promise<Array<{ id1: number, id2: number, reason: string, score: number }>> {
  if (electors.length < 2) return [];
  const client = getGeminiClient();
  
  const simplifiedList = electors.map(e => ({
    id: e.id,
    name_kn: e.elector_name_kn,
    name_en: e.elector_name_en,
    father_kn: e.father_husband_name_kn,
    father_en: e.father_husband_name_en,
    age: e.age,
    gender: e.gender,
    house: e.house_number,
    village: e.village
  }));

  const prompt = `
    Analyze this list of electors and identify potential duplicate records (voters registered multiple times or identical voters with spelling mistakes).
    For each potential duplicate pair, provide:
    - id1: ID of first elector
    - id2: ID of second elector
    - reason: Short explanation of similarity (e.g. "Identical English transliterations, minor age difference")
    - score: Confidence score from 0.0 to 1.0
    
    Elector list: ${JSON.stringify(simplifiedList)}
  `;

  const responseSchema = {
    type: 'ARRAY',
    items: {
      type: 'OBJECT',
      properties: {
        id1: { type: 'INTEGER' },
        id2: { type: 'INTEGER' },
        reason: { type: 'STRING' },
        score: { type: 'NUMBER' }
      },
      required: ['id1', 'id2', 'reason', 'score']
    }
  };

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema as any,
        temperature: 0.1
      }
    });

    const result = response.text;
    return result ? JSON.parse(result) : [];
  } catch (error) {
    console.error('Error during AI duplicate detection:', error);
    return [];
  }
}

/**
 * Parses user voice/text commands using Gemini and converts them into structured actions
 */
export async function processAgentCommand(userCommand: string, state: any): Promise<any> {
  const client = getGeminiClient();
  const prompt = `
    You are an intelligent, proactive agentic AI voice assistant for the Karnataka Hunsur Taluk Electoral Roll Management System.
    The user is speaking or typing a command to control the system or ask a election-related question.
    Your job is to interpret their command, decide which application action to trigger, and write a helpful, friendly reply.

    Available actions to choose from (pick exactly one that matches best):
    1. 'SET_VIEW_MODE': Switch between main pages. Params: { view: 'landing' | 'login' | 'app' }
       - Match phrases like "go back", "show main page", "go to login", "open elector roll", "start search", "log out", "exit".
    2. 'SET_TAB': Change active tab in the main app (only relevant if view is 'app' or if switching to 'app' view). Params: { tab: 'dashboard' | 'search' | 'favorites' | 'upload' | 'audit' | 'duplicate' }
       - Match phrases like "show stats", "open analytics", "go to search tab", "show favorites", "upload roll", "audit logs", "show duplicates", "duplicate detection".
    3. 'SEARCH': Query electors in database. Params: { query: string, gender?: 'Male' | 'Female', village?: string, age_min?: number, age_max?: number }
       - Match phrases like "find Ramesh", "search for Ramesh in Hunsur", "show female voters", "show male voters in hunsur", "search epic KA123".
    4. 'TOGGLE_DARK_MODE': Toggles dark/light theme mode. Params: {}
       - Match "switch to dark mode", "light mode", "change theme", "toggle screen style", "dark theme".
    5. 'LOGIN_AS_ADMIN': Simulates or performs admin login. Params: {}
       - Match "log in as admin", "authenticate", "open officer portal", "admin access", "login admin".
    6. 'VIEW_VOTER_DETAILS': Open detail card of a specific elector. Params: { epicNumber?: string, id?: number }
       - Match "show voter details for EPIC...", "view ID 5", "who is voter KA12".
    7. 'PRINT_VOTER_SLIP': Trigger printing/slip generation for a voter. Params: { epicNumber?: string, id?: number }
       - Match "print slip for Ramesh", "generate card for ID 12", "download voter ID slip".
    8. 'ADD_VOTER': Open the modal or prepopulate the manual voter entry form. Params: { name?: string, age?: number, gender?: string, village?: string, epic_number?: string, house_number?: string }
       - Match "add new voter Ramesh", "register elector age 25 male", "insert a voter record".
    9. 'GENERAL_TALK': Answering general questions about Hunsur Taluk, Karnataka elections, how to use the app, or casual conversation. Params: { answer: string }
       - Match general questions like "What is this app?", "Who made this?", "Help me", or other questions.

    Current state of the application for context:
    ${JSON.stringify(state)}

    User's spoken command: "${userCommand}"
    
    Provide a clear, natural audio-friendly spoken reply (under 2 sentences) in the "reply" field. Be very responsive and polite.
    If the command is an action, the reply should say something like "Sure, switching to..." or "I've searched for...".
    Respond strictly with a single JSON object matching the schema.
  `;

  const agentResponseSchema = {
    type: 'OBJECT',
    properties: {
      action: {
        type: 'STRING',
        enum: [
          'SET_VIEW_MODE',
          'SET_TAB',
          'SEARCH',
          'TOGGLE_DARK_MODE',
          'LOGIN_AS_ADMIN',
          'VIEW_VOTER_DETAILS',
          'PRINT_VOTER_SLIP',
          'ADD_VOTER',
          'GENERAL_TALK'
        ]
      },
      params: {
        type: 'OBJECT',
        properties: {
          view: { type: 'STRING' },
          tab: { type: 'STRING' },
          query: { type: 'STRING' },
          gender: { type: 'STRING' },
          village: { type: 'STRING' },
          age_min: { type: 'INTEGER' },
          age_max: { type: 'INTEGER' },
          epicNumber: { type: 'STRING' },
          id: { type: 'INTEGER' },
          name: { type: 'STRING' },
          age: { type: 'INTEGER' },
          house_number: { type: 'STRING' },
          epic_number: { type: 'STRING' },
          answer: { type: 'STRING' }
        }
      },
      reply: { type: 'STRING' }
    },
    required: ['action', 'reply']
  };

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: agentResponseSchema as any,
        temperature: 0.2
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error('Received empty response from Gemini Voice Agent.');
    }
    return JSON.parse(text);
  } catch (error) {
    console.error('Error during voice command parsing:', error);
    return {
      action: 'GENERAL_TALK',
      reply: "I'm sorry, I encountered an issue processing that command. Please try again."
    };
  }
}

