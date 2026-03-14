import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Brain, 
  Type as TypeIcon, 
  Eye, 
  Volume2, 
  Sparkles, 
  Send, 
  MessageSquare, 
  ChevronRight, 
  Download, 
  RefreshCw,
  Zap,
  BookOpen,
  Info,
  X,
  Upload,
  FileText,
  Trash2,
  CheckCircle2,
  History,
  Settings,
  AlertCircle,
  Trophy,
  Layout,
  Github,
  Twitter
} from 'lucide-react';

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
import { LearningStyle, ContentAdaptation, Message, Quiz } from './types';
import { adaptContent, generateVisual, generateAudio, chatWithAssistant, processMultimodalFile, generateQuiz } from './services/gemini';
import { extractTextFromFile } from './services/fileParser';

const BionicText = ({ text }: { text: string }) => {
  const words = text.split(' ').map((word, i) => {
    if (word.length <= 3) return <span key={i} className="mr-1.5"><b>{word.slice(0, 1)}</b>{word.slice(1)}</span>;
    const mid = Math.ceil(word.length / 2);
    return (
      <span key={i} className="mr-1.5">
        <b>{word.slice(0, mid)}</b>{word.slice(mid)}
      </span>
    );
  });
  return <div className="bionic-reading leading-relaxed tracking-tight">{words}</div>;
};

const QuizComponent = ({ quiz, onComplete }: { quiz: Quiz; onComplete: (score: number) => void }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const handleNext = () => {
    if (selectedOption === quiz.questions[currentQuestion].correctAnswer) {
      setScore(s => s + 1);
    }
    
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(c => c + 1);
      setSelectedOption(null);
      setShowExplanation(false);
    } else {
      setFinished(true);
      onComplete(score + (selectedOption === quiz.questions[currentQuestion].correctAnswer ? 1 : 0));
    }
  };

  if (finished) {
    return (
      <div className="text-center py-24 space-y-12">
        <div className="w-40 h-40 bg-emerald-50 text-emerald-600 rounded-[4rem] flex items-center justify-center mx-auto border border-emerald-100 shadow-2xl shadow-emerald-500/10 floating">
          <Trophy size={80} />
        </div>
        <div className="space-y-4">
          <h3 className="text-display text-5xl text-slate-900">Quiz Complete!</h3>
          <p className="text-slate-500 font-black text-xl uppercase tracking-widest">
            You scored <span className="text-emerald-600">{score}</span> / <span className="text-slate-900">{quiz.questions.length}</span>
          </p>
        </div>
        <button 
          onClick={() => {
            setFinished(false);
            setCurrentQuestion(0);
            setScore(0);
            setSelectedOption(null);
            setShowExplanation(false);
          }}
          className="px-16 py-6 accent-gradient text-white rounded-[2rem] font-black uppercase tracking-widest text-xs hover:scale-[1.05] transition-all shadow-2xl shadow-indigo-500/20"
        >
          Try Again
        </button>
      </div>
    );
  }

  const q = quiz.questions[currentQuestion];

  return (
    <div className="space-y-16">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-6 py-2.5 rounded-full uppercase tracking-[0.3em] border border-indigo-100 shadow-sm">
          Question {currentQuestion + 1} / {quiz.questions.length}
        </span>
        <div className="flex gap-3">
          {quiz.questions.map((_, i) => (
            <div key={i} className={`h-2.5 rounded-full transition-all duration-1000 ${i <= currentQuestion ? 'w-16 bg-indigo-600 shadow-lg shadow-indigo-500/20' : 'w-6 bg-slate-100'}`} />
          ))}
        </div>
      </div>

      <h3 className="text-display text-4xl text-slate-900 leading-tight">{q.question}</h3>

      <div className="grid gap-6">
        {q.options.map((opt, i) => (
          <button
            key={i}
            disabled={showExplanation}
            onClick={() => setSelectedOption(i)}
            className={`p-10 rounded-[3rem] border text-left transition-all group relative overflow-hidden ${
              selectedOption === i 
                ? 'border-indigo-500 bg-indigo-50 shadow-2xl shadow-indigo-500/5 ring-4 ring-indigo-500/5' 
                : 'border-slate-100 bg-slate-50/50 hover:border-indigo-200 hover:bg-white hover:shadow-xl hover:shadow-indigo-500/5'
            } ${showExplanation && i === q.correctAnswer ? 'border-emerald-500 bg-emerald-50 shadow-2xl shadow-emerald-500/5 ring-4 ring-emerald-500/5' : ''} ${
              showExplanation && selectedOption === i && i !== q.correctAnswer ? 'border-rose-500 bg-rose-50 shadow-2xl shadow-rose-500/5 ring-4 ring-rose-500/5' : ''
            }`}
          >
            <div className="flex items-center justify-between relative z-10">
              <span className={`text-xl font-bold ${selectedOption === i ? 'text-indigo-900' : 'text-slate-700'}`}>{opt}</span>
              <div className="shrink-0">
                {showExplanation && i === q.correctAnswer && <CheckCircle2 size={32} className="text-emerald-500" />}
                {showExplanation && selectedOption === i && i !== q.correctAnswer && <X size={32} className="text-rose-500" />}
              </div>
            </div>
          </button>
        ))}
      </div>

      {showExplanation ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-10"
        >
          <div className={`p-12 rounded-[3.5rem] border ${
            selectedOption === q.correctAnswer 
              ? 'bg-emerald-50 border-emerald-100 text-emerald-900' 
              : 'bg-slate-50 border-slate-100 text-slate-800'
          }`}>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] mb-6 opacity-60">
              {selectedOption === q.correctAnswer ? 'Excellent Insight' : 'Core Concept'}
            </p>
            <p className="text-xl font-medium leading-relaxed">{q.explanation}</p>
          </div>
          <button 
            onClick={handleNext}
            className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-indigo-600 transition-all shadow-2xl shadow-slate-900/10"
          >
            {currentQuestion < quiz.questions.length - 1 ? 'Next Challenge' : 'Finalize Quiz'}
          </button>
        </motion.div>
      ) : (
        <button 
          disabled={selectedOption === null}
          onClick={() => setShowExplanation(true)}
          className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Validate Answer
        </button>
      )}
    </div>
  );
};

