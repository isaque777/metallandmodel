export interface Country {
  id: number; // Long in Java becomes number in TypeScript
  title: string;
  titleEn?: string | null;
  titlePt?: string | null;
  code2Digits: string;
  code3Digits: string;
  flagIcon?: string | null;
  /** International dialing code with the plus sign, e.g. `+1`, `+55`. */
  phoneCode?: string | null;
  capital: string;
  date: Date; // Initialized in the service/component
  dateUpdate?: Date | null; // Optional field
}
