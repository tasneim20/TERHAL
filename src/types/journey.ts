export type Layer = "food" | "nature" | "history" | "activity";

export interface Spot {
  id: string;
  name: string;
  area: string;
  time: string;
  duration: string;
  description: string;
  reason: string;
  x: number;
  y: number;
}