export default function App() {
  const [input, setInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [style, setStyle] = useState<LearningStyle>('general');
  const [adaptation, setAdaptation] = useState<ContentAdaptation | null>(null);
  const [history, setHistory] = useState<ContentAdaptation[]>([]);
  const [loading, setLoading] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [clearHistoryModal, setClearHistoryModal] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'text' | 'visual' | 'quiz'>('text');
  const [hasKey, setHasKey] = useState(false);
  const [quotaError, setQuotaError] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected);
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    const savedHistory = localStorage.getItem('neuroadapt_history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('neuroadapt_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleProcess = async () => {
    let textToProcess = input;
    setQuotaError(false);

    if (file) {
      setLoading(true);
      try {
        const extracted = await extractTextFromFile(file);
        if (typeof extracted === 'string') {
          textToProcess = extracted;
        } else {
          // It's a multimodal file (PDF or Audio)
          textToProcess = await processMultimodalFile(extracted.base64, extracted.mimeType);
        }
        setInput(textToProcess); // Sync text area with extracted text
      } catch (error) {
        console.error(error);
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('429') || msg.toLowerCase().includes('exhausted')) {
          setQuotaError(true);
        } else {
          alert(msg);
        }
        setLoading(false);
        return;
      }
    }

    if (!textToProcess.trim()) return;
    setLoading(true);
    try {
      const result = await adaptContent(textToProcess, style);
      setAdaptation(result);
      setHistory(prev => [result, ...prev.slice(0, 9)]);
      setActiveTab('text');
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('429') || msg.toLowerCase().includes('exhausted')) {
        setQuotaError(true);
      } else {
        alert(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      setFile(droppedFile);
    }
  };

  const clearFile = () => {
    setFile(null);
    const input = document.getElementById('file-upload') as HTMLInputElement;
    if (input) input.value = '';
  };

  const handleGenerateVisual = async () => {
    if (!adaptation || adaptation.imageUrl) return;
    setLoading(true);
    setQuotaError(false);
    try {
      const url = await generateVisual(adaptation.visualPrompt || adaptation.title);
      setAdaptation({ ...adaptation, imageUrl: url });
      setActiveTab('visual');
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('429') || msg.toLowerCase().includes('exhausted')) {
        setQuotaError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const [isReadingSummary, setIsReadingSummary] = useState(false);
  const summaryAudioRef = useRef<HTMLAudioElement | null>(null);

  const handleReadSummary = async () => {
    if (!adaptation) return;
    
    if (isReadingSummary) {
      summaryAudioRef.current?.pause();
      setIsReadingSummary(false);
      return;
    }

    setLoading(true);
    setQuotaError(false);
    try {
      const textToRead = `Executive Summary. ${adaptation.summary.join('. ')}`;
      const url = await generateAudio(textToRead);
      const audio = new Audio(url);
      summaryAudioRef.current = audio;
      audio.play();
      setIsReadingSummary(true);
      audio.onended = () => setIsReadingSummary(false);
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('429') || msg.toLowerCase().includes('exhausted')) {
        setQuotaError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!adaptation || adaptation.quiz) return;
    setLoading(true);
    setQuotaError(false);
    try {
      const quiz = await generateQuiz(adaptation.adaptedText);
      const updated = { ...adaptation, quiz };
      setAdaptation(updated);
      setHistory(prev => prev.map(h => h.id === adaptation.id ? updated : h));
      setActiveTab('quiz');
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('429') || msg.toLowerCase().includes('exhausted')) {
        setQuotaError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg: Message = { role: 'user', text: chatInput, timestamp: Date.now() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setChatInput('');
    setChatLoading(true);
    setQuotaError(false);
    
    try {
      // Format history for the SDK
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      
      const response = await chatWithAssistant(chatInput, history);
      const modelMsg: Message = { role: 'model', text: response || 'I am sorry, I could not process that.', timestamp: Date.now() };
      setMessages(prev => [...prev, modelMsg]);
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('429') || msg.toLowerCase().includes('exhausted')) {
        setQuotaError(true);
        const errorMsg: Message = { role: 'model', text: 'API Quota Exceeded. Please use your own API key in Settings to continue.', timestamp: Date.now() };
        setMessages(prev => [...prev, errorMsg]);
      } else {
        const errorMsg: Message = { role: 'model', text: 'I encountered an error. Please try again.', timestamp: Date.now() };
        setMessages(prev => [...prev, errorMsg]);
      }
    } finally {
      setChatLoading(false);
    }
  };

  const handleOpenKeySelector = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      const selected = await window.aistudio.hasSelectedApiKey();
      setHasKey(selected);
    }
  };

  const styles: { id: LearningStyle; label: string; icon: any; color: string; glow: string; desc: string }[] = [
    { id: 'adhd', label: 'ADHD Focus', icon: Zap, color: 'bg-amber-500', glow: 'glow-amber', desc: 'Concise, bulleted, bionic reading.' },
    { id: 'dyslexia', label: 'Dyslexia Friendly', icon: TypeIcon, color: 'bg-blue-500', glow: 'glow-blue', desc: 'High-legibility fonts and spacing.' },
    { id: 'autism', label: 'Autism Clear', icon: Brain, color: 'bg-emerald-500', glow: 'glow-emerald', desc: 'Literal language, structured logic.' },
    { id: 'visual', label: 'Visual Learner', icon: Eye, color: 'bg-purple-500', glow: 'glow-purple', desc: 'Emphasis on diagrams and imagery.' },
    { id: 'auditory', label: 'Auditory Learner', icon: Volume2, color: 'bg-rose-500', glow: 'glow-rose', desc: 'Optimized for text-to-speech.' },
    { id: 'general', label: 'General Info', icon: Info, color: 'bg-slate-500', glow: 'glow-slate', desc: 'Balanced multi-modal approach.' },
  ];

  return (
    <div className="min-h-screen flex flex-col font-sans relative">
      {/* Liquid Background Elements */}
      <div className="liquid-bg">
        <div className="liquid-blob blob-1"></div>
        <div className="liquid-blob blob-2"></div>
        <div className="liquid-blob blob-3"></div>
        <div className="liquid-blob blob-4"></div>
      </div>

      {/* Header */}
      <header className="h-24 glass-panel sticky top-0 z-30 flex items-center px-10 justify-between border-b border-slate-200/40">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 accent-gradient rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-indigo-500/20">
            <Sparkles size={24} />
          </div>
          <div>
            <h1 className="text-display text-2xl tracking-tight text-slate-900">NeuroAdapt</h1>
            <p className="text-[10px] uppercase tracking-[0.3em] text-indigo-600 font-black opacity-60">Adaptive Learning Engine</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <AnimatePresence>
            {quotaError && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="hidden xl:flex items-center gap-3 px-4 py-2 bg-rose-50 border border-rose-100 rounded-xl text-rose-600 text-[10px] font-black tracking-widest"
              >
                <AlertCircle size={14} />
                <span>QUOTA EXCEEDED</span>
                <button 
                  onClick={handleOpenKeySelector}
                  className="ml-2 px-3 py-1 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20"
                >
                  UPGRADE
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          
          <button 
            onClick={handleOpenKeySelector}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all relative border ${
              hasKey ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-300'
            }`}
            title={hasKey ? "Custom API Key Active" : "Set Custom API Key"}
          >
            <Settings size={18} />
            {!hasKey && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-amber-500 rounded-full border-2 border-white"></span>
            )}
          </button>
          <div className="h-6 w-[1px] bg-slate-200 mx-2" />
          <button 
            onClick={() => setHistoryOpen(!historyOpen)}
            className="px-4 py-2 hover:bg-slate-50 rounded-xl transition-all text-slate-600 flex items-center gap-2 font-black text-[10px] uppercase tracking-widest"
          >
            <History size={18} />
            <span className="hidden sm:inline">Archive</span>
          </button>
          <div className="h-6 w-[1px] bg-slate-200 mx-2" />
          <button 
            onClick={() => setChatOpen(!chatOpen)}
            className="w-11 h-11 bg-slate-900 text-white rounded-xl flex items-center justify-center hover:bg-indigo-600 transition-all relative shadow-xl shadow-slate-900/10"
          >
            <MessageSquare size={18} />
            {messages.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-indigo-400 rounded-full border-2 border-slate-900"></span>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Column: Input & Controls */}
        <div className="lg:col-span-5 space-y-8">
          <section className="bento-card space-y-8">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="text-display text-3xl text-slate-900">Source</h2>
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">Material Input</p>
              </div>
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center border border-indigo-100">
                <Layout size={24} />
              </div>
            </header>
            
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative group transition-all duration-500 ${isDragging ? 'scale-[1.02]' : ''}`}
            >
              {!file ? (
                <div className={`border-2 border-dashed rounded-[2.5rem] p-10 flex flex-col items-center justify-center gap-6 transition-all duration-500 ${
                  isDragging ? 'border-indigo-500 bg-indigo-50/50 ring-[20px] ring-indigo-500/5' : 'border-slate-200 bg-slate-50/30 hover:border-indigo-300 hover:bg-slate-50/50'
                }`}>
                  <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-all duration-500 border border-slate-100">
                    <Upload size={32} />
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-black text-slate-900 tracking-tight">Drop your file here</p>
                    <p className="text-[10px] text-slate-400 mt-1 font-black uppercase tracking-widest">PDF, DOCX, or Audio</p>
                  </div>
                  <label className="px-8 py-3 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-900 hover:bg-slate-50 cursor-pointer shadow-sm transition-all active:scale-95">
                    Browse Files
                    <input type="file" className="hidden" onChange={handleFileChange} accept=".pdf,.docx,.mp3,.wav,.m4a" />
                  </label>
                </div>
              ) : (
                <div className="border border-indigo-100 bg-indigo-50/30 rounded-[2.5rem] p-8 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-white rounded-2xl shadow-xl flex items-center justify-center text-indigo-600 border border-slate-100">
                      <FileText size={28} />
                    </div>
                    <div>
                      <p className="text-base font-black text-slate-900 truncate max-w-[180px] tracking-tight">{file.name}</p>
                      <p className="text-[10px] text-indigo-600 uppercase tracking-[0.2em] font-black mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                  <button onClick={() => setFile(null)} className="w-11 h-11 flex items-center justify-center hover:bg-rose-50 rounded-xl transition-all text-rose-500">
                    <Trash2 size={20} />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Manual Entry</label>
                {input && <button onClick={() => setInput('')} className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:underline">Clear</button>}
              </div>
              <textarea 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste the content you want to adapt here..."
                className="w-full h-48 glass-input p-6 text-base resize-none custom-scrollbar leading-relaxed font-medium"
              />
            </div>
          </section>

          <section className="bento-card space-y-6">
            <header>
              <h3 className="text-display text-2xl text-slate-900">Profile</h3>
              <p className="text-[10px] text-slate-400 font-black mt-1 uppercase tracking-widest">Optimization Strategy</p>
            </header>
            <div className="grid grid-cols-2 gap-4">
              {styles.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStyle(s.id)}
                  className={`p-6 rounded-[2rem] border text-left transition-all flex flex-col gap-4 group relative overflow-hidden ${
                    style === s.id 
                      ? `border-indigo-500/20 bg-indigo-50/50 shadow-2xl shadow-indigo-500/5` 
                      : 'border-slate-100 bg-slate-50/30 hover:border-indigo-200 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between relative z-10">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 ${
                      style === s.id ? `${s.color} text-white shadow-xl` : 'bg-white text-slate-400 group-hover:text-slate-600 border border-slate-100'
                    }`}>
                      <s.icon size={24} />
                    </div>
                    {style === s.id && (
                      <motion.div layoutId="active-dot" className="w-2.5 h-2.5 bg-indigo-600 rounded-full shadow-[0_0_15px_rgba(79,70,229,0.6)]" />
                    )}
                  </div>
                  <div className="relative z-10">
                    <p className={`text-base font-black tracking-tight ${style === s.id ? 'text-indigo-950' : 'text-slate-700'}`}>{s.label}</p>
                    <p className={`text-[10px] font-bold mt-1 leading-relaxed ${style === s.id ? 'text-indigo-600/80' : 'text-slate-400'}`}>{s.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <button 
            onClick={handleProcess}
            disabled={loading || (!input.trim() && !file)}
            className="w-full glass-button disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-4 py-6 rounded-[2rem]"
          >
            {loading ? <RefreshCw size={28} className="animate-spin" /> : <Sparkles size={28} />}
            <span className="text-lg font-black uppercase tracking-[0.2em]">
              {loading ? 'Processing...' : 'Transform'}
            </span>
          </button>
        </div>

        {/* Right Column: Output */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {!adaptation ? (
              <motion.div 
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                className="h-full min-h-[600px] flex flex-col items-center justify-center text-center p-16 border-2 border-dashed border-slate-200 rounded-[4rem] bg-white/40 backdrop-blur-xl"
              >
                <div className="w-32 h-32 bg-white rounded-[3rem] shadow-2xl shadow-indigo-500/10 flex items-center justify-center mb-10 text-indigo-500 border border-white floating">
                  <Sparkles size={64} />
                </div>
                <h3 className="text-display text-4xl text-slate-900 mb-6">Ready to Transform</h3>
                <p className="text-slate-500 text-lg max-w-sm leading-relaxed font-medium">
                  Upload a document or paste text to see the <span className="text-indigo-600 font-black">NeuroAdapt</span> magic happen.
                </p>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel rounded-[4rem] overflow-hidden flex flex-col h-[calc(100vh-12rem)] min-h-[800px] shadow-2xl shadow-indigo-500/5 border-white/40"
              >
                {/* Tabs */}
                <div className="flex border-b border-slate-100 bg-slate-50/50 p-4 gap-3">
                  {(['text', 'visual', 'quiz'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`flex-1 py-5 text-[10px] font-black uppercase tracking-[0.3em] rounded-3xl transition-all duration-700 flex items-center justify-center gap-3 ${
                        activeTab === tab 
                          ? tab === 'text' ? 'bg-slate-900 text-white shadow-2xl glow-indigo' :
                            tab === 'visual' ? 'bg-purple-600 text-white shadow-2xl glow-purple' :
                            'bg-amber-500 text-white shadow-2xl glow-amber'
                          : 'text-slate-400 hover:text-slate-900 hover:bg-white'
                      }`}
                    >
                      {tab === 'text' && <TypeIcon size={18} />}
                      {tab === 'visual' && <Eye size={18} />}
                      {tab === 'quiz' && <CheckCircle2 size={18} />}
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-16 custom-scrollbar">
                  {activeTab === 'text' && (
                    <div className="space-y-16">
                      <header className="space-y-8">
                        <div className="flex items-center justify-between">
                          <span className="px-6 py-2 bg-indigo-500/10 text-indigo-600 text-[10px] font-black uppercase tracking-[0.3em] rounded-full border border-indigo-500/20">
                            {adaptation.style}
                          </span>
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            {new Date(adaptation.timestamp).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                        <h2 className="text-display text-6xl text-slate-900">{adaptation.title}</h2>
                        <div className="flex flex-wrap gap-3">
                          {adaptation.keyTakeaways.map((t, i) => (
                            <span key={i} className="px-5 py-2 bg-slate-100 text-slate-500 text-[10px] font-black uppercase tracking-widest rounded-2xl border border-slate-200">
                              {t}
                            </span>
                          ))}
                        </div>
                      </header>

                      <div className="space-y-16">
                        <section className="p-12 bg-slate-50/50 rounded-[3.5rem] border border-slate-100 shadow-sm relative overflow-hidden group">
                          <div className="flex items-center justify-between mb-8">
                            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Executive Summary</h3>
                            <button 
                              onClick={handleReadSummary}
                              disabled={loading}
                              className={`flex items-center gap-3 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                isReadingSummary 
                                  ? 'bg-rose-500 text-white shadow-2xl shadow-rose-500/20' 
                                  : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl shadow-indigo-500/10'
                              }`}
                            >
                              {isReadingSummary ? <X size={16} /> : <Volume2 size={16} />}
                              {isReadingSummary ? 'Stop Reading' : 'Audio Guide'}
                            </button>
                          </div>
                          <ul className="space-y-8">
                            {adaptation.summary.map((s, i) => (
                              <li key={i} className="flex gap-8 text-slate-800 font-bold text-xl leading-relaxed group/item">
                                <div className="text-4xl font-display font-black text-indigo-500/20 group-hover/item:text-indigo-500/40 transition-colors shrink-0 pt-1">
                                  {(i + 1).toString().padStart(2, '0')}
                                </div>
                                {s}
                              </li>
                            ))}
                          </ul>
                        </section>

                        <section className={`prose max-w-none ${style === 'dyslexia' ? 'font-dyslexic' : ''}`}>
                          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-8">Adapted Content</h3>
                          <div className="p-12 bg-white rounded-[3.5rem] border border-slate-100 shadow-sm leading-relaxed text-slate-800 text-2xl font-medium">
                            {style === 'adhd' ? (
                              <BionicText text={adaptation.adaptedText} />
                            ) : (
                              <div className="whitespace-pre-wrap">
                                {adaptation.adaptedText}
                              </div>
                            )}
                          </div>
                        </section>
                      </div>
                    </div>
                  )}

                  {activeTab === 'visual' && (
                    <div className="h-full flex flex-col items-center justify-center p-16">
                      {adaptation.imageUrl ? (
                        <motion.div 
                          initial={{ opacity: 0, y: 40 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="relative group w-full max-w-4xl"
                        >
                          <img 
                            src={adaptation.imageUrl} 
                            alt="Visual Concept" 
                            className="w-full rounded-[4rem] shadow-2xl border border-slate-100"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-all rounded-[4rem]" />
                          <button className="absolute top-10 right-10 p-5 bg-white text-slate-900 rounded-[2rem] shadow-2xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110 border border-slate-100">
                            <Download size={32} />
                          </button>
                        </motion.div>
                      ) : (
                        <div className="text-center space-y-10 max-w-md">
                          <div className="w-32 h-32 bg-indigo-50 text-indigo-500 rounded-[3.5rem] flex items-center justify-center mx-auto border border-indigo-100 floating">
                            <Eye size={64} />
                          </div>
                          <div className="space-y-4">
                            <h3 className="text-display text-4xl text-slate-900">Generate Visual Aid</h3>
                            <p className="text-slate-500 font-medium leading-relaxed text-lg">
                              We'll create a custom diagram or illustration based on the core concepts of this content.
                            </p>
                          </div>
                          <button 
                            onClick={handleGenerateVisual}
                            className="w-full py-6 accent-gradient text-white rounded-[2rem] font-black uppercase tracking-widest text-xs hover:scale-[1.02] transition-all shadow-2xl shadow-indigo-500/30"
                          >
                            Generate Image
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'quiz' && (
                    <div className="h-full flex flex-col items-center justify-center p-16">
                      {adaptation.quiz ? (
                        <motion.div 
                          initial={{ opacity: 0, y: 40 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="w-full max-w-4xl"
                        >
                          <QuizComponent quiz={adaptation.quiz} onComplete={(score) => console.log('Quiz score:', score)} />
                        </motion.div>
                      ) : (
                        <div className="text-center space-y-10 max-w-md">
                          <div className="w-32 h-32 bg-amber-50 text-amber-500 rounded-[3.5rem] flex items-center justify-center mx-auto border border-amber-100 floating">
                            <CheckCircle2 size={64} />
                          </div>
                          <div className="space-y-4">
                            <h3 className="text-display text-4xl text-slate-900">Knowledge Check</h3>
                            <p className="text-slate-500 font-medium leading-relaxed text-lg">
                              Generate a personalized quiz to test your understanding of the core concepts.
                            </p>
                          </div>
                          <button 
                            onClick={handleGenerateQuiz}
                            className="w-full py-6 bg-amber-500 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-amber-600 hover:scale-[1.02] transition-all shadow-2xl shadow-amber-500/30"
                          >
                            Generate Quiz
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {!chatOpen && (
        <motion.button
          initial={{ scale: 0, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setChatOpen(true)}
          className="fixed bottom-10 right-10 w-20 h-20 accent-gradient text-white rounded-[2rem] shadow-2xl shadow-indigo-500/40 flex items-center justify-center z-40 border-4 border-white"
        >
          <MessageSquare size={32} />
          {messages.length > 0 && (
            <span className="absolute -top-2 -right-2 w-7 h-7 bg-rose-500 rounded-full border-4 border-white text-[10px] font-black flex items-center justify-center shadow-lg">
              {messages.length}
            </span>
          )}
        </motion.button>
      )}

      {/* History Sidebar */}
      <AnimatePresence>
        {historyOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHistoryOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-40"
            />
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed left-0 top-0 bottom-0 w-full max-w-sm glass-panel z-50 flex flex-col border-r border-slate-200/50 shadow-2xl"
            >
              <header className="p-10 border-b border-slate-100 flex items-center justify-between bg-white/80 backdrop-blur-xl">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-600 border border-indigo-500/20 shadow-inner">
                    <History size={28} />
                  </div>
                  <div>
                    <h2 className="text-display text-2xl text-slate-900">History</h2>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Past Adaptations</p>
                  </div>
                </div>
                <button onClick={() => setHistoryOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-slate-100 rounded-2xl transition-all text-slate-400 hover:text-slate-900">
                  <X size={24} />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar bg-slate-50/30">
                {history.length === 0 && (
                  <div className="text-center py-32 space-y-8">
                    <div className="w-24 h-24 bg-white rounded-[2.5rem] flex items-center justify-center mx-auto text-slate-200 border border-slate-100 shadow-sm">
                      <History size={48} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-lg font-black text-slate-900">No history yet</p>
                      <p className="text-sm font-medium text-slate-400 max-w-[200px] mx-auto">Your transformed content will appear here.</p>
                    </div>
                  </div>
                )}
                {history.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      setAdaptation(h);
                      setHistoryOpen(false);
                      setActiveTab('text');
                    }}
                    className={`w-full p-6 rounded-[2rem] border text-left transition-all group relative overflow-hidden ${
                      adaptation?.id === h.id 
                        ? 'border-indigo-500 bg-white shadow-2xl shadow-indigo-500/10 ring-4 ring-indigo-500/5' 
                        : 'border-slate-100 bg-white/50 hover:border-indigo-200 hover:bg-white hover:shadow-xl hover:shadow-indigo-500/5'
                    }`}
                  >
                    <div className="relative z-10">
                      <p className={`text-lg font-black truncate mb-2 ${adaptation?.id === h.id ? 'text-indigo-600' : 'text-slate-800'}`}>{h.title}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            {new Date(h.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">View →</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              
              {history.length > 0 && (
                <div className="p-8 border-t border-slate-100 bg-white/80 backdrop-blur-xl">
                  <button 
                    onClick={() => setClearHistoryModal(true)}
                    className="w-full py-5 text-[10px] font-black text-rose-500 hover:bg-rose-50 rounded-2xl transition-all flex items-center justify-center gap-3 border border-slate-100 hover:border-rose-200 uppercase tracking-widest"
                  >
                    <Trash2 size={16} />
                    Clear All History
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Chat Bot Sidebar/Overlay */}
      <AnimatePresence>
        {chatOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setChatOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-40"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md glass-panel z-50 flex flex-col border-l border-slate-200/50 shadow-2xl"
            >
              <header className="p-10 border-b border-slate-100 flex items-center justify-between bg-indigo-50/80 backdrop-blur-xl">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 accent-gradient rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-500/20">
                    <Sparkles size={28} />
                  </div>
                  <div>
                    <h2 className="text-display text-2xl text-slate-900">AI Assistant</h2>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600">Contextual Support</p>
                  </div>
                </div>
                <button onClick={() => setChatOpen(false)} className="w-12 h-12 flex items-center justify-center hover:bg-white/50 rounded-2xl transition-all text-slate-400 hover:text-slate-900">
                  <X size={24} />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto p-10 space-y-8 custom-scrollbar bg-slate-50/30">
                {messages.length === 0 && (
                  <div className="text-center py-32 space-y-8">
                    <div className="w-24 h-24 bg-white text-slate-200 rounded-[2.5rem] flex items-center justify-center mx-auto border border-slate-100 shadow-sm">
                      <MessageSquare size={48} />
                    </div>
                    <div className="space-y-3">
                      <p className="text-xl font-black text-slate-900">How can I help?</p>
                      <p className="text-sm font-medium text-slate-400 max-w-[240px] mx-auto leading-relaxed">Ask me to explain concepts, summarize sections, or clarify any part of the content.</p>
                    </div>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[90%] p-6 rounded-[2rem] text-sm font-medium leading-relaxed shadow-sm ${
                      m.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-none shadow-lg shadow-indigo-500/10' 
                        : 'bg-white text-slate-700 rounded-tl-none border border-slate-100'
                    }`}>
                      {m.text}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white p-6 rounded-[2rem] rounded-tl-none border border-slate-100 shadow-sm">
                      <div className="flex gap-2">
                        <div className="w-2.5 h-2.5 bg-indigo-400 rounded-full animate-bounce"></div>
                        <div className="w-2.5 h-2.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                        <div className="w-2.5 h-2.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="p-10 border-t border-slate-100 bg-white/80 backdrop-blur-xl">
                <div className="relative group">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ask a question..."
                    className="w-full py-6 pl-8 pr-16 glass-input text-slate-900 font-medium placeholder:text-slate-400 focus:ring-4 focus:ring-indigo-500/5 transition-all"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!chatInput.trim() || chatLoading}
                    className="absolute right-3 top-3 bottom-3 w-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-all disabled:opacity-50 shadow-xl shadow-indigo-500/20 group-focus-within:scale-105"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="p-16 text-center border-t border-slate-100 bg-white/50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 accent-gradient rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                <Sparkles size={24} />
              </div>
              <div className="text-left">
                <span className="text-display text-2xl text-slate-900 block">NeuroAdapt</span>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Inclusive Intelligence</span>
              </div>
            </div>
            
            <div className="flex flex-wrap justify-center gap-10">
              <div className="space-y-4 text-left">
                <p className="text-[10px] font-black text-slate-900 uppercase tracking-[0.2em]">Product</p>
                <ul className="space-y-2">
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">Features</a></li>
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">Accessibility</a></li>
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">API</a></li>
                </ul>
              </div>
              <div className="space-y-4 text-left">
                <p className="text-[10px] font-black text-slate-900 uppercase tracking-[0.2em]">Company</p>
                <ul className="space-y-2">
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">About</a></li>
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">Blog</a></li>
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">Careers</a></li>
                </ul>
              </div>
              <div className="space-y-4 text-left">
                <p className="text-[10px] font-black text-slate-900 uppercase tracking-[0.2em]">Legal</p>
                <ul className="space-y-2">
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">Privacy</a></li>
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">Terms</a></li>
                  <li><a href="#" className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors">Security</a></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-12 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em]">
              © 2026 NeuroAdapt AI • Competition Edition
            </p>
            <div className="flex gap-8">
              <a href="#" className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
                <Github size={20} />
              </a>
              <a href="#" className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
                <Twitter size={20} />
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Clear History Modal */}
      <AnimatePresence>
        {clearHistoryModal && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setClearHistoryModal(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100]"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md glass-panel z-[101] p-10 space-y-8 shadow-2xl border border-white/20"
            >
              <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-rose-500/10">
                <Trash2 size={40} />
              </div>
              <div className="text-center space-y-3">
                <h3 className="text-display text-2xl text-slate-900">Clear History?</h3>
                <p className="text-sm font-medium text-slate-500 leading-relaxed">
                  This will permanently delete all your saved adaptations and quiz results. This action cannot be undone.
                </p>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setClearHistoryModal(false)}
                  className="flex-1 py-5 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-50 rounded-2xl transition-all border border-slate-100"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    setHistory([]);
                    localStorage.removeItem('neuroadapt_history');
                    setClearHistoryModal(false);
                  }}
                  className="flex-1 py-5 text-[10px] font-black uppercase tracking-widest text-white bg-rose-500 hover:bg-rose-600 rounded-2xl transition-all shadow-xl shadow-rose-500/20"
                >
                  Clear All
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
