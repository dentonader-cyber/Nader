import { Specialty, GameStage } from './types';

export const TOTAL_QUESTIONS = 25;

export const STAGE_THRESHOLDS = {
  STUDENT_END: 10, // Index 10 means Question 11
  PRACTITIONER_END: 14, // Index 14 means Question 15
  MASTER_END: 19, // Index 19 means Question 20
  PHD_END: 24 // Index 24 means Question 25
};

export const SPECIALTIES = [
  Specialty.SURGERY,
  Specialty.ORTHO,
  Specialty.PEDO,
  Specialty.ENDO,
  Specialty.PERIO,
  Specialty.PROSTHO,
  Specialty.OPERATIVE,
  Specialty.ESTHETIC,
  Specialty.ORAL_MED,
  Specialty.PATHOLOGY,
  Specialty.RADIOLOGY,
  Specialty.PUBLIC_HEALTH
];

export const getStageName = (index: number): string => {
  if (index <= STAGE_THRESHOLDS.STUDENT_END) return GameStage.STUDENT;
  if (index <= STAGE_THRESHOLDS.PRACTITIONER_END) return GameStage.PRACTITIONER;
  if (index <= STAGE_THRESHOLDS.MASTER_END) return GameStage.MASTER;
  return GameStage.PHD;
};

export const getTimerDuration = (index: number): number => {
  if (index <= STAGE_THRESHOLDS.STUDENT_END) return 40;
  return 60;
};

export const FALLBACK_QUESTION = {
  id: 1,
  text: "كم عدد الأسنان اللبنية عند الطفل؟\nHow many deciduous teeth does a child have?",
  options: ["10\n10", "20\n20", "32\n32", "28\n28"],
  correctIndex: 1,
  explanation: "عدد الأسنان اللبنية هو 20 سنًا، 10 في كل فك.\nThe number of deciduous teeth is 20, 10 in each arch.",
  reference: "Wheeler's Dental Anatomy",
  difficulty: "Easy"
};