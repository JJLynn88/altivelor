// Standalone cabin clearance engine. All dimensions in inches.
// Envelope is illustrative, not an OEM cross-section or safety certification.
export function cabinClearance({height,width}, passengerHeight, lateralOffset=0) {
  for (const [key,value] of Object.entries({height,width,passengerHeight,lateralOffset})) {
    if (!Number.isFinite(value)) throw new TypeError(key+' must be finite');
  }
  if(height<=0 || width<=0 || passengerHeight<=0) throw new RangeError('Positive dimensions required');
  if(Math.abs(lateralOffset)>width/2) throw new RangeError('Outside cabin envelope');
  const localHeight=height*Math.sqrt(Math.max(0,1-(2*lateralOffset/width)**2));
  return {localHeight, clearance:localHeight-passengerHeight, upright:localHeight>=passengerHeight, illustrative:true};
}
export function compareCabins(cabins, passengerHeight) {
  return cabins.map(cabin=>({...cabin,...cabinClearance(cabin,passengerHeight)}));
}
