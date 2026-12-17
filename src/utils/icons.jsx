import { createElement } from 'react';
import {
  Building,
  Building2,
  DoorOpen,
  Droplets,
  Hammer,
  House,
  Layers,
  PaintRoller,
  Trees,
  Triangle,
  Zap,
} from 'lucide-react';

const categoryIcons = { House, Layers, Triangle, Building2, PaintRoller, Zap, Droplets, DoorOpen, Building, Trees };

/** Иконка категории по имени из БД (поле icon); остальные props передаются в Lucide. */
export function CategoryIcon({ name, ...props }) {
  return createElement(categoryIcons[name] ?? Hammer, props);
}
