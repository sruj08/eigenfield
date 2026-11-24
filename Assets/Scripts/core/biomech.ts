// Synced from libs/eigenfield-core - do not edit directly
// M-03.1: static shoulder torque from de Leva (1996) segment parameters, %MVC against
// T_max = F_max(elbow) * upper-arm length (Consumed Endurance, Hincapie-Ramos 2014), and Rohmert endurance.
// Model estimates for a 50th-percentile adult; they never measure the user.

const G = 9.81;

interface Segment {
  massFraction: number;
  comFraction: number;
  lengthM: number;
}

interface BodyModel {
  bodyKg: number;
  upperArm: Segment;
  forearm: Segment;
  hand: Segment;
  fMaxElbowN: number;
}

const DE_LEVA: { male: BodyModel; female: BodyModel } = {
  male: {
    bodyKg: 73.0,
    upperArm: { massFraction: 0.0271, comFraction: 0.5772, lengthM: 0.2817 },
    forearm: { massFraction: 0.0162, comFraction: 0.4574, lengthM: 0.2689 },
    hand: { massFraction: 0.0061, comFraction: 0.79, lengthM: 0.0862 },
    fMaxElbowN: 101.6,
  },
  female: {
    bodyKg: 61.9,
    upperArm: { massFraction: 0.0255, comFraction: 0.5754, lengthM: 0.2751 },
    forearm: { massFraction: 0.0138, comFraction: 0.4559, lengthM: 0.2643 },
    hand: { massFraction: 0.0056, comFraction: 0.7474, lengthM: 0.078 },
    fMaxElbowN: 87.2,
  },
};

/** Gravity torque about the shoulder (N m). Shoulder flexion 0 = upper arm vertical; elbow flexion adds to it. */
export function shoulderTorqueNm(sex: "male" | "female", shoulderFlexDeg: number, elbowFlexDeg: number): number {
  const s = DE_LEVA[sex];
  const a = (shoulderFlexDeg * Math.PI) / 180;
  const b = ((shoulderFlexDeg + elbowFlexDeg) * Math.PI) / 180;
  const ua = s.upperArm;
  const fa = s.forearm;
  const ha = s.hand;
  const xUa = ua.comFraction * ua.lengthM * Math.sin(a);
  const xElbow = ua.lengthM * Math.sin(a);
  const xFa = xElbow + fa.comFraction * fa.lengthM * Math.sin(b);
  const xHa = xElbow + (fa.lengthM + ha.comFraction * ha.lengthM) * Math.sin(b);
  return G * s.bodyKg * (ua.massFraction * xUa + fa.massFraction * xFa + ha.massFraction * xHa);
}

export function percentMvc(sex: "male" | "female", torqueNm: number): number {
  const s = DE_LEVA[sex];
  return (100 * torqueNm) / (s.fMaxElbowN * s.upperArm.lengthM);
}

/** Rohmert endurance ET(s) = 1236.5 / (%MVC - 15)^0.618 - 72.5; null (unbounded) at or below 15% MVC. */
export function rohmertEnduranceS(pctMvc: number): number | null {
  if (pctMvc <= 15) return null;
  return 1236.5 / Math.pow(pctMvc - 15, 0.618) - 72.5;
}
