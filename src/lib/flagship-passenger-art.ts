/** Registration data for each independently posed passenger in the illustration sheet. */
interface PassengerArt {
  x: number;
  y: number;
  width: number;
  height: number;
  sheetWidth: number;
  sheetHeight: number;
  heightRatio: number;
  hipFromFeet: number;
}

const SHEET = { sheetWidth: 1199, sheetHeight: 1312 };

export const PASSENGER_ART: Record<'female' | 'male', Record<'seated' | 'standing', PassengerArt>> = {
  male: {
    standing: { ...SHEET, x: 199, y: 14, width: 204, height: 656, heightRatio: 1, hipFromFeet: 0 },
    seated: { ...SHEET, x: 193, y: 709, width: 235, height: 593, heightRatio: .74, hipFromFeet: .36 },
  },
  female: {
    standing: { ...SHEET, x: 777, y: 32, width: 191, height: 639, heightRatio: 1, hipFromFeet: 0 },
    seated: { ...SHEET, x: 773, y: 740, width: 195, height: 562, heightRatio: .74, hipFromFeet: .36 },
  },
};
