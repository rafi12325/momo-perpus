export interface Loan {
  id: number;
  bookId: number;
  memberId: number;
  loanDate: Date;
  returnDate: Date | null;
}

export const MAX_ACTIVE_LOANS_PER_MEMBER = 3;

export function isActive(loan: Loan): boolean {
  return loan.returnDate === null;
}
