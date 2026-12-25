import {
  Banknote,
  Bolt,
  Briefcase,
  Car,
  Coins,
  CreditCard,
  Film,
  Gift,
  Heart,
  Home,
  Landmark,
  MoreHorizontal,
  PiggyBank,
  ShoppingBag,
  Sparkles,
  Utensils,
  Wallet as WalletIcon,
} from 'lucide-react';
import type { Category, WalletKind } from '../types';

export function CategoryIcon({
  icon,
  className = 'h-4 w-4',
}: {
  icon: Category['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'utensils':
      return <Utensils className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'card':
      return <CreditCard className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'bolt':
      return <Bolt className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'coins':
      return <Coins className={className} />;
    default:
      return <MoreHorizontal className={className} />;
  }
}

export function WalletIconView({
  kind,
  className = 'h-4 w-4',
}: {
  kind: WalletKind;
  className?: string;
}) {
  switch (kind) {
    case 'cash':
      return <Banknote className={className} />;
    case 'savings':
      return <PiggyBank className={className} />;
    case 'ewallet':
      return <WalletIcon className={className} />;
    default:
      return <Landmark className={className} />;
  }
}
