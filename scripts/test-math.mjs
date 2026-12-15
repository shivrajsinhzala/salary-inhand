import assert from 'node:assert';
import { calculateNewRegimeTax, calculateOldRegimeTax } from '../src/lib/math/tax.js';
import { calculateSalaryBreakdown } from '../src/lib/math/salary.js';
import { calculateEMI, calculatePrepaymentSavings } from '../src/lib/math/emi.js';
import { calculateSIP, calculateStepUpSIP } from '../src/lib/math/sip.js';

console.log('🧪 Starting mathematical verification tests...\n');

// Test 1: New Regime standard deduction & Section 87A rebate (FY 2025-26 / 2026-27)
{
  // ₹12.75 Lakh gross: taxable ₹12,00,000 => tax 0 after the up-to-₹60,000 rebate
  const res = calculateNewRegimeTax(1275000);
  assert.strictEqual(res.standardDeduction, 75000, 'Standard deduction should be ₹75,000');
  assert.strictEqual(res.taxableIncome, 1200000, 'Taxable income should be ₹12,00,000');
  assert.strictEqual(res.rawTax, 60000);
  assert.strictEqual(res.totalTax, 0, 'Tax on ₹12.75L should be ₹0 after 87A rebate');
  console.log('✅ Test 1 Passed: 12.75 Lakhs has ₹0 tax in New Tax Regime');
}

// Test 2: New Regime marginal relief and a normal slab case
{
  // Taxable ₹12,10,000: raw 61,500, but tax capped at the ₹10,000 above ₹12L; +4% cess
  const mr = calculateNewRegimeTax(1285000);
  assert.strictEqual(mr.rawTax, 61500);
  assert.strictEqual(mr.taxAfterRebate, 10000);
  assert.strictEqual(mr.totalTax, 10400);
  // ₹16L gross, taxable ₹15,25,000: 20,000 + 40,000 + 48,750 = 1,08,750; cess 4,350
  const res = calculateNewRegimeTax(1600000);
  assert.strictEqual(res.taxableIncome, 1525000);
  assert.strictEqual(res.rawTax, 108750);
  assert.strictEqual(res.rebate87A, 0);
  assert.strictEqual(res.totalTax, 113100);
  console.log('✅ Test 2 Passed: marginal relief at ₹12.85L and ₹1,13,100 tax on ₹16L');
}

// Test 3: CTC 12 LPA Salary Decomposition
{
  const res = calculateSalaryBreakdown({ ctc: 1200000, basicPercent: 50, state: 'gujarat', regime: 'new' });
  assert.strictEqual(res.basicSalary, 600000, 'Basic is 50% = 6,00,000');
  assert.strictEqual(res.employerPF, 72000, 'Employer PF is 12% of 6L = 72,000');
  assert.strictEqual(res.gratuity, 28846, 'Gratuity is 15/26 * (6L/12) = 28,846');
  assert.strictEqual(res.cashGross, 1200000 - 72000 - 28846);
  assert.strictEqual(res.employeePF, 72000);
  assert.strictEqual(res.annualPT, 2400, 'Gujarat PT is ₹200/mo = 2,400');
  assert(res.monthlyTakeHome > 70000, 'Monthly take-home should be realistic');
  console.log(`✅ Test 3 Passed: 12 LPA CTC breakdown verified (Monthly in-hand: ₹${res.monthlyTakeHome.toLocaleString('en-IN')})`);
}

// Test 3b: capped EPF uses the ₹25,000 wage ceiling in force from 17 September 2026
{
  const res = calculateSalaryBreakdown({ ctc: 1200000, basicPercent: 50, epfCap: true });
  assert.strictEqual(res.employeePF, 36000, 'Capped employee PF is 12% of ₹25,000 x 12 = 36,000');
  assert.strictEqual(res.employerPF, 36000);
  const low = calculateSalaryBreakdown({ ctc: 400000, basicPercent: 50, epfCap: true });
  assert.strictEqual(low.employeePF, 24000, 'Below the ceiling, PF is 12% of actual basic');
  console.log('✅ Test 3b Passed: capped EPF is ₹3,000 a month');
}

// Test 4: Home Loan EMI
{
  // 50 Lakhs loan at 8.5% for 20 years
  const emiRes = calculateEMI(5000000, 8.5, 20);
  assert(emiRes.emi > 43000 && emiRes.emi < 44000, 'EMI for 50L @ 8.5% 20y is ~43,391');
  
  // Prepaying ₹5,000/mo saves over 4 years of loan tenure!
  const prepayRes = calculatePrepaymentSavings(5000000, 8.5, 20, 5000);
  assert(prepayRes.interestSaved > 800000, 'Prepaying ₹5k/mo saves > ₹8 Lakhs in interest');
  console.log(`✅ Test 4 Passed: 50L Home Loan EMI verified (EMI: ₹${emiRes.emi.toLocaleString('en-IN')}, Prepaying ₹5k saves ₹${prepayRes.interestSaved.toLocaleString('en-IN')} interest and ${prepayRes.yearsSaved} years!)`);
}

// Test 5: SIP Wealth Accumulation
{
  // ₹10,000/mo for 10 years at 12%
  const sipRes = calculateSIP(10000, 12, 10);
  assert.strictEqual(sipRes.totalInvested, 1200000);
  assert(sipRes.maturityValue > 2300000, 'Maturity value should be > 23 Lakhs');
  console.log(`✅ Test 5 Passed: SIP calculation verified (10k/mo invested: ₹12L, Maturity: ₹${sipRes.maturityValue.toLocaleString('en-IN')})`);
}

console.log('\n🎉 ALL MATHEMATICAL ENGINE TESTS PASSED!\n');
