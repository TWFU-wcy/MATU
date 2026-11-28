export interface DomainQuestionEn {
  conceptTag: string;
  prompt: string;
  options: readonly [string, string, string, string];
  correctOptionIndex: 0 | 1 | 2 | 3;
  sampleBeginnerAnswer: string;
  sampleProficientAnswer: string;
}

export interface DomainEn {
  title: string;
  tagline: string;
  scenario: string;
  sandboxLabel: string;
  questions: Record<string, DomainQuestionEn>;
}
