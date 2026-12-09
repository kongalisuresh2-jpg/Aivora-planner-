import { jsPDF } from 'jspdf';
import type { OrchestrationSession } from '../types/aivora';

function formatInrPlain(amount: number): string {
  return `INR ${Math.round(amount).toLocaleString('en-IN')}`;
}

export function exportSessionToPdf(session: OrchestrationSession): void {
  const {
    input,
    masterOutput,
    budgetPlan,
    schedule,
    foodPlan,
    venuePlan,
    tasks,
    risks,
    validationReport,
  } = session;

  if (!masterOutput || !budgetPlan || !foodPlan || !venuePlan || !validationReport) return;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(14);
    y += 4;
    doc.setDrawColor(213, 180, 119);
    doc.setLineWidth(0.4);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(title, margin, y);
    y += 6;
  };

  const addParagraph = (
    text: string,
    fontSize = 9.2,
    color: [number, number, number] = [60, 60, 60]
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(5.2);
      doc.text(line, margin, y);
      y += 4.6;
    }
  };

  // Header Banner
  doc.setFillColor(18, 18, 18);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(213, 180, 119);
  doc.text('AIVORA', margin, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(244, 240, 232);
  doc.text('Intelligence Behind Every Event  |  Multi-Agent Validated Plan', margin, 21);
  doc.setFontSize(8);
  doc.setTextColor(170, 165, 155);
  doc.text(
    `Generated ${new Date().toLocaleDateString('en-IN')}  ·  Note: All prices are AI planning estimates`,
    margin,
    28
  );

  y = 44;

  // A. Event Overview
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(18, 18, 18);
  doc.text(input.eventName, margin, y);
  y += 7;

  addParagraph(
    `Category: ${input.category}   |   Role: ${input.userRole}   |   Date: ${input.date}   |   Location: ${input.location}`,
    9.2,
    [80, 80, 80]
  );
  addParagraph(
    `Guests: ${input.attendees.toLocaleString('en-IN')}   |   Target Budget: ${formatInrPlain(input.budget)}   |   Food: ${input.dietaryPreference}`,
    9.2,
    [80, 80, 80]
  );
  y += 2;
  addParagraph(masterOutput.executiveSummary, 9.4, [35, 35, 35]);

  if (masterOutput.roleGuidance) {
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(25, 25, 25);
    doc.text(`Role Focus (${input.userRole}):`, margin, y);
    y += 4.8;
    addParagraph(masterOutput.roleGuidance.roleFocusSummary, 9, [70, 70, 70]);
    for (const item of masterOutput.roleGuidance.keyResponsibilities) {
      addParagraph(`- ${item}`, 8.8, [70, 70, 70]);
    }
  }

  // B. Budget Breakdown
  addSectionTitle('B. BUDGET BREAKDOWN (DETERMINISTIC ENGINE)');
  for (const row of budgetPlan.categories) {
    ensureSpace(11);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.3);
    doc.setTextColor(25, 25, 25);
    doc.text(
      `${row.category}${row.isEmergencyReserve ? ' [Emergency Reserve]' : ''}: Est. ${formatInrPlain(row.estimatedCost)} | Confirmed ${formatInrPlain(row.confirmedCost)} (${row.percentage}%)`,
      margin,
      y
    );
    y += 4.5;
    if (row.notes) {
      addParagraph(row.notes, 8.5, [95, 95, 95]);
    }
  }
  ensureSpace(14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.4);
  doc.setTextColor(18, 18, 18);
  doc.text(
    `Total Estimated: ${formatInrPlain(budgetPlan.totalEstimated)}   |   Confirmed: ${formatInrPlain(budgetPlan.totalConfirmed)}   |   Emergency Reserve: ${formatInrPlain(budgetPlan.emergencyReserveAmount)}`,
    margin,
    y
  );
  y += 5;
  addParagraph(`Budget Advisory: ${budgetPlan.budgetAdvisory}`, 8.8, [75, 75, 75]);

  // C. Event Timeline
  addSectionTitle('C. EVENT TIMELINE');
  for (const item of schedule) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.3);
    doc.setTextColor(25, 25, 25);
    doc.text(
      `[${item.completed ? 'DONE' : 'OPEN'}] ${item.startTime} - ${item.endTime} (${item.duration}) [${item.phase}] — ${item.activity}`,
      margin,
      y
    );
    y += 4.5;
    addParagraph(`Team: ${item.assignedTo} | ${item.description}`, 8.7, [90, 90, 90]);
    y += 1.2;
  }

  // D. Food Planner
  addSectionTitle('D. FOOD PLANNER');
  addParagraph(
    `Preference: ${foodPlan.dietaryPreference} | Guests: ${foodPlan.guestCount} | Est. Per Person: ${formatInrPlain(foodPlan.perPersonEstimatedCost)} | Est. Total Food: ${formatInrPlain(foodPlan.totalEstimatedFoodCost)}`,
    9.2,
    [40, 40, 40]
  );
  const foodGroups: Array<{ label: string; items: typeof foodPlan.starters }> = [
    { label: 'Starters', items: foodPlan.starters },
    { label: 'Main Course', items: foodPlan.mainCourse },
    { label: 'Desserts', items: foodPlan.desserts },
    { label: 'Beverages', items: foodPlan.beverages },
  ];
  for (const group of foodGroups) {
    if (group.items.length === 0) continue;
    ensureSpace(8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(40, 40, 40);
    doc.text(`${group.label}:`, margin, y);
    y += 4.5;
    for (const dish of group.items) {
      addParagraph(
        `- ${dish.name} [${dish.dietType}] — Qty: ${dish.quantityForGuests} — Est. ${formatInrPlain(dish.estimatedCost)}`,
        8.6,
        [80, 80, 80]
      );
    }
  }

  // E. Venue & Logistics
  addSectionTitle('E. VENUE & LOGISTICS');
  addParagraph(
    `Recommended Venue: ${venuePlan.venueTypeRecommended} (Est. ${formatInrPlain(venuePlan.estimatedVenueCost)})`,
    9.2,
    [35, 35, 35]
  );
  addParagraph(`Capacity: ${venuePlan.capacityRequirements}`, 8.8, [75, 75, 75]);
  addParagraph(`Seating: ${venuePlan.seatingArrangement}`, 8.8, [75, 75, 75]);
  addParagraph(`Transport: ${venuePlan.transportPlan}`, 8.8, [75, 75, 75]);
  for (const eq of venuePlan.equipmentList) {
    addParagraph(
      `- ${eq.name} (Qty: ${eq.quantity}) — Est. ${formatInrPlain(eq.estimatedCost)} — ${eq.purpose}`,
      8.6,
      [85, 85, 85]
    );
  }

  // F. Task Manager
  addSectionTitle('F. TASK MANAGER');
  for (const task of tasks) {
    ensureSpace(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(25, 25, 25);
    doc.text(
      `[${task.status.toUpperCase()}${task.isOverdue ? ' - OVERDUE' : ''}] [${task.priority}] ${task.title} — Due: ${task.deadline}`,
      margin,
      y
    );
    y += 4.5;
    addParagraph(
      `Owner: ${task.assignedTo} | Est. ${formatInrPlain(task.estimatedCost)} | ${task.description}`,
      8.6,
      [90, 90, 90]
    );
  }

  // G. Risk & Backup Plan + Final Audit
  addSectionTitle('G. RISK & BACKUP PLAN');
  for (const risk of risks) {
    ensureSpace(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(25, 25, 25);
    doc.text(`[${risk.severity} · ${risk.category}] ${risk.risk}`, margin, y);
    y += 4.5;
    addParagraph(`Backup Arrangement: ${risk.backupArrangement}`, 8.7, [85, 85, 85]);
    addParagraph(`Contingency Note: ${risk.contingencyNote}`, 8.5, [105, 105, 105]);
  }

  addSectionTitle('FINAL VALIDATION & AI AUDIT');
  addParagraph(
    `Audit Outcome: ${validationReport.auditStatus}   |   Correction Cycles Executed: ${session.correctionCycle}`,
    9.3,
    [25, 25, 25]
  );
  addParagraph(validationReport.validationSummary, 8.9, [70, 70, 70]);
  for (const check of validationReport.checks) {
    addParagraph(
      `- [${check.passed ? 'PASS' : 'WARN'}] ${check.name}: ${check.details}`,
      8.6,
      [75, 75, 75]
    );
  }

  const slug = input.eventName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  doc.save(`aivora-${slug || 'event-plan'}.pdf`);
}
