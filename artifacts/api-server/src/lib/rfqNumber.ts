/**
 * Generates a unique RFQ number in the format RFQ-YYYY-NNNN
 */
export function generateRfqNumber(year: number, sequence: number): string {
  const seq = String(sequence).padStart(4, "0");
  return `RFQ-${year}-${seq}`;
}
