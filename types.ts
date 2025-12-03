export interface Character {
  id: string;
  name: string;
  imageUrl: string; // Base64 or URL
  description?: string;
}

export enum GameView {
  MENU = 'MENU',
  LOGIC = 'LOGIC',
  MEMORY = 'MEMORY',
  CHAR_CREATOR = 'CHAR_CREATOR',
  CHAR_LIST = 'CHAR_LIST',
  JUMPING = 'JUMPING',
  SIMON = 'SIMON',
}

export interface LogicQuestion {
  symbols: string[]; // [Giraffe, Elephant, Tiger]
  values: number[]; // [4, 8, 5]
  clues: { sequence: string[]; numbers: number[] }[];
  questionSequence: string[];
  options: string[]; // ["8 4 5", "4 8 5", etc]
  correctAnswer: string;
}

export interface MemoryCard {
  id: string;
  content: string; // Emoji or Image URL
  isImage: boolean;
  isFlipped: boolean;
  isMatched: boolean;
}