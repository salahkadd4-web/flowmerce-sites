import { BadgeCheck, LayoutGrid, Menu, CircleHelp, ClipboardList, Columns2, Image as ImageIcon, PanelBottom, PanelTop, Ruler, ShoppingBag, Square, Star, Timer, Type, type LucideIcon } from "lucide-react";
import { isBlockType, type BlockType } from "@/blocks/schemas";

export const BLOCK_ICONS: Record<BlockType, LucideIcon> = {
  Hero: PanelTop,
  Product: ShoppingBag,
  Text: Type,
  OrderForm: ClipboardList,
  Image: ImageIcon,
  Footer: PanelBottom,
  Features: BadgeCheck,
  Reviews: Star,
  Faq: CircleHelp,
  Countdown: Timer,
  SizeGuide: Ruler,
  Header: Menu,
  Catalogue: LayoutGrid,
  ImageText: Columns2,
};

export function blockIcon(type: string): LucideIcon {
  return isBlockType(type) ? BLOCK_ICONS[type] : Square;
}
