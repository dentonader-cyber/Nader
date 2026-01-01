export enum GameStage {
  STUDENT = 'طالب طب الأسنان',
  PRACTITIONER = 'مزاولة المهنة',
  MASTER = 'الماجستير',
  PHD = 'الدكتوراة'
}

export enum Specialty {
  SURGERY = 'جراحة الفم والوجه والفكين',
  ORTHO = 'تقويم الأسنان',
  PEDO = 'طب أسنان الأطفال',
  ENDO = 'علاج الجذور',
  PERIO = 'علاج اللثة',
  PROSTHO = 'التركيبات السنية',
  OPERATIVE = 'علاج الأسنان التحفظي',
  ESTHETIC = 'الاستعاضة السنية التجميلية',
  ORAL_MED = 'تشخيص أمراض الفم',
  PATHOLOGY = 'أمراض الفم والوجه والفكين',
  RADIOLOGY = 'الأشعة الفموية والوجهية',
  PUBLIC_HEALTH = 'الصحة العامة لطب الأسنان'
}

export interface Question {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  reference: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
}

export interface Player {
  name: string;
  score: number; // Basically the highest question index reached
  date: string;
  specialty?: Specialty;
  title: string;
}

export interface GameState {
  status: 'START' | 'PLAYING' | 'SPECIALTY_SELECT' | 'GAME_OVER' | 'VICTORY';
  currentQuestionIndex: number; // 0 to 24
  questions: Question[]; // We might load these dynamically
  score: number;
  playerName: string;
  selectedSpecialty: Specialty | null;
  loading: boolean;
  error: string | null;
}