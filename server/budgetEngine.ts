import crypto from 'node:crypto';
import type { BudgetCategoryItem, BudgetPlan } from '../src/types/aivora.ts';

export function recalculateBudgetPlan(
  rawCategories: Array<Partial<BudgetCategoryItem>>,
  totalBudget: number,
  options?: {
    budgetSufficient?: boolean;
    budgetAdvisory?: string;
    alternatives?: string[];
  }
): BudgetPlan {
  const safeTotalBudget = Math.max(1000, Math.round(Number(totalBudget) || 0));

  let hasNegativeValues = false;
  const sanitized: BudgetCategoryItem[] = rawCategories.map((item, idx) => {
    const rawEst = Number(item.estimatedCost) || 0;
    const rawConf = Number(item.confirmedCost) || 0;
    if (rawEst < 0 || rawConf < 0) {
      hasNegativeValues = true;
    }
    const estimatedCost = Math.max(0, Math.round(rawEst));
    const confirmedCost = Math.max(0, Math.round(rawConf));
    const name = (item.category || `Category ${idx + 1}`).trim();
    const isEmergencyReserve =
      Boolean(item.isEmergencyReserve) ||
      /emergency|reserve|contingency|buffer/i.test(name);

    return {
      id: item.id || crypto.randomUUID(),
      category: name,
      estimatedCost,
      confirmedCost,
      percentage: Math.round((estimatedCost / safeTotalBudget) * 1000) / 10,
      isEmergencyReserve,
      notes: (item.notes || '').trim(),
    };
  });

  // Guarantee an Emergency Reserve category exists
  if (!sanitized.some((c) => c.isEmergencyReserve)) {
    const reserveAmount = Math.round(safeTotalBudget * 0.08);
    sanitized.push({
      id: crypto.randomUUID(),
      category: 'Emergency Reserve',
      estimatedCost: reserveAmount,
      confirmedCost: 0,
      percentage: Math.round((reserveAmount / safeTotalBudget) * 1000) / 10,
      isEmergencyReserve: true,
      notes: 'Held for unexpected day-of costs or vendor price variance.',
    });
  }

  const totalEstimated = sanitized.reduce((sum, c) => sum + c.estimatedCost, 0);
  const totalConfirmed = sanitized.reduce((sum, c) => sum + c.confirmedCost, 0);
  const emergencyReserveAmount = sanitized
    .filter((c) => c.isEmergencyReserve)
    .reduce((sum, c) => sum + c.estimatedCost, 0);

  const remainingUnallocated = safeTotalBudget - totalEstimated;
  const isOverBudget = totalEstimated > safeTotalBudget || totalConfirmed > safeTotalBudget;
  const overspendAmount = Math.max(
    0,
    Math.max(totalEstimated, totalConfirmed) - safeTotalBudget
  );

  const defaultAdvisory = isOverBudget
    ? `Estimated or confirmed costs exceed the ₹${safeTotalBudget.toLocaleString('en-IN')} budget by ₹${overspendAmount.toLocaleString('en-IN')}. Use Rebalance or trim non-essential categories.`
    : remainingUnallocated > 0
      ? `Total estimated allocation fits within ₹${safeTotalBudget.toLocaleString('en-IN')} with ₹${remainingUnallocated.toLocaleString('en-IN')} unallocated.`
      : `Exact 100% allocation of ₹${safeTotalBudget.toLocaleString('en-IN')} including ₹${emergencyReserveAmount.toLocaleString('en-IN')} in Emergency Reserve.`;

  return {
    categories: sanitized,
    totalBudget: safeTotalBudget,
    totalEstimated,
    totalConfirmed,
    emergencyReserveAmount,
    remainingUnallocated,
    isOverBudget,
    overspendAmount,
    hasNegativeValues,
    budgetSufficient: options?.budgetSufficient ?? !isOverBudget,
    budgetAdvisory: options?.budgetAdvisory?.trim() || defaultAdvisory,
    alternatives: Array.isArray(options?.alternatives) ? options.alternatives : [],
  };
}

export function rebalanceBudgetToFit(
  categories: BudgetCategoryItem[],
  totalBudget: number
): BudgetCategoryItem[] {
  const safeTotal = Math.max(1000, Math.round(totalBudget));
  if (categories.length === 0) return categories;

  const currentSum = categories.reduce((sum, c) => sum + Math.max(0, c.estimatedCost), 0);
  if (currentSum <= 0) {
    const equalShare = Math.floor(safeTotal / categories.length);
    const remainder = safeTotal - equalShare * categories.length;
    return categories.map((c, idx) => {
      const est = idx === 0 ? equalShare + remainder : equalShare;
      return {
        ...c,
        estimatedCost: est,
        percentage: Math.round((est / safeTotal) * 1000) / 10,
      };
    });
  }

  const ratio = safeTotal / currentSum;
  const scaled = categories.map((c) => {
    const est = Math.max(0, Math.round(c.estimatedCost * ratio));
    return {
      ...c,
      estimatedCost: est,
      percentage: Math.round((est / safeTotal) * 1000) / 10,
    };
  });

  // Adjust rounding difference onto the largest non-emergency category (or index 0)
  const scaledSum = scaled.reduce((sum, c) => sum + c.estimatedCost, 0);
  const diff = safeTotal - scaledSum;
  if (diff !== 0) {
    let targetIdx = scaled.findIndex((c) => !c.isEmergencyReserve);
    if (targetIdx === -1) targetIdx = 0;
    const adjusted = Math.max(0, scaled[targetIdx].estimatedCost + diff);
    scaled[targetIdx] = {
      ...scaled[targetIdx],
      estimatedCost: adjusted,
      percentage: Math.round((adjusted / safeTotal) * 1000) / 10,
    };
  }

  return scaled;
}
