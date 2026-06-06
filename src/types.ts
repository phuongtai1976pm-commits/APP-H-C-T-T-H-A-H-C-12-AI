/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Question {
  id: number;
  content: string;
  options: string[];
  correct: number;
  explanation: string;
  topic: string;
  level: string;
}

export interface StudentInfo {
  name: string;
  className: string;
  target: string;
}

export interface ExamConfig {
  topic: string;
  level: string;
  count: number;
}

export interface ExamState {
  isActive: boolean;
  questions: Question[];
  currentIndex: number;
  answers: Record<number, number>;
  score: number;
  correctCount: number;
  wrongCount: number;
  startTime: number | null;
  isFinished: boolean;
  showFeedback: boolean;
}

export interface AiGenConfig {
  topics: string[];
  level: string;
  count: number;
  type: string;
}

export interface Diagnosis {
  strengths: string;
  weaknesses: string;
  learningPath: string[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  time: string;
}
