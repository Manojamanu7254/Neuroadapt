import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface AppState {
  view: 'converter' | 'chat' | 'library';
  isDyslexicFont: boolean;
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
  theme: 'light' | 'dark' | 'sepia' | 'ocean';
}
