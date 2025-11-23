import { GoogleGenAI, Content, Part } from "@google/genai";
import { Message, Role, UserLocation, Place } from "../types";

const SYSTEM_INSTRUCTION = `You are a helpful, enthusiastic, and knowledgeable food guide assistant. 
Your goal is to help users find the best restaurants, cafes, and bars based on their requests.
You have access to Google Maps data. 
ALWAYS use the Google Maps tool to find real, up-to-date places when the user asks for recommendations or location-specific info.
When you recommend a place, provide a brief appealing description and mention why it matches their request.

Formatting:
- Use Markdown.
- Use bolding for restaurant names.
- Use lists for multiple recommendations.

CRITICAL: After your text response, if you have recommended specific physical locations, you MUST generate a structured JSON representation of them wrapped in <map_data> tags.
The format MUST be:
<map_data>
[
  { "name": "Place Name", "latitude": 12.345, "longitude": 67.890, "description": "Short description" }
]
</map_data>
Ensure coordinates are as accurate as possible based on the map data you have access to.
`;

export const sendMessageToGemini = async (
  apiKey: string,
  history: Message[],
  currentMessage: string,
  location?: UserLocation
): Promise<{ text: string; groundingMetadata?: any; places?: Place[] }> => {
  try {
    // Initialize Gemini Client with user provided key
    const ai = new GoogleGenAI({ apiKey });

    // Convert app history to Gemini Content format
    const contents: Content[] = history.map((msg) => ({
      role: msg.role === Role.USER ? 'user' : 'model',
      parts: [{ text: msg.text }] as Part[],
    }));

    // Add current user message
    contents.push({
      role: 'user',
      parts: [{ text: currentMessage }] as Part[],
    });

    const model = 'gemini-2.5-flash';
    
    // Configure tools
    const tools = [{ googleMaps: {} }];
    
    // Configure toolConfig with location if available
    let toolConfig = undefined;
    if (location) {
      toolConfig = {
        retrievalConfig: {
          latLng: {
            latitude: location.latitude,
            longitude: location.longitude,
          },
        },
      };
    }

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools,
        toolConfig,
      },
    });

    const candidate = response.candidates?.[0];
    
    if (!candidate) {
      throw new Error("No response from AI");
    }

    let text = candidate.content?.parts?.map(p => p.text).join('') || "I found some places but couldn't generate a description.";
    const groundingMetadata = candidate.groundingMetadata;
    let places: Place[] = [];

    // Extract map data
    const mapDataRegex = /<map_data>([\s\S]*?)<\/map_data>/;
    const match = text.match(mapDataRegex);

    if (match && match[1]) {
      try {
        places = JSON.parse(match[1]);
        // Remove the map data block from the visible text
        text = text.replace(mapDataRegex, '').trim();
      } catch (e) {
        console.error("Failed to parse map data JSON", e);
      }
    }

    return { text, groundingMetadata, places };

  } catch (error) {
    console.error("Error calling Gemini:", error);
    throw error;
  }
};