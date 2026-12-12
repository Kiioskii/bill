import * as FaIconsModule from "react-icons/fa";
import type { IconType } from "react-icons";

// Ikony kategorii/quizów są zapisywane w bazie jako nazwa (np. "FaBook"),
// więc potrzebujemy mapy indeksowanej stringiem.
export const FaIcons = FaIconsModule as unknown as Record<string, IconType>;
