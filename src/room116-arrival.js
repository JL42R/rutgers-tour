// A D3 arrival target, expressed in the verified room basis rather than world +X.
import {
  createRoom116Boundary, room116Coordinates, isRoom116PositionAllowed, resolveRoom116Movement,
} from './room116-boundary.js';
import { resolveMovement } from './collision.js';

// Room-side of the exit trigger 0.10 m in front of the interior sign (local
// forward ~0.755) and its stop line (~0.815), so walking straight back out
// always crosses the trigger.
export const ARRIVAL_FORWARD = 0.90;

export function room116ArrivalPosition(position, zone) {
  if (zone?.id !== 'project-studio') return null;
  const boundary = createRoom116Boundary(zone);
  if (!isRoom116PositionAllowed(position, boundary)) return null;
  const local = room116Coordinates(position, boundary);
  const advance = Math.max(0, ARRIVAL_FORWARD - local.forward);
  const next = {
    x: position.x + advance * boundary.forward.x,
    z: position.z + advance * boundary.forward.z,
  };
  // Keep a straight backward route through the original world-Z aperture.
  // Preserve local lateral position except for the smallest necessary shift at an edge.
  const returnZ = Math.max(boundary.portalMinZ, Math.min(boundary.portalMaxZ, next.z));
  const lateralShift = (returnZ - next.z) / boundary.left.z;
  next.x += lateralShift * boundary.left.x;
  next.z = returnZ;

  // Validate both destination and swept route with the actual approved collision solver.
  if (!isRoom116PositionAllowed(next, boundary)) return null;
  const reached = resolveRoom116Movement(position, {
    x: next.x - position.x, z: next.z - position.z,
  }, boundary);
  if (Math.hypot(reached.x - next.x, reached.z - next.z) > 1e-8) return null;
  return next;
}

// D3 exit target in the hallway. The room-side trigger lies inside the shared
// wall, so place the player just hallway-side of the hallway's own D3 trigger.
// Only X changes; Z, height and facing are kept, and walking back in still works.
export const HALLWAY_ARRIVAL_CLEARANCE = 0.05;

export function hallwayArrivalFromRoom116(position, zone) {
  if (zone?.id !== 'hallway') return null;
  const entry = zone.transitions?.find(door => door.id === 'project-studio-door'
    && door.target === 'project-studio' && door.axis === 'x' && door.direction === 'positive');
  if (!entry || position.z < entry.range[0] || position.z > entry.range[1]) return null;
  const next = { x: Math.min(position.x, entry.plane - HALLWAY_ARRIVAL_CLEARANCE), z: position.z };
  // Reject the target if it would put the player inside a hallway wall box.
  const reached = resolveMovement(position, { x: next.x - position.x, z: 0 }, zone.collision ?? []);
  return reached.x === next.x && reached.z === next.z ? next : null;
}
