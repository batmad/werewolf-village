/**
 * Each room consumes one create request plus (playersPerRoom - 1) join requests.
 * Keep load harness admission aligned with the server's per-IP room-attempt limit.
 */
export function roomAdmissionAttempts(roomsCount,playersPerRoom){
  if(!Number.isInteger(roomsCount)||roomsCount<1||!Number.isInteger(playersPerRoom)||playersPerRoom<2){
    throw new Error('Invalid room load dimensions');
  }
  return roomsCount*playersPerRoom;
}

export function assertRoomLoadWithinLimit(roomsCount,playersPerRoom,limit=40){
  const attempts=roomAdmissionAttempts(roomsCount,playersPerRoom);
  if(!Number.isInteger(limit)||limit<1)throw new Error('Invalid room-attempt limit');
  if(attempts>limit){
    throw new Error(`Load requests ${attempts} room admissions; limit is ${limit}. Lower --rooms or --players.`);
  }
  return attempts;
}
