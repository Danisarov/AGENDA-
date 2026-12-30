import React from 'react';
import {
  BookOpen,
  Briefcase,
  Coffee,
  Compass,
  Crown,
  Feather,
  Heart,
  Leaf,
  Music,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';

export const NOTEBOOK_ICONS: { id: string; label: string }[] = [
  { id: 'book', label: 'Libro' },
  { id: 'briefcase', label: 'Trabajo' },
  { id: 'heart', label: 'Personal' },
  { id: 'star', label: 'Favorito' },
  { id: 'sparkles', label: 'Ideas' },
  { id: 'target', label: 'Metas' },
  { id: 'feather', label: 'Diario' },
  { id: 'coffee', label: 'Rutina' },
  { id: 'leaf', label: 'Bienestar' },
  { id: 'compass', label: 'Viajes' },
  { id: 'music', label: 'Creativo' },
  { id: 'crown', label: 'Proyectos' },
];

export const NotebookIcon: React.FC<{
  iconId?: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ iconId, className = 'w-4 h-4', style }) => {
  switch (iconId) {
    case 'briefcase':
      return <Briefcase className={className} style={style} />;
    case 'heart':
      return <Heart className={className} style={style} />;
    case 'star':
      return <Star className={className} style={style} />;
    case 'sparkles':
      return <Sparkles className={className} style={style} />;
    case 'target':
      return <Target className={className} style={style} />;
    case 'feather':
      return <Feather className={className} style={style} />;
    case 'coffee':
      return <Coffee className={className} style={style} />;
    case 'leaf':
      return <Leaf className={className} style={style} />;
    case 'compass':
      return <Compass className={className} style={style} />;
    case 'music':
      return <Music className={className} style={style} />;
    case 'crown':
      return <Crown className={className} style={style} />;
    default:
      return <BookOpen className={className} style={style} />;
  }
};
