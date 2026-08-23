import { DisplayProperty } from './types';

interface StateForOverride {
  activeLocation: { city: string; locality: string };
  activeProperty: { propertyName: string; developer: string } | null;
  currentRequirement: { budgetMax: number; bedrooms: number };
  brokerInfo: { phone: string };
  appointment: { status: string };
  lead: { status: string };
  lastUserIntent: string;
  pendingAction: string | null;
  shownProperties: DisplayProperty[];
  isCorrection?: boolean;
}

export function buildStateOverrideMessage(state: StateForOverride): string {
  const lines: string[] = [];

  lines.push('[SYSTEM STATE SYNC]');
  lines.push('This message is internal context. Do NOT read it aloud. Do NOT reference it directly.');
  lines.push('');

  if (state.activeLocation.city) {
    lines.push(`Active city: ${state.activeLocation.city}`);
    
    if (state.isCorrection) {
      lines.push(`CORRECTION DETECTED: User just corrected the city to "${state.activeLocation.city}".`);
      lines.push('RULE: Acknowledge the correction briefly ("Oh sorry, Pune rakhte hain") then continue with the corrected city.');
    } else {
      lines.push(`RULE: All property searches MUST use city = "${state.activeLocation.city}" unless the user explicitly names a different city right now.`);
    }
  }

  if (state.activeLocation.locality) {
    lines.push(`Active locality: ${state.activeLocation.locality}`);
  }

  if (state.activeProperty) {
    lines.push(`Currently selected property: ${state.activeProperty.propertyName} by ${state.activeProperty.developer}`);
    lines.push('RULE: If user says "this property", "yeh wala", "isko book karo" — refer to this property.');
  }

  if (state.currentRequirement.bedrooms) {
    lines.push(`User wants: ${state.currentRequirement.bedrooms} BHK`);
  }

  if (state.currentRequirement.budgetMax) {
    const cr = (state.currentRequirement.budgetMax / 10000000).toFixed(1);
    lines.push(`Budget: up to ${cr} crore`);
  }

  if (state.brokerInfo.phone) {
    lines.push(`Broker phone collected: ${state.brokerInfo.phone}`);
  }

  if (state.appointment.status !== 'NONE') {
    lines.push(`Appointment status: ${state.appointment.status}`);
  }

  if (state.pendingAction) {
    lines.push(`Pending action: ${state.pendingAction}`);
    if (state.pendingAction === 'WAITING_FOR_BROKER_PHONE') {
      lines.push('RULE: The user is about to provide a broker phone number. Do NOT call search_properties. Do NOT discuss other properties. Wait for the number.');
    }
  }

  if (state.lastUserIntent) {
    lines.push(`Last detected intent: ${state.lastUserIntent}`);
  }

  if (state.shownProperties.length > 0) {
    lines.push('Properties currently shown to user:');
    state.shownProperties.forEach((p, i) => {
      lines.push(`  ${i + 1}. ${p.title} — ${p.priceLabel} — ${p.locality || p.city}`);
    });
    lines.push('RULE: "pehla wala", "first one" = property 1. "doosra" = property 2. Resolve all references against this list.');
  }

  lines.push('');
  lines.push('Respond to the user naturally in Hinglish. Do not mention this system sync.');

  return lines.join('\n');
}
