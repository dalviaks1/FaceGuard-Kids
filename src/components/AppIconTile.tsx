import {
  Calculator,
  Camera,
  Clapperboard,
  Gamepad2,
  Ghost,
  Globe,
  GraduationCap,
  Headphones,
  MessageCircle,
  Music2,
  Pickaxe,
  Play,
} from 'lucide-react';
import { AppRule } from '../types';

interface AppIconTileProps {
  iconKey: AppRule['iconKey'];
  brandColor: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AppIconTileProps['size']>, { box: string; icon: string }> = {
  sm: { box: 'w-9 h-9 rounded-[10px]', icon: 'w-[18px] h-[18px]' },
  md: { box: 'w-11 h-11 rounded-[12px]', icon: 'w-5 h-5' },
  lg: { box: 'w-14 h-14 rounded-[15px]', icon: 'w-7 h-7' },
  xl: { box: 'w-16 h-16 rounded-[18px]', icon: 'w-8 h-8' },
};

export function AppIconTile({ iconKey, brandColor, size = 'md', className = '' }: AppIconTileProps) {
  const { box, icon } = SIZE_CLASSES[size];

  const renderGlyph = () => {
    switch (iconKey) {
      case 'youtube':
        return <Play className={`${icon} fill-white text-white translate-x-[1px]`} strokeWidth={2} />;
      case 'tiktok':
        return <Music2 className={`${icon} text-white`} strokeWidth={2.2} />;
      case 'roblox':
        return <Gamepad2 className={`${icon} text-white`} strokeWidth={2} />;
      case 'instagram':
        return <Camera className={`${icon} text-white`} strokeWidth={2} />;
      case 'chrome':
        return <Globe className={`${icon} text-white`} strokeWidth={2} />;
      case 'minecraft':
        return <Pickaxe className={`${icon} text-white`} strokeWidth={2} />;
      case 'netflix':
        return <Clapperboard className={`${icon} text-white`} strokeWidth={2} />;
      case 'discord':
        return <Headphones className={`${icon} text-white`} strokeWidth={2} />;
      case 'snapchat':
        return <Ghost className={`${icon} text-white`} strokeWidth={2} />;
      case 'messages':
        return <MessageCircle className={`${icon} text-white fill-white/15`} strokeWidth={2} />;
      case 'khan':
        return <GraduationCap className={`${icon} text-white`} strokeWidth={2} />;
      case 'calculator':
        return <Calculator className={`${icon} text-white`} strokeWidth={2} />;
    }
  };

  return (
    <div
      style={{ backgroundColor: brandColor }}
      className={`${box} shrink-0 flex items-center justify-center shadow-sm shadow-slate-900/10 ${className}`}
      aria-hidden="true"
    >
      {renderGlyph()}
    </div>
  );
}
