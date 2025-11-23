import React, { useState, useEffect, useRef } from 'react';
import { sendMessageToGemini } from './services/geminiService';
import { Message, Role, UserLocation, Place } from './types';
import { ChatMessage } from './components/ChatMessage';
import { MapView } from './components/MapView';

// Initial greeting message
const INITIAL_MESSAGE: Message = {
  id: 'init-1',
  role: Role.MODEL,
  text: "Hello! I'm your TastyMap guide. 🍕🍣\n\nI can help you find great places to eat nearby. Just tell me what you're craving! (e.g., \"Find a spicy ramen spot near me\" or \"Good coffee shops open now\").",
  timestamp: Date.now(),
};

export default function App() {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [location, setLocation] = useState<UserLocation | undefined>(undefined);
  const [locationError, setLocationError] = useState<string | null>(null);
  
  // API Key State
  const [apiKey, setApiKey] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKey, setTempKey] = useState('');

  // Map View State
  const [showMap, setShowMap] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    if (!showMap) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, showMap]);

  // Initialize: Load API Key and Location
  useEffect(() => {
    // Load Key
    const storedKey = localStorage.getItem('gemini_api_key');
    if (storedKey) {
      setApiKey(storedKey);
      setTempKey(storedKey);
    } else {
      setShowKeyModal(true);
    }

    // Load Location
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setLocationError(null);
        },
        (error) => {
          console.warn("Geolocation denied or error:", error);
          setLocationError("Location access needed for best 'nearby' results.");
        }
      );
    } else {
      setLocationError("Geolocation not supported by this browser.");
    }
  }, []);

  const handleSaveKey = () => {
    if (!tempKey.trim()) return;
    localStorage.setItem('gemini_api_key', tempKey.trim());
    setApiKey(tempKey.trim());
    setShowKeyModal(false);
  };
  
  const handleRemoveKey = () => {
    localStorage.removeItem('gemini_api_key');
    setApiKey('');
    setTempKey('');
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;
    
    if (!apiKey) {
        setShowKeyModal(true);
        return;
    }

    const userText = inputValue.trim();
    setInputValue(''); // Clear input early for better UX
    
    // Reset textarea height
    if (inputRef.current) {
        inputRef.current.style.height = 'auto';
    }

    const newUserMessage: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      text: userText,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      const historyForApi = messages.filter(m => m.id !== 'init-1');
      
      // Pass apiKey to service
      const response = await sendMessageToGemini(apiKey, historyForApi, userText, location);

      const newBotMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: Role.MODEL,
        text: response.text,
        groundingMetadata: response.groundingMetadata,
        places: response.places,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, newBotMessage]);
      
      // If we got places, automatically show the map on mobile if user prefers? 
      // Or just let them toggle. Let's keep it manual for now but maybe hint?
      if (response.places && response.places.length > 0) {
          // We could auto-open, but that might be annoying.
      }

    } catch (error) {
      console.error(error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: Role.MODEL,
        text: "Sorry, I encountered an error. Please check your API key or internet connection.",
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInputValue(e.target.value);
      e.target.style.height = 'auto';
      e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  // Aggregate all places from messages for the map
  const allPlaces = messages.reduce<Place[]>((acc, msg) => {
      if (msg.places) {
          return [...acc, ...msg.places];
      }
      return acc;
  }, []);

  return (
    <div className="flex flex-col h-full bg-gray-50 relative">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 w-10 h-10 rounded-xl flex items-center justify-center shadow-md">
             <i className="fas fa-map-marked-alt text-white text-lg"></i>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight hidden md:block">TastyMap AI</h1>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight md:hidden">TastyMap</h1>
            <p className="text-xs text-gray-500 font-medium hidden md:block">Powered by Gemini 2.5 Flash & Google Maps</p>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
             {/* Map Toggle Button */}
            <button 
                onClick={() => setShowMap(!showMap)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all shadow-sm ${
                    showMap 
                    ? 'bg-slate-800 text-white hover:bg-slate-700' 
                    : 'bg-white border border-gray-200 text-slate-700 hover:bg-gray-50'
                }`}
            >
                <i className={`fas ${showMap ? 'fa-list' : 'fa-map'}`}></i>
                <span>{showMap ? 'List View' : 'Map View'}</span>
            </button>

            {location ? (
            <div title="GPS Active" className="hidden md:flex w-8 h-8 items-center justify-center text-emerald-600 bg-emerald-50 rounded-full border border-emerald-100">
                <i className="fas fa-location-arrow text-xs"></i>
            </div>
            ) : (
            <div title={locationError || "Locating..."} className="hidden md:flex w-8 h-8 items-center justify-center text-amber-600 bg-amber-50 rounded-full border border-amber-100">
                <i className="fas fa-location-cross text-xs"></i>
            </div>
            )}
            
            <button 
                onClick={() => setShowKeyModal(true)}
                className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-emerald-600 bg-gray-100 hover:bg-emerald-50 transition-colors rounded-lg text-sm"
                title="Settings"
            >
                <i className="fas fa-key"></i>
            </button>
        </div>
      </header>

      {/* Content Area - Conditional Render */}
      <main className="flex-1 overflow-hidden relative">
          {showMap ? (
            <div className="absolute inset-0 z-10 bg-gray-100 p-2 md:p-4">
                <MapView places={allPlaces} userLocation={location} />
            </div>
          ) : (
            <div className="h-full overflow-y-auto p-4 sm:p-6 pb-32">
                <div className="max-w-3xl mx-auto">
                    {messages.map((msg) => (
                    <ChatMessage key={msg.id} message={msg} />
                    ))}
                    
                    {isLoading && (
                    <div className="flex w-full mb-6 justify-start animate-pulse">
                        <div className="flex max-w-[80%] flex-row gap-3">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center opacity-80">
                                <i className="fas fa-robot text-white"></i>
                            </div>
                            <div className="bg-white border border-gray-100 px-5 py-4 rounded-2xl rounded-tl-sm shadow-sm">
                                <div className="flex gap-1 items-center h-full">
                                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                </div>
                                <span className="text-xs text-gray-400 mt-2 block">Searching Maps...</span>
                            </div>
                        </div>
                    </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>
          )}
      </main>

      {/* Input Area - Always visible (or hidden on map view if preferred, currently visible) */}
      <div className={`absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-200 p-4 z-30 transition-transform duration-300 ${showMap ? 'translate-y-full md:translate-y-0' : 'translate-y-0'}`}>
        <div className="max-w-3xl mx-auto flex gap-3 items-end">
          <div className="relative flex-1">
             <textarea
                ref={inputRef}
                value={inputValue}
                onChange={handleInput}
                onKeyDown={handleKeyDown}
                placeholder={apiKey ? "Ask about nearby restaurants, cafes, etc..." : "Please set your API key first..."}
                disabled={!apiKey}
                rows={1}
                className="w-full bg-gray-100 border-0 focus:ring-2 focus:ring-emerald-500 focus:bg-white rounded-2xl px-5 py-3 pr-12 text-slate-800 placeholder-gray-500 resize-none max-h-32 shadow-inner text-base disabled:opacity-60 disabled:cursor-not-allowed"
             />
             <div className="absolute right-3 bottom-3 text-gray-400 text-xs pointer-events-none">
                <i className="fab fa-google"></i>
             </div>
          </div>
          
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading || !apiKey}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 shadow-md ${
                !inputValue.trim() || isLoading || !apiKey
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:scale-105 active:scale-95'
            }`}
          >
            <i className={`fas ${isLoading ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`}></i>
          </button>
        </div>
        <div className="max-w-3xl mx-auto mt-2 text-center">
             <p className="text-[10px] text-gray-400">AI can make mistakes. Check important info.</p>
        </div>
      </div>
      
      {/* Map View Mobile Input Toggle Hint (Optional improvement for mobile UX when map is active) */}
      {showMap && (
         <div className="absolute bottom-4 left-0 right-0 z-40 flex justify-center md:hidden">
             <button onClick={() => setShowMap(false)} className="bg-emerald-600 text-white px-6 py-2 rounded-full shadow-lg font-bold text-sm">
                 Back to Chat
             </button>
         </div>
      )}

      {/* API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all scale-100">
            <div className="bg-emerald-600 px-6 py-4 flex items-center justify-between">
                <h2 className="text-white font-bold text-lg">Setup API Key</h2>
                {apiKey && (
                   <button onClick={() => setShowKeyModal(false)} className="text-emerald-200 hover:text-white transition-colors">
                       <i className="fas fa-times"></i>
                   </button>
                )}
            </div>
            
            <div className="p-6">
              <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                To use TastyMap AI, you need a Google Gemini API key. The key is stored locally in your browser.
              </p>
              
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Gemini API Key</label>
                <input
                  type="password"
                  value={tempKey}
                  onChange={(e) => setTempKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                />
              </div>
              
              <div className="flex items-center justify-between mb-6">
                 <a 
                    href="https://aistudio.google.com/app/apikey" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs text-emerald-600 font-semibold hover:underline flex items-center gap-1"
                 >
                    <span>Get API Key</span>
                    <i className="fas fa-external-link-alt"></i>
                 </a>
              </div>

              <div className="flex gap-3">
                 {apiKey && (
                    <button 
                        onClick={handleRemoveKey}
                        className="flex-1 px-4 py-3 bg-red-50 text-red-600 font-semibold rounded-xl hover:bg-red-100 transition-colors"
                    >
                        Remove Key
                    </button>
                 )}
                 <button
                    onClick={handleSaveKey}
                    disabled={!tempKey.trim()}
                    className="flex-1 px-4 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-200 transition-all transform active:scale-95"
                 >
                    {apiKey ? 'Update Key' : 'Save Key'}
                 </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}