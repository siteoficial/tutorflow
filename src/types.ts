export type ActionType = 'click' | 'input' | 'select' | 'hover' | 'scroll' | 'observe' | 'date';

export interface Hotspot {
  x: number;      // 0 to 100 (% from left)
  y: number;      // 0 to 100 (% from top)
  width: number;  // 0 to 100 (% of container width)
  height: number; // 0 to 100 (% of container height)
}

export type StepType = 'screen' | 'info' | 'warning';

export interface TutorialStep {
  id: string;
  image: string; // base64 or URL
  title: string;
  description: string;
  hotspot: Hotspot;
  actionType: ActionType;
  stepType?: StepType;
  targetInputText?: string;
  selectOptions?: string[];
  targetSelectValue?: string;
  targetDateValue?: string;
  cardImageUrl?: string;
  notes?: string;
}

export interface Tutorial {
  id: string;
  title: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  coverImage?: string;
  steps: TutorialStep[];
}

export type AppView = 'list' | 'upload' | 'extracting' | 'editor' | 'player';
