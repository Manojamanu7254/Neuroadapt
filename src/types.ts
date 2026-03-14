export type LearningStyle = 'adhd' | 'dyslexia' | 'autism' | 'visual' | 'auditory' | 'general';

export interface Quiz {
  questions: {
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
  }[];
}

export interface ContentAdaptation {
  id: string;
  title: string;
  originalText: string;
  adaptedText: string;
  summary: string[];
  keyTakeaways: string[];
  visualPrompt: string;
  style: LearningStyle;
  timestamp: number;
  imageUrl?: string;
  audioUrl?: string;
  quiz?: Quiz;
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
