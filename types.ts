
export enum TaskType {
  LIKE = 'Like',
  FOLLOW = 'Follow',
  VIEW = 'View',
}

export interface Task {
  id: string;
  creatorId: string;
  creatorEmail: string;
  link: string;
  type: TaskType;
  coinsPerInteraction: number;
  target: number;
  completedCount: number;
  status: 'active' | 'completed' | 'blocked';
  createdAt: Date;
}

export interface User {
  id: string;
  email: string;
  role: 'user' | 'admin';
  coins: number;
  isBlocked: boolean;
  createdAt: Date;
}

export interface AILinkAnalysis {
  platform: 'YouTube' | 'TikTok' | 'Instagram' | 'Facebook' | 'Unknown';
  suggestedTaskType: TaskType;
  suggestedReward: number;
  analysis: string;
  isValid: boolean;
}
