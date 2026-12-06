import type { AircraftCabinCutawayProps, UnitSystem } from './AircraftCabinCutaway';
import { PASSENGER_ART } from '@/lib/flagship-passenger-art';
import cabinSpecs from '@/lib/flagship-cabin-specs.json';

// These constants also set the offline Blender camera and model registration.
const { width: PLATE_WIDTH, height: PLATE_HEIGHT, floorY: FLOOR_Y, unitsPerInch: UNITS_PER_INCH,
  seatOffsetFraction, illustrativeCushionTopIn } = cabinSpecs.plate;
const VIEW_WIDTH = 1560;
const VIEW_START_X = -30;
const VIEW_START_Y = 170;
const CENTER_X = PLATE_WIDTH / 2;
export const FLAGSHIP_CABINS = new Set([...Object.keys(cabinSpecs.models), ...Object.keys(cabinSpecs.illustrativeModels)]);

function label(inches: number, unit: UnitSystem): string {
  if (unit === 'metric') return `${Math.round(inches * 2.54)} cm`;
  const feet = Math.floor(inches / 12);
  const remainder = inches % 12;
  return remainder ? `${feet} ft ${remainder} in` : `${feet} ft`;
}

export default function FlagshipCabinPlate({
  aircraft, passengerHeightIn, gender, position, unit,
}: AircraftCabinCutawayProps) {
  const { id, fullName, cabinHeightIn, cabinWidthIn } = aircraft;
  const standing = position === 'standing';
  const top = FLOOR_Y - cabinHeightIn * UNITS_PER_INCH;
  const left = CENTER_X - cabinWidthIn * UNITS_PER_INCH / 2;
  const right = PLATE_WIDTH - left;
  const bracketX = Math.max(115, left - 38);
  const art = PASSENGER_ART[gender][position];
  // Piper publishes the cabin envelope. Its seated illustration is composed
  // against the seat artwork independently of the visitor's standing height.
  const illustrativePose = id === 'piper-m600' && !standing;
  const passengerHeight = illustrativePose
    ? (FLOOR_Y - top) * 0.80
    : passengerHeightIn * UNITS_PER_INCH * art.heightRatio;
  const passengerWidth = passengerHeight * art.width / art.height;
  // The seated pose is registered at the illustrated cushion. Its projection
  // and fit cannot establish seated headroom in an actual aircraft.
  const passengerBaseY = standing ? FLOOR_Y : FLOOR_Y - illustrativeCushionTopIn * UNITS_PER_INCH + passengerHeight * art.hipFromFeet;
  const passengerTop = passengerBaseY - passengerHeight;

  const outside = standing && passengerHeightIn > cabinHeightIn;
  const passengerX = outside ? right + 34 + passengerWidth / 2
    : standing ? CENTER_X : CENTER_X + cabinWidthIn * UNITS_PER_INCH * seatOffsetFraction;
  return (
    <svg
      viewBox={`${VIEW_START_X} ${VIEW_START_Y} ${VIEW_WIDTH} ${PLATE_HEIGHT - VIEW_START_Y}`}
      width="100%"
      role="img"
      className="mx-auto block"
      aria-label={`${fullName} cabin cross-section, ${label(cabinWidthIn, unit)} wide and ${label(cabinHeightIn, unit)} high. ${gender} passenger, ${position}${outside ? ' beside the cabin' : ''}${illustrativePose ? ', illustrative pose' : ', ' + label(passengerHeightIn, unit) + ' tall'}.`}
      data-cabin-plate={id}
    >
      <desc>Illustrative cabin rendering with generated passenger artwork.</desc>
      <image href={`/showroom/cabin/${id}.webp`} width={PLATE_WIDTH} height={PLATE_HEIGHT} />
      <svg
        x={passengerX - passengerWidth / 2}
        y={passengerTop}
        width={passengerWidth}
        height={passengerHeight}
        viewBox={`${art.x} ${art.y} ${art.width} ${art.height}`}
        overflow="hidden"
        data-cabin-passenger={`${gender}-${position}`}
        data-placement={outside ? 'outside' : 'inside'}
      >
        <image href="/showroom/cabin/passengers.webp" width={art.sheetWidth} height={art.sheetHeight} />
      </svg>
      <g fill="none" stroke="#d3b788" strokeWidth="2.4">
        <path d={`M${bracketX - 11},${top}h22 m-11,0 V${FLOOR_Y} m-11,0h22`} />
        <path d={`M${left},1030v20 m0,-10 H${right} m0,-10v20`} />
        {outside && <path d={`M${passengerX - passengerWidth*.46},${FLOOR_Y}h${passengerWidth*.92}`} opacity=".65" />}
      </g>
      <g fill="#f5dfb7" fontSize="34" fontFamily="system-ui, sans-serif" fontWeight="500">
        <text x={bracketX - 17} y={(top + FLOOR_Y) / 2} textAnchor="end" dominantBaseline="middle">
          {label(cabinHeightIn, unit)}
        </text>
        <text x={CENTER_X} y="1091" textAnchor="middle">
          {label(cabinWidthIn, unit)}
        </text>
      </g>
    </svg>
  );
}
