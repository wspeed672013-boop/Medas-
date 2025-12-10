
export interface DiseaseInfo {
  name: string;
  description: string;
  symptoms: string[];
  medicines: string[];
  preventions: string[];
}

export interface DiseaseListProps {
  diseases: string[];
  onSelect: (disease: string) => void;
}

export interface DetailViewProps {
  disease: string;
  data: DiseaseInfo | null;
  isLoading: boolean;
  onBack: () => void;
  error: string | null;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
